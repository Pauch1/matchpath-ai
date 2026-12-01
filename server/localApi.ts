import { Buffer } from 'node:buffer';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { estimateSetupRefund, SERVICE_TRACKS } from '../src/services/dostWorkflow.ts';
import {
  BUSINESS_SECTORS,
  INTERVENTION_TYPES,
  REFERRAL_TIERS,
  TECHNICAL_DOMAINS
} from '../src/services/marketScoping.ts';
import { matchTechnologies, overallReadiness, recommendationMatchesAssistance } from '../src/services/matchingEngine.ts';
import type { AccountStatus, UserRole } from '../src/types/auth';
import type {
  AssessmentAnswers,
  BusinessProfile,
  BusinessSectorLabel,
  ChecklistDocStatus,
  DecisionChatMessage,
  DirectoryType,
  ExpertCase,
  InterventionType,
  MarketScopeFilters,
  ProposalQuestion,
  ReferralTier,
  ReviewStatus,
  RtecScorecard,
  ScopedSupplierMatch,
  SetupProposal,
  SetupStage,
  ServiceTrack,
  TechnicalDomainLabel
} from '../src/types/workspace';

import { screenSetupApplication } from './approvalScreening.ts';
import { createAssessmentFollowUpsHandler, createAssistantHandler } from './assistant.ts';
import { isReferralPathway } from './automaticReferral.ts';
import { sendCaseStatusEmail, type CaseEmailConfig } from './caseEmail.ts';
import { runDostDecisionChat } from './dostDecisionChat.ts';
import { LocalStore, StoreError, type SafeUser } from './localStore.ts';
import { runMarketScoping } from './marketSearch.ts';
import { draftSetupProposal, generateProposalQuestions } from './proposalBuilder.ts';
import { buildSetupForm001Pdf } from './proposalPdf.ts';
import { inspectSetupProofs } from './setupEvidence.ts';

const API_BODY_LIMIT = 65_536;
const UPLOAD_BODY_LIMIT = 4_000_000;
const MAX_UPLOAD_BYTES = 2_500_000;
const AI_BODY_LIMIT = 4096;
const ALLOWED_UPLOAD_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const VALID_ROLES = new Set<UserRole>(['admin', 'dost', 'msme', 'expert']);
const VALID_STATUSES = new Set<AccountStatus>(['active', 'pending', 'disabled']);
const VALID_CASE_STATUSES = new Set<ExpertCase['status']>(['pending', 'in-progress', 'resolved']);
const VALID_REVIEW_STATUSES = new Set<ReviewStatus>(['pending', 'approved', 'rejected']);
const VALID_DIRECTORY_TYPES = new Set<DirectoryType>(['expert', 'institution', 'program']);
const VALID_SETUP_STAGES = new Set<SetupStage>([
  'intake',
  'tna',
  'documents',
  'rtec',
  'approval',
  'moa-pdc',
  'monitoring',
  'returned',
  'disapproved'
]);
const VALID_DOC_STATUSES = new Set<ChecklistDocStatus>(['missing', 'submitted', 'verified', 'not-applicable']);
const VALID_REG_TYPES = new Set(['DTI', 'SEC', 'CDA', 'Unregistered']);
const VALID_FDA_STATUS = new Set(['yes', 'in-progress', 'na']);
const VALID_RTEC_DECISIONS = new Set(['pending', 'endorse', 'revise', 'disapprove']);
const VALID_SECTORS = new Set<string>(BUSINESS_SECTORS);
const VALID_DOMAINS = new Set<string>(TECHNICAL_DOMAINS);
const VALID_INTERVENTIONS = new Set<string>(INTERVENTION_TYPES);
const VALID_REFERRAL_TIERS = new Set<string>(REFERRAL_TIERS);

type Fetch = typeof globalThis.fetch;

export type LocalApiConfig = {
  store?: LocalStore;
  dataDir?: string;
  apiKey?: string;
  model?: string;
  liveSearchUrl?: string;
  liveSearchKey?: string;
  tavilyApiKey?: string;
  serperApiKey?: string;
  fetcher?: Fetch;
  caseEmail?: CaseEmailConfig;
};

async function readJsonBody(request: Request, limit = API_BODY_LIMIT): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (Buffer.byteLength(raw) > limit) {
    throw new StoreError(413, 'request/too-large', 'Request payload exceeds the allowed size limit.');
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new StoreError(400, 'request/invalid-json', 'Expected a JSON object body.');
    }
    return parsed as Record<string, unknown>;
  } catch (error) {
    if (error instanceof StoreError) throw error;
    throw new StoreError(400, 'request/invalid-json', 'Enter a valid JSON payload.');
  }
}

function requireActiveUser(store: LocalStore, request: Request): SafeUser {
  const user = store.verifyToken(request.headers.get('Authorization'));
  if (!user) {
    throw new StoreError(401, 'auth/unauthenticated', 'Your session has expired. Please sign in again.');
  }
  if (user.status !== 'active') {
    throw new StoreError(
      403,
      'auth/account-inactive',
      'Your account is not active. Please contact the system administrator.'
    );
  }
  return user;
}

function requireStaff(user: SafeUser): void {
  if (user.role !== 'admin' && user.role !== 'dost') {
    throw new StoreError(403, 'auth/forbidden', 'DOST staff or administrator access is required.');
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
    : [];
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
  }
  return fallback;
}

export function createLocalApiHandler(config: LocalApiConfig = {}): (request: Request) => Promise<Response> {
  const store = config.store ?? new LocalStore({ dataDir: config.dataDir });
  const handleAssistant = createAssistantHandler({
    store,
    apiKey: config.apiKey,
    model: config.model,
    fetcher: config.fetcher
  });
  const handleFollowUps = createAssessmentFollowUpsHandler({
    store,
    apiKey: config.apiKey,
    model: config.model,
    fetcher: config.fetcher
  });

  const activeScreenings = new Map<string, Promise<void>>();
  let screeningTail = Promise.resolve();
  function processScreening(appId: string): Promise<void> {
    const active = activeScreenings.get(appId);
    if (active) return active;
    const task = screeningTail.then(async () => {
      let app = store.getApplication(appId);
      while (app?.screening?.status === 'queued') {
        const revision = app.screening.revision;
        try {
          const evidenceFindings = await inspectSetupProofs(store, app);
          if (store.getApplication(appId)?.screening?.revision !== revision) {
            app = store.getApplication(appId);
            continue;
          }
          const brief = await screenSetupApplication({
            app,
            evidenceFindings,
            profile: store.getBusinessProfile(app.ownerUid),
            assessment: store.getAssessmentById(app.assessmentId),
            recommendations: store.listRecommendationsForAssessment(app.assessmentId),
            knowledgeBase: store.listKnowledge(),
            apiKey: config.apiKey,
            model: config.model,
            fetcher: config.fetcher
          });
          store.finishApplicationScreening(appId, revision, { ...brief, evidenceFindings });
        } catch (error) {
          console.error('SETUP screening failed', error);
          store.finishApplicationScreening(appId, revision);
        }
        app = store.getApplication(appId);
      }
      if (app?.screening?.status === 'complete') store.automaticReferralStatus(app, true);
    }).finally(() => activeScreenings.delete(appId));
    activeScreenings.set(appId, task);
    screeningTail = task.catch(() => {});
    return task;
  }

  function queueScreening(appId: string): void {
    store.queueApplicationScreening(appId);
    void processScreening(appId).catch((error) => console.error('Unable to persist SETUP screening', error));
  }

  function retryAutomaticReferrals(): void {
    for (const app of store.listAllApplications()) {
      if (app.aiScreening && app.screening?.status !== 'queued') store.automaticReferralStatus(app, true);
    }
  }

  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url, 'http://localhost');
    const pathname = url.pathname;
    const method = request.method.toUpperCase();

    if (pathname === '/api/assistant') return handleAssistant(request);
    if (pathname === '/api/assessment-follow-ups') return handleFollowUps(request);

    try {
      // Auth
      if (pathname === '/api/auth/register') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const body = await readJsonBody(request);
        const result = store.register({
          fullName: asString(body.fullName),
          organization: asString(body.organization),
          email: asString(body.email),
          password: typeof body.password === 'string' ? body.password : ''
        });
        return Response.json(result, { status: 201 });
      }

      if (pathname === '/api/auth/login') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const body = await readJsonBody(request);
        const result = store.login(
          asString(body.email),
          typeof body.password === 'string' ? body.password : ''
        );
        return Response.json(result);
      }

      if (pathname === '/api/auth/logout') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({ ok: true });
      }

      if (pathname === '/api/auth/forgot-password') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        await readJsonBody(request);
        return Response.json({
          ok: true,
          message: 'If an account matches this email, contact your local administrator to reset the password.'
        });
      }

      if (pathname === '/api/auth/me') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const user = requireActiveUser(store, request);
        return Response.json({ profile: user });
      }

      // Authenticated workspace routes (uploads also accept ?token= for direct browser preview)
      const queryToken = url.searchParams.get('token');
      const authHeader =
        request.headers.get('Authorization') || (queryToken ? `Bearer ${queryToken}` : null);
      const user = store.verifyToken(authHeader);
      if (!user) {
        throw new StoreError(401, 'auth/unauthenticated', 'Your session has expired. Please sign in again.');
      }
      if (user.status !== 'active') {
        throw new StoreError(
          403,
          'auth/account-inactive',
          'Your account is not active. Please contact the system administrator.'
        );
      }

      const uploadReadMatch = /^\/api\/uploads\/([^/]+)$/.exec(pathname);
      if (uploadReadMatch) {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const fileId = decodeURIComponent(uploadReadMatch[1]);
        const file = store.readUpload(user, fileId);
        if (!file) return Response.json({ error: 'Uploaded file not found' }, { status: 404 });
        return new Response(new Uint8Array(file.data), {
          status: 200,
          headers: {
            'Content-Type': file.mimeType,
            'Content-Disposition': `inline; filename="${file.fileName.replace(/"/g, '')}"`,
            'Cache-Control': 'no-store'
          }
        });
      }

      const profileUploadMatch = /^\/api\/business-profile\/documents\/([^/]+)\/upload$/.exec(pathname);
      if (profileUploadMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const docKey = decodeURIComponent(profileUploadMatch[1]);
        const body = await readJsonBody(request, UPLOAD_BODY_LIMIT);
        const fileName = asString(body.fileName);
        const mimeType = asString(body.mimeType).toLowerCase();
        const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
        if (!fileName || !ALLOWED_UPLOAD_MIMES.has(mimeType) || !dataBase64) {
          throw new StoreError(
            400,
            'validation/invalid-upload',
            'Upload a valid PDF, PNG, JPG, or WEBP proof file.'
          );
        }
        const stripped = dataBase64.replace(/^data:[^;]+;base64,/i, '');
        const buffer = Buffer.from(stripped, 'base64');
        if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
          throw new StoreError(413, 'validation/file-too-large', 'Uploaded proof must be under 2.5 MB.');
        }
        const profile = store.saveProfileDocumentUpload(user, docKey, {
          fileName,
          mimeType,
          data: buffer
        });
        for (const app of store.listMyApplications(user.uid)) queueScreening(app.id);
        return Response.json({ profile }, { status: 201 });
      }

      if (pathname === '/api/business-profile') {
        if (method === 'GET') {
          return Response.json({ profile: store.getBusinessProfile(user.uid) });
        }
        if (method === 'PUT') {
          const body = await readJsonBody(request);
          const businessName = asString(body.businessName);
          const industry = asString(body.industry);
          if (!businessName || !industry) {
            throw new StoreError(400, 'validation/invalid-profile', 'Business name and industry are required.');
          }
          const regType = asString(body.registrationType);
          const fdaLto = asString(body.hasFdaLto);
          const profileInput: Omit<BusinessProfile, 'ownerUid' | 'createdAt' | 'updatedAt'> = {
            businessName,
            ownerName: asString(body.ownerName, user.fullName),
            email: asString(body.email, user.email),
            phone: asString(body.phone),
            address: asString(body.address),
            industry,
            employeeCount: asNumber(body.employeeCount, 0),
            yearsOperating: asNumber(body.yearsOperating, 0),
            annualRevenueRange: asString(body.annualRevenueRange),
            description: asString(body.description),
            technologyUsed: asStringArray(body.technologyUsed),
            ...(typeof body.filipinoOwned === 'boolean' ? { filipinoOwned: body.filipinoOwned } : {}),
            ...(VALID_REG_TYPES.has(regType)
              ? { registrationType: regType as BusinessProfile['registrationType'] }
              : {}),
            ...(typeof body.hasLguPermit === 'boolean' ? { hasLguPermit: body.hasLguPermit } : {}),
            ...(VALID_FDA_STATUS.has(fdaLto) ? { hasFdaLto: fdaLto as BusinessProfile['hasFdaLto'] } : {}),
            ...(typeof body.priorDostAssistance === 'boolean'
              ? { priorDostAssistance: body.priorDostAssistance }
              : {})
          };
          const profile = store.saveBusinessProfile(user.uid, profileInput);
          return Response.json({ profile });
        }
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      if (pathname === '/api/assessments') {
        if (method === 'GET') {
          return Response.json({ assessments: store.listMyAssessments(user.uid) });
        }
        if (method === 'POST') {
          const body = await readJsonBody(request);
          const answers = body.answers as AssessmentAnswers | undefined;
          const businessName = asString(body.businessName) || store.getBusinessProfile(user.uid)?.businessName || user.organization;
          const industry = asString(body.industry) || store.getBusinessProfile(user.uid)?.industry || '';
          if (!answers || typeof answers !== 'object') {
            throw new StoreError(400, 'validation/invalid-assessment', 'Assessment answers are required.');
          }
          const assessment = store.createAssessment(user.uid, {
            answers,
            businessName,
            industry,
            overallScore: overallReadiness(answers)
          });
          return Response.json({ assessment }, { status: 201 });
        }
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      if (pathname === '/api/recommendations') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({ recommendations: store.listMyRecommendations(user.uid) });
      }

      if (pathname === '/api/recommendations/generate') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const body = await readJsonBody(request);
        const assessmentId = asString(body.assessmentId);
        const requestedAnswers = body.answers as AssessmentAnswers | undefined;
        const businessProfile = store.getBusinessProfile(user.uid);
        const industry = asString(body.industry) || businessProfile?.industry || '';
        if (!assessmentId || !requestedAnswers || typeof requestedAnswers !== 'object') {
          throw new StoreError(400, 'validation/invalid-input', 'Assessment ID and answers are required.');
        }
        const answers = store.getAssessmentById(assessmentId)?.answers ?? requestedAnswers;
        const matches = matchTechnologies(answers, industry).map((m) =>
          m.costMin >= 8000 && (!answers.guided?.assistanceTypes?.length || recommendationMatchesAssistance(m.techId, ['equipment']))
            ? {
                ...m,
                setupEstimate: estimateSetupRefund(
                  m.costMax,
                  businessProfile?.annualRevenueRange,
                  answers.guided?.counterpartEquityReady
                )
              }
            : m
        );
        const recommendations = store.replaceRecommendations(user.uid, assessmentId, matches);
        return Response.json({ recommendations }, { status: 201 });
      }

      if (pathname === '/api/market-scope') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const body = await readJsonBody(request);
        const isStaff = user.role === 'admin' || user.role === 'dost';
        const requestedAssessmentId = asString(body.assessmentId);
        const assessment = requestedAssessmentId
          ? store.getAssessmentById(requestedAssessmentId)
          : store.listMyAssessments(user.uid)[0] ?? null;
        if (assessment && !isStaff && assessment.ownerUid !== user.uid) {
          throw new StoreError(403, 'auth/forbidden', 'You can only run market scoping for your own assessment.');
        }
        const ownerUid = assessment?.ownerUid ?? user.uid;
        const profile = store.getBusinessProfile(ownerUid);
        const linkedApp = assessment?.id
          ? store.listMyApplications(ownerUid).find((a) => a.assessmentId === assessment!.id) ?? null
          : null;

        const rawFilters =
          body.filters && typeof body.filters === 'object' && !Array.isArray(body.filters)
            ? (body.filters as Record<string, unknown>)
            : {};
        const queryRaw = asString(rawFilters.query).replace(/[^a-zA-Z0-9\s/-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
        const domainRaw = asString(rawFilters.domain);
        const pricingRaw = asString(rawFilters.pricingFilter);
        const coverageRaw = asString(rawFilters.coverageFilter);
        const filters: MarketScopeFilters = {
          query: queryRaw || undefined,
          domain: domainRaw && VALID_DOMAINS.has(domainRaw) ? (domainRaw as TechnicalDomainLabel) : 'all',
          pricingFilter:
            pricingRaw === 'published-only' || pricingRaw === 'quote-ok' ? pricingRaw : 'all',
          coverageFilter:
            coverageRaw === 'documented-delivery' || coverageRaw === 'published-warranty' ? coverageRaw : 'all',
          maxBudget:
            typeof rawFilters.maxBudget === 'number' && Number.isFinite(rawFilters.maxBudget) && rawFilters.maxBudget > 0
              ? rawFilters.maxBudget
              : null
        };

        const result = await runMarketScoping({
          profile,
          assessment,
          classification: linkedApp?.classification ?? assessment?.classification,
          filters,
          supplierRatings: store.getSupplierRatings(),
          requestedAmount: linkedApp?.requestedAmount,
          liveSearchUrl: config.liveSearchUrl,
          liveSearchKey: config.liveSearchKey,
          tavilyApiKey: config.tavilyApiKey,
          serperApiKey: config.serperApiKey,
          fetcher: config.fetcher
        });
        return Response.json(result);
      }

      if (pathname === '/api/notifications') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({
          notifications: store.listMyNotifications(user.uid),
          programCalls: store.listProgramCalls()
        });
      }

      const notifReadMatch = /^\/api\/notifications\/([^/]+)\/read$/.exec(pathname);
      if (notifReadMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const notifId = decodeURIComponent(notifReadMatch[1]);
        return Response.json({ notification: store.markNotificationRead(user.uid, notifId) });
      }

      if (pathname === '/api/program-calls') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({ programCalls: store.listProgramCalls() });
      }

      if (pathname === '/api/applications/mine') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({ applications: store.listMyApplications(user.uid) });
      }

      if (pathname === '/api/applications') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const body = await readJsonBody(request);
        const assessmentId = asString(body.assessmentId);
        if (!assessmentId) {
          throw new StoreError(400, 'validation/invalid-application', 'Assessment ID is required.');
        }
        const requestedAmount =
          typeof body.requestedAmount === 'number' && Number.isFinite(body.requestedAmount)
            ? body.requestedAmount
            : undefined;
        const serviceTrack = asString(body.serviceTrack);
        if (body.serviceTrack !== undefined && !Object.hasOwn(SERVICE_TRACKS, serviceTrack)) {
          throw new StoreError(400, 'validation/invalid-service-track', 'Choose a supported service track.');
        }
        const application = store.createApplication(user, {
          assessmentId,
          serviceTrack: serviceTrack ? serviceTrack as ServiceTrack : undefined,
          requestedAmount,
          setupPhase:
            typeof body.setupPhase === 'number' && Number.isFinite(body.setupPhase) ? body.setupPhase : undefined,
          refundMonths:
            body.refundMonths === 60 ? 60 : body.refundMonths === 36 ? 36 : undefined,
          note: asString(body.note)
        });
        if (!application.screening && !application.aiScreening) queueScreening(application.id);
        return Response.json({ application }, { status: 201 });
      }

      const appUploadMatch = /^\/api\/applications\/([^/]+)\/documents\/([^/]+)\/upload$/.exec(pathname);
      if (appUploadMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(appUploadMatch[1]);
        const docKey = decodeURIComponent(appUploadMatch[2]);
        const body = await readJsonBody(request, UPLOAD_BODY_LIMIT);
        const fileName = asString(body.fileName);
        const mimeType = asString(body.mimeType).toLowerCase();
        const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64.trim() : '';
        if (!fileName || !ALLOWED_UPLOAD_MIMES.has(mimeType) || !dataBase64) {
          throw new StoreError(
            400,
            'validation/invalid-upload',
            'Upload a valid PDF, PNG, JPG, or WEBP proof file.'
          );
        }
        const stripped = dataBase64.replace(/^data:[^;]+;base64,/i, '');
        const buffer = Buffer.from(stripped, 'base64');
        if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
          throw new StoreError(413, 'validation/file-too-large', 'Uploaded proof must be under 2.5 MB.');
        }
        store.saveDocumentUpload(user, appId, docKey, {
          fileName,
          mimeType,
          data: buffer
        });
        queueScreening(appId);
        return Response.json({ application: store.getApplication(appId) }, { status: 201 });
      }

      const appDocMatch = /^\/api\/applications\/([^/]+)\/documents\/([^/]+)$/.exec(pathname);
      if (appDocMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(appDocMatch[1]);
        const docKey = decodeURIComponent(appDocMatch[2]);
        const body = await readJsonBody(request);
        const status = body.status as ChecklistDocStatus;
        if (!VALID_DOC_STATUSES.has(status)) {
          throw new StoreError(400, 'validation/invalid-doc-status', 'Invalid document status.');
        }
        const reference = asString(body.reference);
        const hardCopyReceived = typeof body.hardCopyReceived === 'boolean' ? body.hardCopyReceived : undefined;
        const application = store.updateApplicationDocument(user, appId, docKey, status, reference, hardCopyReceived);
        queueScreening(appId);
        return Response.json({ application });
      }

      const proposalQuestionsMatch = /^\/api\/applications\/([^/]+)\/proposal\/questions$/.exec(pathname);
      if (proposalQuestionsMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(proposalQuestionsMatch[1]);
        const app = store.getApplication(appId);
        if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
        const isStaff = user.role === 'admin' || user.role === 'dost';
        if (!isStaff && app.ownerUid !== user.uid) {
          throw new StoreError(403, 'auth/forbidden', 'Access denied.');
        }
        const result = await generateProposalQuestions({
          app,
          profile: store.getBusinessProfile(app.ownerUid),
          assessment: store.getAssessmentById(app.assessmentId),
          recommendations: store.listRecommendationsForAssessment(app.assessmentId),
          apiKey: config.apiKey,
          model: config.model,
          fetcher: config.fetcher
        });
        return Response.json(result);
      }

      const proposalDraftMatch = /^\/api\/applications\/([^/]+)\/proposal\/draft$/.exec(pathname);
      if (proposalDraftMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(proposalDraftMatch[1]);
        const app = store.getApplication(appId);
        if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
        const isStaff = user.role === 'admin' || user.role === 'dost';
        if (!isStaff && app.ownerUid !== user.uid) {
          throw new StoreError(403, 'auth/forbidden', 'Access denied.');
        }
        const body = await readJsonBody(request);
        const rawQuestions = Array.isArray(body.questions) ? (body.questions as ProposalQuestion[]) : [];
        const proposal = await draftSetupProposal({
          app,
          profile: store.getBusinessProfile(app.ownerUid),
          assessment: store.getAssessmentById(app.assessmentId),
          recommendations: store.listRecommendationsForAssessment(app.assessmentId),
          questions: rawQuestions,
          apiKey: config.apiKey,
          model: config.model,
          fetcher: config.fetcher
        });
        const application = store.saveApplicationProposal(user, appId, proposal);
        queueScreening(appId);
        return Response.json({ application: store.getApplication(appId) ?? application, proposal });
      }

      const appShortlistMatch = /^\/api\/applications\/([^/]+)\/shortlist$/.exec(pathname);
      if (appShortlistMatch) {
        if (method !== 'PUT') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(appShortlistMatch[1]);
        const body = await readJsonBody(request);
        const suppliers = Array.isArray(body.suppliers) ? (body.suppliers as ScopedSupplierMatch[]) : [];
        const application = store.updateApplicationShortlist(user, appId, suppliers);
        queueScreening(appId);
        return Response.json({ application });
      }

      const proposalPdfMatch = /^\/api\/applications\/([^/]+)\/proposal\/pdf$/.exec(pathname);
      if (proposalPdfMatch) {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(proposalPdfMatch[1]);
        const app = store.getApplication(appId);
        if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
        const isStaff = user.role === 'admin' || user.role === 'dost';
        const isAssignedExpert =
          user.role === 'expert' &&
          store.listExpertCases(user.uid).some((c) => c.ownerUid === app.ownerUid);
        if (!isStaff && !isAssignedExpert && app.ownerUid !== user.uid) {
          throw new StoreError(403, 'auth/forbidden', 'Access denied.');
        }
        const { fileName, buffer } = buildSetupForm001Pdf({
          app,
          profile: store.getBusinessProfile(app.ownerUid),
          assessment: store.getAssessmentById(app.assessmentId)
        });
        const inline = url.searchParams.get('inline') === '1';
        return new Response(new Uint8Array(buffer), {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${fileName.replace(/"/g, '')}"`,
            'Cache-Control': 'no-store'
          }
        });
      }

      const proposalAttachPdfMatch = /^\/api\/applications\/([^/]+)\/proposal\/attach-pdf$/.exec(pathname);
      if (proposalAttachPdfMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(proposalAttachPdfMatch[1]);
        const app = store.getApplication(appId);
        if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
        const isStaff = user.role === 'admin' || user.role === 'dost';
        if (!isStaff && app.ownerUid !== user.uid) {
          throw new StoreError(403, 'auth/forbidden', 'You can only attach proposals to your own application.');
        }
        const { fileName, buffer } = buildSetupForm001Pdf({
          app,
          profile: store.getBusinessProfile(app.ownerUid),
          assessment: store.getAssessmentById(app.assessmentId)
        });
        const application = store.saveDocumentUpload(user, appId, 'project-proposal', {
          fileName,
          mimeType: 'application/pdf',
          data: buffer
        });
        queueScreening(appId);
        return Response.json({ application: store.getApplication(appId) ?? application, fileName }, { status: 201 });
      }

      const proposalSaveMatch = /^\/api\/applications\/([^/]+)\/proposal$/.exec(pathname);
      if (proposalSaveMatch) {
        if (method !== 'PUT') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const appId = decodeURIComponent(proposalSaveMatch[1]);
        const body = await readJsonBody(request);
        const p = body.proposal as SetupProposal | undefined;
        if (!p || typeof p !== 'object') {
          throw new StoreError(400, 'validation/invalid-proposal', 'Proposal content is required.');
        }
        const application = store.saveApplicationProposal(user, appId, {
          questions: Array.isArray(p.questions) ? p.questions : [],
          projectTitle: asString(p.projectTitle) || undefined,
          objectives: asString(p.objectives) || undefined,
          executiveSummary: asString(p.executiveSummary),
          technicalAspect: asString(p.technicalAspect),
          scheduleOfActivities: asString(p.scheduleOfActivities) || undefined,
          marketingAspect: asString(p.marketingAspect),
          managementAspect: asString(p.managementAspect),
          financialImpact: asString(p.financialImpact),
          proponentCounterpart: asString(p.proponentCounterpart) || undefined,
          lineItemBudget: asString(p.lineItemBudget) || undefined,
          repaymentScheme: asString(p.repaymentScheme) || undefined,
          employmentImpact: asString(p.employmentImpact),
          communityImpact: asString(p.communityImpact),
          wasteDisposalPlan: asString(p.wasteDisposalPlan),
          generatedMode: p.generatedMode
        });
        queueScreening(appId);
        return Response.json({ application: store.getApplication(appId) ?? application });
      }

      if (pathname === '/api/cases/mine') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({ cases: store.listMyCases(user.uid) });
      }

      if (pathname === '/api/cases/expert') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        if (user.role !== 'expert' && user.role !== 'dost' && user.role !== 'admin') {
          throw new StoreError(403, 'auth/forbidden', 'Expert or DOST staff access is required.');
        }
        return Response.json({ cases: store.listExpertCases(user.uid) });
      }

      const caseContextMatch = /^\/api\/cases\/([^/]+)\/context$/.exec(pathname);
      if (caseContextMatch) {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const caseId = decodeURIComponent(caseContextMatch[1]);
        const context = store.getExpertCaseContext(user, caseId);
        return Response.json({ context });
      }

      const caseMatch = /^\/api\/cases\/([^/]+)$/.exec(pathname);
      if (caseMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const caseId = decodeURIComponent(caseMatch[1]);
        const body = await readJsonBody(request);
        const status = body.status as ExpertCase['status'];
        if (!VALID_CASE_STATUSES.has(status)) {
          throw new StoreError(400, 'validation/invalid-status', 'Invalid case status.');
        }
        const notes = typeof body.notes === 'string' ? body.notes : '';
        const updated = store.updateCase(user, caseId, { status, notes });
        return Response.json({ case: updated });
      }

      if (pathname === '/api/reports/summary') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        return Response.json({ summary: store.getReportSummary(user) });
      }

      // Staff & Admin routes
      if (pathname === '/api/staff/businesses') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        return Response.json({ businesses: store.listBusinesses() });
      }

      if (pathname === '/api/staff/assessments') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        return Response.json({ assessments: store.listAllAssessments() });
      }

      if (pathname === '/api/staff/recommendations') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        return Response.json({ recommendations: store.listAllRecommendations() });
      }

      const recReviewMatch = /^\/api\/staff\/recommendations\/([^/]+)\/review$/.exec(pathname);
      if (recReviewMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const recId = decodeURIComponent(recReviewMatch[1]);
        const body = await readJsonBody(request);
        const reviewStatus = body.reviewStatus as ReviewStatus;
        if (!VALID_REVIEW_STATUSES.has(reviewStatus)) {
          throw new StoreError(400, 'validation/invalid-review-status', 'Invalid review status.');
        }
        const reviewNote = typeof body.reviewNote === 'string' ? body.reviewNote : '';
        const recommendation = store.reviewRecommendation(user.uid, recId, reviewStatus, reviewNote);
        return Response.json({ recommendation });
      }

      if (pathname === '/api/staff/cases') {
        requireStaff(user);
        if (method === 'GET') {
          return Response.json({ cases: store.listAllCases() });
        }
        if (method === 'POST') {
          const body = await readJsonBody(request);
          const businessName = asString(body.businessName);
          const ownerUid = asString(body.ownerUid);
          const expertUid = asString(body.expertUid);
          const title = asString(body.title);
          const description = asString(body.description);
          const category = asString(body.category);
          const assessmentId = asString(body.assessmentId) || undefined;
          if (!businessName || !ownerUid || !expertUid || !title || !description || !category) {
            throw new StoreError(400, 'validation/invalid-case', 'Please complete all required case fields.');
          }
          const created = store.createCase(user.uid, {
            businessName,
            ownerUid,
            expertUid,
            assessmentId,
            title,
            description,
            category
          });
          return Response.json({ case: created }, { status: 201 });
        }
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      if (pathname === '/api/staff/applications') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const applications = store.listAllApplications();
        for (const app of applications) {
          if (!app.aiScreening && !app.screening) {
            app.screening = store.queueApplicationScreening(app.id).screening;
          }
          if (app.screening?.status === 'queued') {
            void processScreening(app.id).catch((error) => console.error('Unable to resume SETUP screening', error));
          } else if (app.aiScreening) {
            store.automaticReferralStatus(app, true);
          }
        }
        return Response.json({ applications });
      }

      if (pathname === '/api/staff/decision-analytics') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        return Response.json({ analytics: store.buildGrantDecisionAnalytics() });
      }

      if (pathname === '/api/staff/program-calls/preview') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const body = await readJsonBody(request);
        const targetSectors = asStringArray(body.targetSectors).filter((s): s is BusinessSectorLabel =>
          VALID_SECTORS.has(s)
        );
        const targetDomains = asStringArray(body.targetDomains).filter((d): d is TechnicalDomainLabel =>
          VALID_DOMAINS.has(d)
        );
        const minYearsOperating = asNumber(body.minYearsOperating, 0);
        const preview = store.previewProgramCallAudience(user, {
          targetSectors,
          targetDomains,
          minYearsOperating
        });
        return Response.json({ preview });
      }

      if (pathname === '/api/staff/program-calls') {
        requireStaff(user);
        if (method === 'GET') {
          return Response.json({ programCalls: store.listProgramCalls() });
        }
        if (method === 'POST') {
          const body = await readJsonBody(request);
          const title = asString(body.title);
          const programTrack = asString(body.programTrack);
          const summary = asString(body.summary);
          const deadline = asString(body.deadline) || 'Open rolling intake';
          if (!title || !programTrack || !summary) {
            throw new StoreError(400, 'validation/invalid-call', 'Title, program track, and summary are required.');
          }
          const targetSectors = asStringArray(body.targetSectors).filter((s): s is BusinessSectorLabel =>
            VALID_SECTORS.has(s)
          );
          const targetDomains = asStringArray(body.targetDomains).filter((d): d is TechnicalDomainLabel =>
            VALID_DOMAINS.has(d)
          );
          const minYearsOperating = asNumber(body.minYearsOperating, 0);
          const result = store.publishProgramCall(user, {
            title,
            programTrack,
            targetSectors,
            targetDomains,
            minYearsOperating,
            deadline,
            summary
          });
          return Response.json(result, { status: 201 });
        }
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      const supplierRatingMatch = /^\/api\/staff\/supplier-ratings\/([^/]+)$/.exec(pathname);
      if (supplierRatingMatch) {
        if (method !== 'PUT') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        if (!['admin', 'dost', 'expert'].includes(user.role)) {
          throw new StoreError(403, 'auth/forbidden', 'DOST staff or verified expert access is required.');
        }
        const leadId = decodeURIComponent(supplierRatingMatch[1]);
        const body = await readJsonBody(request);
        const rating = asNumber(body.rating, 0);
        const note = asString(body.note);
        if (rating < 1 || rating > 5 || !note) {
          throw new StoreError(400, 'validation/invalid-rating', 'Provide a rating between 1 and 5 and a verification note.');
        }
        const saved = store.saveSupplierRating(user, leadId, { rating, note });
        return Response.json({ rating: saved });
      }

      if (pathname === '/api/staff/supplier-ratings') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        if (!['admin', 'dost', 'expert'].includes(user.role)) {
          throw new StoreError(403, 'auth/forbidden', 'DOST staff or verified expert access is required.');
        }
        return Response.json({ ratings: store.getSupplierRatings() });
      }

      if (pathname === '/api/staff/decision-chat') {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const body = await readJsonBody(request);
        const appId = asString(body.applicationId);
        const rawMessages = Array.isArray(body.messages) ? body.messages : [];
        const messages: DecisionChatMessage[] = rawMessages
          .map((item): DecisionChatMessage | null => {
            if (!item || typeof item !== 'object') return null;
            const obj = item as Record<string, unknown>;
            const role = obj.role === 'assistant' ? 'assistant' : obj.role === 'user' ? 'user' : null;
            const content = typeof obj.content === 'string' ? obj.content.trim().slice(0, 1200) : '';
            if (!role || !content) return null;
            return { role, content };
          })
          .filter((m): m is DecisionChatMessage => Boolean(m));

        if (!messages.some((m) => m.role === 'user')) {
          throw new StoreError(400, 'validation/invalid-chat', 'Please enter a consultation question.');
        }

        const application = appId ? store.getApplication(appId) : store.listAllApplications()[0] ?? null;
        if (appId && !application) {
          throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
        }

        const response = await runDostDecisionChat({
          application,
          profile: application ? store.getBusinessProfile(application.ownerUid) : null,
          assessment: application ? store.getAssessmentById(application.assessmentId) : null,
          recommendations: application ? store.listRecommendationsForAssessment(application.assessmentId) : [],
          directory: store.listDirectory(),
          knowledgeBase: store.listKnowledge(),
          messages,
          apiKey: config.apiKey,
          model: config.model,
          fetcher: config.fetcher
        });
        return Response.json(response);
      }

      const appClassMatch = /^\/api\/staff\/applications\/([^/]+)\/classification$/.exec(pathname);
      if (appClassMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const appId = decodeURIComponent(appClassMatch[1]);
        const body = await readJsonBody(request);
        const sectorRaw = asString(body.businessSector);
        const domainRaw = asString(body.primaryDomain);
        const interventionRaw = asString(body.interventionType);
        const referralRaw = asString(body.referralTier);
        const reason = asString(body.reason);
        if (!reason) {
          throw new StoreError(400, 'validation/reason-required', 'Provide a reason for overriding classification.');
        }
        const secondaryDomains = asStringArray(body.secondaryDomains).filter((d): d is TechnicalDomainLabel =>
          VALID_DOMAINS.has(d)
        );
        const application = store.overrideApplicationClassification(user, appId, {
          ...(sectorRaw && VALID_SECTORS.has(sectorRaw) ? { businessSector: sectorRaw as BusinessSectorLabel } : {}),
          ...(domainRaw && VALID_DOMAINS.has(domainRaw) ? { primaryDomain: domainRaw as TechnicalDomainLabel } : {}),
          ...(secondaryDomains.length ? { secondaryDomains } : {}),
          ...(asString(body.observedGap) ? { observedGap: asString(body.observedGap) } : {}),
          ...(interventionRaw && VALID_INTERVENTIONS.has(interventionRaw)
            ? { interventionType: interventionRaw as InterventionType }
            : {}),
          ...(referralRaw && VALID_REFERRAL_TIERS.has(referralRaw)
            ? { referralTier: referralRaw as ReferralTier }
            : {}),
          ...(asString(body.referralReason) ? { referralReason: asString(body.referralReason) } : {}),
          reason
        });
        return Response.json({ application });
      }

      const appBriefMatch = /^\/api\/staff\/applications\/([^/]+)\/ai-brief$/.exec(pathname);
      if (appBriefMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const appId = decodeURIComponent(appBriefMatch[1]);
        const app = store.getApplication(appId);
        if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');

        if (app.screening?.status !== 'queued') store.queueApplicationScreening(appId);
        await processScreening(appId);
        const application = store.getApplication(appId);
        if (application?.screening?.status !== 'complete' || !application.aiScreening) {
          throw new StoreError(503, 'application/screening-failed', 'Screening could not finish. Try again.');
        }
        return Response.json({ application, brief: application.aiScreening });
      }

      const appReferralMatch = /^\/api\/staff\/applications\/([^/]+)\/referrals$/.exec(pathname);
      if (appReferralMatch) {
        requireStaff(user);
        const appId = decodeURIComponent(appReferralMatch[1]);
        const application = store.getApplication(appId);
        if (!application) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
        if (method === 'GET') {
          return Response.json({
            automatic: store.automaticReferralStatus(application),
            referrals: store.listAllCases().filter((entry) => entry.applicationId === appId),
            recipients: store.listUsers('expert').filter((entry) => entry.status === 'active')
          });
        }
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        const body = await readJsonBody(request);
        const pathway = asString(body.pathway);
        if (!isReferralPathway(pathway)) {
          throw new StoreError(400, 'case/invalid-pathway', 'Choose a supported referral pathway.');
        }
        const referral = store.referApplication(user, appId, asString(body.recipientUid), pathway, asStringArray(body.sharedKeys));
        return Response.json({ referral }, { status: 201 });
      }

      const appStageMatch = /^\/api\/staff\/applications\/([^/]+)\/stage$/.exec(pathname);
      if (appStageMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const appId = decodeURIComponent(appStageMatch[1]);
        const body = await readJsonBody(request);
        const stage = body.stage as SetupStage;
        if (!VALID_SETUP_STAGES.has(stage)) {
          throw new StoreError(400, 'validation/invalid-stage', 'Invalid DOST SETUP stage.');
        }

        const rtecInput =
          body.rtec && typeof body.rtec === 'object' && !Array.isArray(body.rtec)
            ? (body.rtec as Record<string, unknown>)
            : undefined;
        let rtec: Partial<RtecScorecard> | undefined;
        if (rtecInput) {
          const decision = asString(rtecInput.recommendation, 'pending');
          rtec = {
            technicalScore: asNumber(rtecInput.technicalScore, 0),
            financialScore: asNumber(rtecInput.financialScore, 0),
            marketScore: asNumber(rtecInput.marketScore, 0),
            technicalNotes: asString(rtecInput.technicalNotes),
            financialNotes: asString(rtecInput.financialNotes),
            marketNotes: asString(rtecInput.marketNotes),
            recommendation: (VALID_RTEC_DECISIONS.has(decision)
              ? decision
              : 'pending') as RtecScorecard['recommendation']
          };
        }

        const rawReturn =
          body.returnDetails && typeof body.returnDetails === 'object' && !Array.isArray(body.returnDetails)
            ? (body.returnDetails as Record<string, unknown>)
            : undefined;
        const returnNextActor = asString(rawReturn?.nextActor);
        const returnDetails = rawReturn
          ? {
              correctionNeeded: asString(rawReturn.correctionNeeded),
              nextActor: (returnNextActor === 'DOST PSTO' || returnNextActor === 'Technical Expert'
                ? returnNextActor
                : 'MSME') as 'MSME' | 'DOST PSTO' | 'Technical Expert'
            }
          : undefined;

        const previous = store.getApplication(appId);
        const application = store.advanceApplicationStage(user, appId, {
          stage,
          note: asString(body.note),
          requestedAmount:
            typeof body.requestedAmount === 'number' && Number.isFinite(body.requestedAmount)
              ? body.requestedAmount
              : undefined,
          approvedAmount:
            typeof body.approvedAmount === 'number' && Number.isFinite(body.approvedAmount)
              ? body.approvedAmount
              : undefined,
          setupPhase:
            typeof body.setupPhase === 'number' && Number.isFinite(body.setupPhase) ? body.setupPhase : undefined,
          refundMonths:
            body.refundMonths === 60 ? 60 : body.refundMonths === 36 ? 36 : undefined,
          hardCopySubmitted: typeof body.hardCopySubmitted === 'boolean' ? body.hardCopySubmitted : undefined,
          moaNumber: typeof body.moaNumber === 'string' ? body.moaNumber : undefined,
          pdcCount:
            typeof body.pdcCount === 'number' && Number.isFinite(body.pdcCount) ? body.pdcCount : undefined,
          returnDetails,
          rtec
        });
        if (config.caseEmail && previous) {
          const recipient = store.getActiveUserEmail(application.ownerUid);
          if (recipient) void sendCaseStatusEmail(config.caseEmail, recipient, previous, application).catch((error: unknown) => {
            console.error('Application saved, but case email failed:', error instanceof Error ? error.message : 'Unknown error');
          });
        }
        return Response.json({ application });
      }

      if (pathname === '/api/staff/users') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const roleParam = url.searchParams.get('role');
        if (roleParam && !VALID_ROLES.has(roleParam as UserRole)) {
          throw new StoreError(400, 'validation/invalid-role', 'Invalid role filter.');
        }
        return Response.json({ users: store.listUsers((roleParam as UserRole) || undefined) });
      }

      const staffResetPwMatch = /^\/api\/staff\/users\/([^/]+)\/reset-password$/.exec(pathname);
      if (staffResetPwMatch) {
        if (method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        if (user.role !== 'admin') {
          throw new StoreError(403, 'auth/forbidden', 'Administrator access is required to reset user passwords.');
        }
        const targetUid = decodeURIComponent(staffResetPwMatch[1]);
        const body = await readJsonBody(request);
        const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
        const updated = store.resetUserPassword(user.uid, targetUid, newPassword);
        return Response.json({ user: updated });
      }

      const staffUserMatch = /^\/api\/staff\/users\/([^/]+)$/.exec(pathname);
      if (staffUserMatch) {
        if (method !== 'PATCH') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        if (user.role !== 'admin') {
          throw new StoreError(403, 'auth/forbidden', 'Administrator access is required to manage accounts.');
        }
        const targetUid = decodeURIComponent(staffUserMatch[1]);
        const body = await readJsonBody(request);
        const role = body.role as UserRole;
        const status = body.status as AccountStatus;
        if (!VALID_ROLES.has(role) || !VALID_STATUSES.has(status)) {
          throw new StoreError(400, 'validation/invalid-access', 'Valid role and status are required.');
        }
        const updated = store.updateUserAccess(user.uid, targetUid, role, status);
        if (role === 'expert' && status === 'active') retryAutomaticReferrals();
        return Response.json({ user: updated });
      }

      // Directory & Knowledge Base
      if (pathname === '/api/directory') {
        if (method === 'GET') {
          return Response.json({ entries: store.listDirectory() });
        }
        if (method === 'POST') {
          requireStaff(user);
          const body = await readJsonBody(request);
          const type = body.type as DirectoryType;
          const name = asString(body.name);
          const organization = asString(body.organization);
          const location = asString(body.location);
          const contact = asString(body.contact);
          const expertise = asStringArray(body.expertise);
          const verified = typeof body.verified === 'boolean' ? body.verified : true;
          if (!VALID_DIRECTORY_TYPES.has(type) || !name || !organization || !location || !contact) {
            throw new StoreError(400, 'validation/invalid-directory', 'Please complete all directory fields.');
          }
          const entry = store.addDirectoryEntry({ type, name, organization, expertise, location, contact, verified });
          if (entry.verified) retryAutomaticReferrals();
          return Response.json({ entry }, { status: 201 });
        }
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      if (pathname === '/api/knowledge') {
        if (method === 'GET') {
          return Response.json({ docs: store.listKnowledge() });
        }
        if (method === 'POST') {
          requireStaff(user);
          const body = await readJsonBody(request);
          const title = asString(body.title);
          const source = asString(body.source);
          const content = asString(body.content);
          if (!title || !source || !content) {
            throw new StoreError(400, 'validation/invalid-knowledge', 'Title, source, and content are required.');
          }
          const doc = store.addKnowledge({ title, source, content });
          return Response.json({ doc }, { status: 201 });
        }
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      return Response.json({ error: 'Endpoint not found' }, { status: 404 });
    } catch (error) {
      if (error instanceof StoreError) {
        return Response.json({ code: error.code, error: error.message }, { status: error.status });
      }
      return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}

export function createLocalApiMiddleware(
  config: LocalApiConfig = {}
): (request: IncomingMessage, response: ServerResponse, next: () => void) => Promise<void> {
  const handle = createLocalApiHandler(config);

  return async (request: IncomingMessage, response: ServerResponse, next: () => void) => {
    const rawUrl = request.url || '/';
    const pathname = rawUrl.split('?')[0];
    if (!pathname.startsWith('/api/')) return next();

    const isAiPath = pathname === '/api/assistant' || pathname === '/api/assessment-follow-ups';
    const isUploadPath = pathname.endsWith('/upload');
    const maxBytes = isAiPath ? AI_BODY_LIMIT : isUploadPath ? UPLOAD_BODY_LIMIT : API_BODY_LIMIT;

    let result: Response;
    try {
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      const method = (request.method || 'GET').toUpperCase();
      if (method !== 'GET' && method !== 'HEAD') {
        for await (const chunk of request.iterator({ destroyOnReturn: false })) {
          bytes += chunk.length;
          if (bytes > maxBytes) {
            request.resume();
            response.writeHead(413, { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' });
            response.end(JSON.stringify({ error: 'Request exceeds the size limit' }));
            return;
          }
          chunks.push(chunk);
        }
      }
      const headers: Record<string, string> = {};
      if (typeof request.headers.authorization === 'string') {
        headers.Authorization = request.headers.authorization;
      }
      if (typeof request.headers['content-type'] === 'string') {
        headers['Content-Type'] = request.headers['content-type'];
      }
      result = await handle(
        new Request('http://localhost' + rawUrl, {
          method,
          headers,
          body: method !== 'GET' && method !== 'HEAD' ? Buffer.concat(chunks) : undefined
        })
      );
    } catch {
      result = Response.json({ error: 'Local API request failed' }, { status: 503 });
    }

    const contentType = result.headers.get('content-type') || 'application/json';
    const disposition = result.headers.get('content-disposition');
    response.writeHead(result.status, {
      'Cache-Control': 'no-store',
      'Content-Type': contentType,
      ...(disposition ? { 'Content-Disposition': disposition } : {})
    });
    if (contentType.startsWith('application/json') || contentType.startsWith('text/')) {
      response.end(await result.text());
    } else {
      response.end(Buffer.from(await result.arrayBuffer()));
    }
  };
}
