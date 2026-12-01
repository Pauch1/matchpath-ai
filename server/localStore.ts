import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  approvalTierForAmount,
  applicationTrack,
  createChecklistForTrack,
  inferServiceTrack,
  SERVICE_STAGE_LABELS,
  SERVICE_TRACKS,
  createEmptyRtecScorecard,
  evaluateSetupEligibility,
  extractProvince,
  officeLevelForStage,
  SETUP_IFUND_CAP
} from '../src/services/dostWorkflow.ts';
import { classifyMsmeConcern, evaluateCaseReadiness } from '../src/services/marketScoping.ts';
import { recommendationMatchesAssistance } from '../src/services/matchingEngine.ts';
import type { AccountStatus, UserProfile, UserRole } from '../src/types/auth';
import type {
  AiScreeningBrief,
  AssessmentAnswers,
  AssessmentRecord,
  AutomaticReferral,
  AssistanceProgramCall,
  BusinessProfile,
  BusinessSectorLabel,
  ChecklistDocStatus,
  DirectoryEntry,
  DirectoryType,
  ExpertCase,
  ExpertCaseContext,
  GrantDecisionAnalytics,
  InterventionType,
  KnowledgeDoc,
  MsmeNotification,
  ReferralTier,
  ReviewStatus,
  RtecScorecard,
  ScopedSupplierMatch,
  SetupApplication,
  ServiceTrack,
  SetupProposal,
  SetupStage,
  TechnicalClassification,
  TechnicalDomainLabel,
  TechnologyRecommendation,
  VerifiedSupplierRating
} from '../src/types/workspace';

import { getReferralRecommendation, matchingDostAgencies } from './automaticReferral.ts';
import {
  createSeedDatabase,
  hashPassword,
  verifyPassword,
  type LocalDatabase,
  type StoredUser
} from './seedData.ts';


const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type SafeUser = UserProfile;

export class StoreError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function toSafeUser(user: StoredUser): SafeUser {
  const { passwordHash, ...profile } = user;
  void passwordHash;
  return profile;
}

function toTimestamp(value: unknown): number {
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  return 0;
}

function newestFirst<T>(items: readonly T[], readDate: (item: T) => unknown): T[] {
  return [...items].sort((a, b) => toTimestamp(readDate(b)) - toTimestamp(readDate(a)));
}

export class LocalStore {
  private readonly dbFile: string | null;
  private readonly uploadsDir: string | null;
  private readonly memoryUploads = new Map<string, { data: Buffer; mimeType: string; fileName: string; ownerUid: string }>();
  private readonly secret: string;
  private db: LocalDatabase;

  constructor(options: { dataDir?: string; inMemory?: boolean; sessionSecret?: string } = {}) {
    if (options.inMemory) {
      this.dbFile = null;
      this.uploadsDir = null;
      this.secret = options.sessionSecret || randomBytes(32).toString('hex');
      this.db = createSeedDatabase();
      return;
    }

    const dir = options.dataDir || path.resolve(process.cwd(), '.local-data');
    mkdirSync(dir, { recursive: true });
    this.dbFile = path.join(dir, 'matchpath-db.json');
    this.uploadsDir = path.join(dir, 'uploads');
    mkdirSync(this.uploadsDir, { recursive: true });

    const secretFile = path.join(dir, 'session.secret');
    if (options.sessionSecret) {
      this.secret = options.sessionSecret;
    } else if (existsSync(secretFile)) {
      this.secret = readFileSync(secretFile, 'utf8').trim();
    } else {
      this.secret = randomBytes(32).toString('hex');
      writeFileSync(secretFile, this.secret, 'utf8');
    }

    if (existsSync(this.dbFile)) {
      this.db = JSON.parse(readFileSync(this.dbFile, 'utf8')) as LocalDatabase;
      this.db.setupApplications ??= [];
      this.db.supplierRatings ??= {};
      this.db.programCalls ??= [];
      this.db.notifications ??= [];
      this.db.knowledgeBase ??= [];
      const seedKb = createSeedDatabase().knowledgeBase;
      let kbAdded = false;
      for (const doc of seedKb) {
        if (!this.db.knowledgeBase.some((existing) => existing.id === doc.id)) {
          this.db.knowledgeBase.push(doc);
          kbAdded = true;
        }
      }
      if (kbAdded) this.persist();
    } else {
      this.db = createSeedDatabase();
      this.persist();
    }
  }

  private persist(): void {
    if (!this.dbFile) return;
    const tmpFile = `${this.dbFile}.${process.pid}.${Date.now()}.tmp`;
    writeFileSync(tmpFile, JSON.stringify(this.db, null, 2), 'utf8');
    renameSync(tmpFile, this.dbFile);
  }

  signToken(uid: string): string {
    const payload = Buffer.from(
      JSON.stringify({ sub: uid, exp: Date.now() + TOKEN_TTL_MS }),
      'utf8'
    ).toString('base64url');
    const sig = createHmac('sha256', this.secret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  verifyToken(authorization: string | null | undefined): SafeUser | null {
    if (!authorization || !authorization.startsWith('Bearer ')) return null;
    const token = authorization.slice('Bearer '.length).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expected = createHmac('sha256', this.secret).update(payload).digest('base64url');
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    try {
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        sub?: unknown;
        exp?: unknown;
      };
      if (typeof parsed.sub !== 'string' || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
        return null;
      }
      const user = this.db.users.find((u) => u.uid === parsed.sub);
      return user ? toSafeUser(user) : null;
    } catch {
      return null;
    }
  }

  register(input: {
    fullName: string;
    organization: string;
    email: string;
    password: string;
  }): { token: string; profile: SafeUser } {
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const organization = input.organization.trim();
    if (!fullName || !organization || !email || input.password.length < 8) {
      throw new StoreError(400, 'auth/invalid-input', 'Please complete all required fields.');
    }
    if (this.db.users.some((u) => u.email.toLowerCase() === email)) {
      throw new StoreError(409, 'auth/email-already-in-use', 'This email address is already registered.');
    }
    const now = new Date().toISOString();
    const user: StoredUser = {
      uid: `user-${randomUUID()}`,
      fullName,
      organization,
      email,
      role: 'msme',
      status: 'active',
      passwordHash: hashPassword(input.password),
      createdAt: now,
      updatedAt: now
    };
    this.db.users.push(user);
    this.persist();
    return { token: this.signToken(user.uid), profile: toSafeUser(user) };
  }

  login(emailInput: string, password: string): { token: string; profile: SafeUser } {
    const email = emailInput.trim().toLowerCase();
    const user = this.db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new StoreError(401, 'auth/invalid-credential', 'Invalid email or password.');
    }
    if (user.status !== 'active') {
      throw new StoreError(
        403,
        'auth/account-inactive',
        'Your account is not active. Please contact the system administrator.'
      );
    }
    return { token: this.signToken(user.uid), profile: toSafeUser(user) };
  }

  getUser(uid: string): SafeUser | null {
    const user = this.db.users.find((u) => u.uid === uid);
    return user ? toSafeUser(user) : null;
  }

  getBusinessProfile(uid: string): BusinessProfile | null {
    return this.db.businessProfiles.find((p) => p.ownerUid === uid) ?? null;
  }

  saveBusinessProfile(
    uid: string,
    input: Omit<BusinessProfile, 'ownerUid' | 'createdAt' | 'updatedAt'>
  ): BusinessProfile {
    const now = new Date().toISOString();
    const index = this.db.businessProfiles.findIndex((p) => p.ownerUid === uid);
    const existing = index >= 0 ? this.db.businessProfiles[index] : null;
    const saved: BusinessProfile = {
      ...input,
      profileDocuments: existing?.profileDocuments ?? input.profileDocuments,
      ownerUid: uid,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };
    if (index >= 0) this.db.businessProfiles[index] = saved;
    else this.db.businessProfiles.push(saved);
    this.triggerProgramMatchNotifications(uid);
    this.persist();
    return saved;
  }

  saveProfileDocumentUpload(
    actor: SafeUser,
    docKey: string,
    input: { fileName: string; mimeType: string; data: Buffer }
  ): BusinessProfile {
    const allowedKeys = new Set([
      'business-registration',
      'lgu-permit',
      'bir-registration',
      'bir-2303',
      'barangay-permit',
      'historical-fs-3yr',
      'board-res-or-fda',
      'fda-lto'
    ]);
    if (!allowedKeys.has(docKey)) {
      throw new StoreError(400, 'validation/invalid-doc-key', 'Unsupported profile registration document type.');
    }
    const normalizedKey =
      docKey === 'bir-2303' ? 'bir-registration' : docKey === 'fda-lto' ? 'board-res-or-fda' : docKey;
    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'proof.pdf';
    const fileId = `${randomUUID()}-${safeName}`;
    if (this.uploadsDir) {
      writeFileSync(path.join(this.uploadsDir, fileId), input.data);
      writeFileSync(
        path.join(this.uploadsDir, `${fileId}.meta.json`),
        JSON.stringify({ mimeType: input.mimeType, fileName: safeName, ownerUid: actor.uid })
      );
    } else {
      this.memoryUploads.set(fileId, { data: input.data, mimeType: input.mimeType, fileName: safeName, ownerUid: actor.uid });
    }

    const now = new Date().toISOString();
    const fileUrl = `/api/uploads/${encodeURIComponent(fileId)}`;
    const proof = {
      fileName: safeName,
      fileUrl,
      fileMime: input.mimeType,
      fileSize: input.data.length,
      uploadedAt: now
    };

    const index = this.db.businessProfiles.findIndex((p) => p.ownerUid === actor.uid);
    let saved: BusinessProfile;
    if (index >= 0) {
      const existing = this.db.businessProfiles[index];
      saved = {
        ...existing,
        profileDocuments: {
          ...(existing.profileDocuments ?? {}),
          [normalizedKey]: proof
        },
        updatedAt: now
      };
      this.db.businessProfiles[index] = saved;
    } else {
      saved = {
        ownerUid: actor.uid,
        businessName: actor.organization || actor.fullName,
        ownerName: actor.fullName,
        email: actor.email,
        phone: '',
        address: '',
        industry: '',
        employeeCount: 0,
        yearsOperating: 0,
        annualRevenueRange: '',
        description: '',
        technologyUsed: [],
        profileDocuments: { [normalizedKey]: proof },
        createdAt: now,
        updatedAt: now
      };
      this.db.businessProfiles.push(saved);
    }

    // Carry uploaded registration proofs into any existing SETUP applications for this MSME
    for (const app of this.db.setupApplications ?? []) {
      if (app.ownerUid !== actor.uid) continue;
      const doc = app.documents.find((d) => d.key === normalizedKey);
      if (doc && doc.status !== 'verified') {
        doc.status = 'submitted';
        doc.fileName = safeName;
        doc.fileUrl = fileUrl;
        doc.fileMime = input.mimeType;
        doc.fileSize = input.data.length;
        doc.reference = doc.reference || `Uploaded on Business Profile (${safeName})`;
        doc.updatedAt = now;
        app.updatedAt = now;
      }
    }

    this.persist();
    return saved;
  }

  listMyAssessments(uid: string): AssessmentRecord[] {
    return newestFirst(
      this.db.assessments.filter((a) => a.ownerUid === uid),
      (item) => item.submittedAt
    );
  }

  createAssessment(
    uid: string,
    input: { answers: AssessmentAnswers; businessName: string; industry: string; overallScore: number }
  ): AssessmentRecord {
    const profile = this.getBusinessProfile(uid);
    const draft: AssessmentRecord = {
      id: `assessment-${randomUUID()}`,
      ownerUid: uid,
      businessName: input.businessName,
      industry: input.industry,
      answers: input.answers,
      overallScore: input.overallScore,
      submittedAt: new Date().toISOString()
    };
    draft.classification = classifyMsmeConcern({ profile, assessment: draft });
    this.db.assessments.push(draft);
    this.triggerProgramMatchNotifications(uid);
    this.persist();
    return draft;
  }

  listMyRecommendations(uid: string): TechnologyRecommendation[] {
    return newestFirst(
      this.db.technologyRecommendations.filter((r) => r.ownerUid === uid),
      (item) => item.createdAt
    );
  }

  replaceRecommendations(
    uid: string,
    assessmentId: string,
    matches: Omit<TechnologyRecommendation, 'id' | 'ownerUid' | 'assessmentId' | 'createdAt' | 'reviewStatus'>[]
  ): TechnologyRecommendation[] {
    const assessment = this.db.assessments.find((a) => a.id === assessmentId && a.ownerUid === uid);
    if (!assessment) throw new StoreError(404, 'assessment/not-found', 'Assessment not found.');

    this.db.technologyRecommendations = this.db.technologyRecommendations.filter(
      (r) => !(r.ownerUid === uid && r.assessmentId === assessmentId)
    );
    const now = new Date().toISOString();
    const created: TechnologyRecommendation[] = matches.map((match) => ({
      ...match,
      id: `rec-${randomUUID()}`,
      ownerUid: uid,
      assessmentId,
      reviewStatus: 'pending',
      createdAt: now
    }));
    this.db.technologyRecommendations.push(...created);
    this.persist();
    return created;
  }

  listMyCases(uid: string): ExpertCase[] {
    return newestFirst(
      this.db.expertCases.filter((c) => c.ownerUid === uid),
      (item) => item.updatedAt
    );
  }

  listExpertCases(uid: string): ExpertCase[] {
    return newestFirst(
      this.db.expertCases.filter((c) => c.expertUid === uid),
      (item) => item.updatedAt
    );
  }

  getExpertCaseContext(actor: SafeUser, caseId: string): ExpertCaseContext {
    const existing = this.db.expertCases.find((c) => c.id === caseId);
    if (!existing) throw new StoreError(404, 'case/not-found', 'Case not found.');
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    if (!isStaff && existing.expertUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'Only the assigned expert or DOST staff can inspect this case dossier.');
    }

    if (!isStaff && existing.routingSource === 'automatic') {
      return { caseId, businessProfile: null, latestAssessment: null, setupApplication: null };
    }

    const businessProfile = this.getBusinessProfile(existing.ownerUid);
    const latestAssessment =
      (existing.assessmentId ? this.getAssessmentById(existing.assessmentId) : null) ??
      this.listMyAssessments(existing.ownerUid)[0] ??
      null;
    const app = existing.applicationId ? this.getApplication(existing.applicationId) : this.listMyApplications(existing.ownerUid)[0] ?? null;

    return {
      caseId: existing.id || caseId,
      businessProfile: existing.applicationId && businessProfile ? { ...businessProfile, profileDocuments: undefined } : businessProfile,
      latestAssessment,
      setupApplication: app
        ? {
            id: app.id,
            stage: app.stage,
            province: app.province || extractProvince(businessProfile?.address),
            requestedAmount: app.requestedAmount,
            approvedAmount: app.approvedAmount,
            programTrack: app.programTrack,
            classification: app.classification,
            canvassingShortlist: app.canvassingShortlist ?? [],
            uploadedDocuments: app.documents.filter((doc) => existing.applicationId
              ? Boolean(doc.fileUrl && existing.sharedProofUrls?.includes(doc.fileUrl))
              : Boolean(doc.fileUrl) || doc.status !== 'missing'),
            proposalSummary: app.proposal?.executiveSummary,
            returnDetails: app.returnDetails
          }
        : null
    };
  }

  updateCase(
    actor: SafeUser,
    caseId: string,
    patch: { status: ExpertCase['status']; notes: string }
  ): ExpertCase {
    const index = this.db.expertCases.findIndex((c) => c.id === caseId);
    if (index < 0) throw new StoreError(404, 'case/not-found', 'Case not found.');
    const existing = this.db.expertCases[index];
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    if (!isStaff && existing.expertUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'Only the assigned expert or DOST staff can update this case.');
    }
    const updated: ExpertCase & { lastUpdatedBy?: string } = {
      ...existing,
      status: patch.status,
      notes: patch.notes,
      updatedAt: new Date().toISOString(),
      lastUpdatedBy: actor.uid
    };
    this.db.expertCases[index] = updated;
    this.persist();
    return updated;
  }

  getReportSummary(actor: SafeUser): {
    businessCount: number;
    assessmentCount: number;
    recommendationCount: number;
    caseCount: number;
    averageScore: number;
    pendingReviews: number;
    approvedReviews: number;
    openCases: number;
    applicationCount: number;
    rtecQueueCount: number;
    moaApprovedCount: number;
    industries: Record<string, number>;
    setupPipeline: {
      totalRequestedPhp: number;
      totalApprovedPhp: number;
      hardCopyReceivedCount: number;
      returnedCount: number;
      verifiedDocsCount: number;
      totalRequiredDocsCount: number;
      byStage: Record<string, number>;
      byProvince: Record<string, number>;
    };
  } {
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    const businesses = isStaff
      ? this.db.businessProfiles
      : this.db.businessProfiles.filter((b) => b.ownerUid === actor.uid);
    const assessments = isStaff
      ? this.db.assessments
      : this.db.assessments.filter((a) => a.ownerUid === actor.uid);
    const recs = isStaff
      ? this.db.technologyRecommendations
      : this.db.technologyRecommendations.filter((r) => r.ownerUid === actor.uid);
    const cases = isStaff
      ? this.db.expertCases
      : this.db.expertCases.filter((c) => c.ownerUid === actor.uid);
    const apps = isStaff
      ? (this.db.setupApplications ?? [])
      : (this.db.setupApplications ?? []).filter((a) => a.ownerUid === actor.uid);

    const averageScore = assessments.length
      ? Math.round(assessments.reduce((sum, a) => sum + Number(a.overallScore || 0), 0) / assessments.length)
      : 0;
    const industries: Record<string, number> = {};
    for (const b of businesses) {
      const key = b.industry || 'Unspecified';
      industries[key] = (industries[key] || 0) + 1;
    }

    const byStage: Record<string, number> = {};
    const byProvince: Record<string, number> = {};
    let totalRequestedPhp = 0;
    let totalApprovedPhp = 0;
    let hardCopyReceivedCount = 0;
    let returnedCount = 0;
    let verifiedDocsCount = 0;
    let totalRequiredDocsCount = 0;

    for (const app of apps) {
      byStage[app.stage] = (byStage[app.stage] || 0) + 1;
      const profile = this.getBusinessProfile(app.ownerUid);
      const prov = app.province || extractProvince(profile?.address) || 'MIMAROPA';
      byProvince[prov] = (byProvince[prov] || 0) + 1;
      totalRequestedPhp += Number(app.requestedAmount || 0);
      totalApprovedPhp += Number(app.approvedAmount || 0);
      if (app.hardCopySubmitted) hardCopyReceivedCount += 1;
      if (app.stage === 'returned') returnedCount += 1;
      const requiredDocs = (app.documents ?? []).filter((d) => d.required && d.status !== 'not-applicable');
      totalRequiredDocsCount += requiredDocs.length;
      verifiedDocsCount += requiredDocs.filter((d) => d.status === 'verified').length;
    }

    return {
      businessCount: businesses.length,
      assessmentCount: assessments.length,
      recommendationCount: recs.length,
      caseCount: cases.length,
      averageScore,
      pendingReviews: recs.filter((r) => (r.reviewStatus ?? 'pending') === 'pending').length,
      approvedReviews: recs.filter((r) => r.reviewStatus === 'approved').length,
      openCases: cases.filter((c) => c.status !== 'resolved').length,
      applicationCount: apps.length,
      rtecQueueCount: apps.filter((a) => ['intake', 'tna', 'documents', 'rtec', 'approval'].includes(a.stage)).length,
      moaApprovedCount: apps.filter((a) => a.stage === 'moa-pdc' || a.stage === 'monitoring').length,
      industries,
      setupPipeline: {
        totalRequestedPhp,
        totalApprovedPhp,
        hardCopyReceivedCount,
        returnedCount,
        verifiedDocsCount,
        totalRequiredDocsCount,
        byStage,
        byProvince
      }
    };
  }

  listBusinesses(): (BusinessProfile & { id: string })[] {
    return newestFirst(
      this.db.businessProfiles.map((b) => ({ id: b.ownerUid, ...b })),
      (item) => item.updatedAt
    );
  }

  listAllAssessments(): AssessmentRecord[] {
    return newestFirst(this.db.assessments, (item) => item.submittedAt);
  }

  listAllRecommendations(): TechnologyRecommendation[] {
    return newestFirst(this.db.technologyRecommendations, (item) => item.createdAt);
  }

  reviewRecommendation(
    actorUid: string,
    id: string,
    reviewStatus: ReviewStatus,
    reviewNote: string
  ): TechnologyRecommendation {
    const index = this.db.technologyRecommendations.findIndex((r) => r.id === id);
    if (index < 0) throw new StoreError(404, 'recommendation/not-found', 'Recommendation not found.');
    const updated: TechnologyRecommendation & { reviewedAt?: string } = {
      ...this.db.technologyRecommendations[index],
      reviewStatus,
      reviewNote: reviewNote.trim(),
      reviewedBy: actorUid,
      reviewedAt: new Date().toISOString()
    };
    this.db.technologyRecommendations[index] = updated;
    this.pushNotification({
      ownerUid: updated.ownerUid,
      kind: 'review-update',
      title: `DOST review: ${updated.title} marked ${reviewStatus}`,
      message: reviewNote.trim() || `DOST personnel updated your ${updated.title} recommendation to ${reviewStatus}.`,
      programTrack: updated.dostProgram,
      actionRoute: '/msme/technology-matching',
      actionLabel: 'View review note'
    });
    this.persist();
    return updated;
  }

  listAllCases(): ExpertCase[] {
    return newestFirst(this.db.expertCases, (item) => item.updatedAt);
  }

  createCase(
    actorUid: string,
    input: {
      businessName: string;
      ownerUid: string;
      expertUid: string;
      applicationId?: string;
      sharedProofUrls?: string[];
      routingSource?: ExpertCase['routingSource'];
      routingAgency?: string;
      assessmentId?: string;
      title: string;
      description: string;
      category: string;
    }
  ): ExpertCase {
    const now = new Date().toISOString();
    const record: ExpertCase = {
      id: `case-${randomUUID()}`,
      ...input,
      status: 'pending',
      notes: '',
      createdBy: actorUid,
      createdAt: now,
      updatedAt: now
    };
    this.db.expertCases.push(record);
    this.persist();
    return record;
  }

  automaticReferralStatus(app: SetupApplication, assign = false): AutomaticReferral {
    const existing = this.listAllCases().find((item) => item.applicationId === app.id);
    if (existing) {
      const receiver = this.db.users.find((user) => user.uid === existing.expertUid);
      return {
        status: existing.status === 'resolved' ? 'closed' : 'assigned',
        pathway: existing.category,
        agency: existing.routingAgency ?? receiver?.organization,
        recipientName: receiver?.fullName
      };
    }
    if (app.stage === 'disapproved' || app.stage === 'returned' || app.stage === 'monitoring') return { status: 'closed' };
    if (app.screening?.status === 'failed') return { status: 'needs-classification' };
    if (!app.aiScreening || app.screening?.status === 'queued') return { status: 'screening' };
    const route = getReferralRecommendation(app);
    if (!route.pathway) return { status: 'needs-classification' };

    const province = app.province || extractProvince(this.getBusinessProfile(app.ownerUid)?.address);
    const agencies = matchingDostAgencies(this.listDirectory(), route.pathway, province);
    const activeExperts = this.listUsers('expert').filter((expert) => expert.status === 'active');
    const coveringAgencies = agencies.some((agency) => agency.officeLevel !== 'National')
      ? agencies.filter((agency) => agency.officeLevel !== 'National')
      : agencies;
    const matches = new Map(coveringAgencies.flatMap((agency) => {
      const expert = activeExperts.find((user) => user.email.toLowerCase() === agency.contact.trim().toLowerCase());
      return expert ? [[expert.uid, { agency, expert }] as const] : [];
    }));
    if (!coveringAgencies.length) return { status: 'waiting-for-agency', ...route };
    const match = matches.size === 1 ? [...matches.values()][0] : undefined;
    if (!match || !assign) return {
      status: 'waiting-for-account',
      ...route,
      agency: coveringAgencies.length === 1 ? coveringAgencies[0].organization : undefined
    };

    this.createCase('automatic-referral', {
      applicationId: app.id,
      businessName: app.businessName,
      ownerUid: app.ownerUid,
      expertUid: match.expert.uid,
      title: route.pathway + ' — ' + app.businessName,
      category: route.pathway,
      description: 'Review this request for ' + route.pathway.toLowerCase() + ' assistance and record the next step.',
      routingSource: 'automatic',
      routingAgency: match.agency.organization,
      sharedProofUrls: []
    });
    return { status: 'assigned', ...route, agency: match.agency.organization, recipientName: match.expert.fullName };
  }

  referApplication(actor: SafeUser, appId: string, recipientUid: string, pathway: string, sharedKeys: string[]): ExpertCase {
    const app = this.getApplication(appId);
    if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
    const recipient = this.listUsers('expert').find((entry) => entry.uid === recipientUid && entry.status === 'active');
    if (!recipient) throw new StoreError(400, 'case/invalid-recipient', 'Choose an active referral account.');
    const existing = this.db.expertCases.find((entry) =>
      entry.applicationId === appId && entry.expertUid === recipientUid && entry.category === pathway && entry.status !== 'resolved'
    );
    if (existing) throw new StoreError(409, 'case/already-referred', 'This pathway already has an open referral for that recipient.');
    return this.createCase(actor.uid, {
      applicationId: app.id,
      businessName: app.businessName,
      ownerUid: app.ownerUid,
      expertUid: recipient.uid,
      assessmentId: app.assessmentId,
      title: pathway + ' — ' + app.businessName,
      category: pathway,
      description: app.classification?.observedGap || 'Review the assigned project and its shared evidence.',
      sharedProofUrls: app.documents.flatMap((doc) => doc.fileUrl && sharedKeys.includes(doc.key) ? [doc.fileUrl] : [])
    });
  }

  getActiveUserEmail(uid: string): string | undefined {
    return this.db.users.find((user) => user.uid === uid && user.status === 'active')?.email;
  }

  listUsers(role?: UserRole): SafeUser[] {
    const list = role ? this.db.users.filter((u) => u.role === role) : this.db.users;
    return list.map(toSafeUser);
  }

  updateUserAccess(actorUid: string, targetUid: string, role: UserRole, status: AccountStatus): SafeUser {
    if (actorUid === targetUid) {
      throw new StoreError(400, 'auth/self-update-denied', 'You cannot change your own role or status.');
    }
    const index = this.db.users.findIndex((u) => u.uid === targetUid);
    if (index < 0) throw new StoreError(404, 'auth/user-not-found', 'User not found.');
    const updated: StoredUser = {
      ...this.db.users[index],
      role,
      status,
      updatedAt: new Date().toISOString()
    };
    this.db.users[index] = updated;
    this.persist();
    return toSafeUser(updated);
  }

  resetUserPassword(actorUid: string, targetUid: string, newPassword: string): SafeUser {
    if (actorUid === targetUid) {
      throw new StoreError(400, 'auth/self-reset-denied', 'Use your profile settings instead of resetting your own account here.');
    }
    if (newPassword.length < 8) {
      throw new StoreError(400, 'auth/weak-password', 'Temporary password must be at least 8 characters long.');
    }
    const index = this.db.users.findIndex((u) => u.uid === targetUid);
    if (index < 0) throw new StoreError(404, 'auth/user-not-found', 'User not found.');
    const updated: StoredUser = {
      ...this.db.users[index],
      passwordHash: hashPassword(newPassword),
      updatedAt: new Date().toISOString()
    };
    this.db.users[index] = updated;
    this.persist();
    return toSafeUser(updated);
  }

  listDirectory(): DirectoryEntry[] {
    return [...this.db.directory].sort((a, b) => a.name.localeCompare(b.name));
  }

  addDirectoryEntry(input: {
    type: DirectoryType;
    name: string;
    organization: string;
    expertise: string[];
    location: string;
    contact: string;
    verified: boolean;
  }): DirectoryEntry {
    const entry: DirectoryEntry = {
      id: `dir-${randomUUID()}`,
      ...input,
      createdAt: new Date().toISOString()
    };
    this.db.directory.push(entry);
    this.persist();
    return entry;
  }

  listKnowledge(): KnowledgeDoc[] {
    return [...this.db.knowledgeBase];
  }

  addKnowledge(input: { title: string; source: string; content: string }): KnowledgeDoc {
    const docEntry: KnowledgeDoc = {
      id: `kb-${randomUUID()}`,
      ...input,
      createdAt: new Date().toISOString()
    };
    this.db.knowledgeBase.push(docEntry);
    this.persist();
    return docEntry;
  }

  listMyApplications(uid: string): SetupApplication[] {
    return newestFirst(
      (this.db.setupApplications ?? []).filter((a) => a.ownerUid === uid),
      (item) => item.updatedAt
    );
  }

  listAllApplications(): SetupApplication[] {
    return newestFirst(this.db.setupApplications ?? [], (item) => item.updatedAt).map((app) => {
      if (app.province) return app;
      const profile = this.getBusinessProfile(app.ownerUid);
      return {
        ...app,
        province: extractProvince(profile?.address)
      };
    });
  }

  getApplication(id: string): SetupApplication | null {
    return (this.db.setupApplications ?? []).find((a) => a.id === id) ?? null;
  }

  getAssessmentById(id: string): AssessmentRecord | null {
    return this.db.assessments.find((a) => a.id === id) ?? null;
  }

  listRecommendationsForAssessment(assessmentId: string): TechnologyRecommendation[] {
    return this.db.technologyRecommendations.filter((r) => r.assessmentId === assessmentId);
  }

  createApplication(
    actor: SafeUser,
    input: { assessmentId: string; serviceTrack?: ServiceTrack; requestedAmount?: number; setupPhase?: number; refundMonths?: number; note?: string }
  ): SetupApplication {
    const assessment = this.db.assessments.find((a) => a.id === input.assessmentId);
    if (!assessment) throw new StoreError(404, 'assessment/not-found', 'Assessment not found.');
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    if (!isStaff && assessment.ownerUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'You can only apply for your own assessment.');
    }

    const serviceTrack = input.serviceTrack ?? inferServiceTrack(assessment.answers.guided?.assistanceTypes);
    const funding = serviceTrack === 'setup-ifund';
    this.db.setupApplications ??= [];
    const existing = this.db.setupApplications.find(
      (a) => a.ownerUid === assessment.ownerUid && a.assessmentId === assessment.id && applicationTrack(a) === serviceTrack
    );
    if (existing) return existing;

    const profile = this.getBusinessProfile(assessment.ownerUid);
    const recs = this.listRecommendationsForAssessment(assessment.id!);
    const inferredAmount = recs
      .filter((r) => r.costMin >= 8000 && r.reviewStatus !== 'rejected' && recommendationMatchesAssistance(r.techId, assessment.answers.guided?.assistanceTypes?.length ? ['equipment'] : []))
      .reduce((sum, r) => sum + r.costMax, 0);
    const rawAmount =
      typeof input.requestedAmount === 'number' && Number.isFinite(input.requestedAmount) && input.requestedAmount > 0
        ? input.requestedAmount
        : inferredAmount || 50_000;
    const requestedAmount = funding ? Math.max(5_000, Math.min(SETUP_IFUND_CAP, Math.round(rawAmount))) : 0;
    const setupPhase =
      typeof input.setupPhase === 'number' && Number.isFinite(input.setupPhase) && input.setupPhase >= 1
        ? Math.min(10, Math.round(input.setupPhase))
        : profile?.priorDostAssistance
          ? 2
          : 1;
    const refundMonths = funding ? (input.refundMonths === 60 ? 60 : 36) : 0;

    const eligibility = evaluateSetupEligibility(profile);
    const programTrack =
      !funding ? SERVICE_TRACKS[serviceTrack].destination : eligibility.status === 'alternative-program'
        ? eligibility.recommendedPrograms[0] || 'DOST Consultancy & RSTL'
        : 'SETUP 4.0 iFund';

    const now = new Date().toISOString();
    const approvalTier = approvalTierForAmount(requestedAmount);
    const classification = assessment.classification ?? classifyMsmeConcern({ profile, assessment });
    const baseChecklist = createChecklistForTrack(serviceTrack, profile).map((doc) => {
      const uploaded = profile?.profileDocuments?.[doc.key];
      if (!uploaded) return doc;
      return {
        ...doc,
        status: 'submitted' as const,
        fileName: uploaded.fileName,
        fileUrl: uploaded.fileUrl,
        fileMime: uploaded.fileMime,
        fileSize: uploaded.fileSize,
        reference: `Uploaded on Business Profile (${uploaded.fileName})`,
        updatedAt: uploaded.uploadedAt
      };
    });

    const created: SetupApplication = {
      id: `app-${randomUUID()}`,
      ownerUid: assessment.ownerUid,
      businessName: profile?.businessName || assessment.businessName,
      industry: profile?.industry || assessment.industry || 'Other',
      assessmentId: assessment.id!,
      serviceTrack,
      requestedAmount,
      approvalTier,
      officeLevel: officeLevelForStage('intake', approvalTier),
      setupPhase,
      stage: 'intake',
      programTrack,
      classification,
      canvassingShortlist: [],
      documents: baseChecklist,
      hardCopySubmitted: false,
      rtec: createEmptyRtecScorecard(),
      graceMonths: funding ? 12 : 0,
      refundMonths,
      stageHistory: [
        {
          stage: 'intake',
          actorUid: actor.uid,
          actorName: actor.fullName,
          note: input.note?.trim() || (funding ? `SETUP Phase ${setupPhase} application initiated from technology matching assessment.` : `${SERVICE_TRACKS[serviceTrack].label} request received.`),
          at: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };
    this.db.setupApplications.push(created);
    this.persist();
    return created;
  }

  updateApplicationDocument(
    actor: SafeUser,
    appId: string,
    docKey: string,
    status: ChecklistDocStatus,
    reference = '',
    hardCopyReceived?: boolean
  ): SetupApplication {
    this.db.setupApplications ??= [];
    const index = this.db.setupApplications.findIndex((a) => a.id === appId);
    if (index < 0) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
    const app = this.db.setupApplications[index];
    const isStaff = actor.role === 'admin' || actor.role === 'dost';

    if (!isStaff && app.ownerUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'You can only update your own application documents.');
    }
    if (!isStaff && (status === 'verified' || status === 'not-applicable')) {
      throw new StoreError(403, 'auth/forbidden', 'Only DOST personnel can mark documents as verified.');
    }

    const docIndex = app.documents.findIndex((d) => d.key === docKey);
    if (docIndex < 0) throw new StoreError(404, 'document/not-found', 'Checklist document not found.');

    const document = app.documents[docIndex];
    if (status === 'verified' && document.status === 'missing' && !document.hardCopyReceived && hardCopyReceived !== true) {
      throw new StoreError(409, 'document/evidence-required', 'Record physical receipt or submit evidence before verifying this document.');
    }

    const now = new Date().toISOString();
    const updatedDocs = app.documents.map((d, i) =>
      i === docIndex
        ? {
            ...d,
            status,
            reference: reference ? reference.trim().slice(0, 140) : d.reference ?? '',
            ...(isStaff && typeof hardCopyReceived === 'boolean'
              ? { hardCopyReceived, hardCopyReceivedAt: hardCopyReceived ? now : undefined }
              : {}),
            ...(status === 'verified'
              ? { verifiedAt: now, verifiedBy: actor.fullName }
              : { verifiedAt: undefined, verifiedBy: undefined }),
            updatedAt: now
          }
        : d
    );

    const updated: SetupApplication = {
      ...app,
      documents: updatedDocs,
      updatedAt: now
    };
    this.db.setupApplications[index] = updated;
    this.persist();
    return updated;
  }

  saveDocumentUpload(
    actor: SafeUser,
    appId: string,
    docKey: string,
    input: { fileName: string; mimeType: string; data: Buffer }
  ): SetupApplication {
    this.db.setupApplications ??= [];
    const index = this.db.setupApplications.findIndex((a) => a.id === appId);
    if (index < 0) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
    const app = this.db.setupApplications[index];
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    if (!isStaff && app.ownerUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'You can only upload proofs to your own application.');
    }
    const docIndex = app.documents.findIndex((d) => d.key === docKey);
    if (docIndex < 0) throw new StoreError(404, 'document/not-found', 'Checklist document not found.');

    const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'proof.pdf';
    const fileId = `${randomUUID()}-${safeName}`;
    if (this.uploadsDir) {
      writeFileSync(path.join(this.uploadsDir, fileId), input.data);
      writeFileSync(
        path.join(this.uploadsDir, `${fileId}.meta.json`),
        JSON.stringify({ mimeType: input.mimeType, fileName: safeName, ownerUid: app.ownerUid })
      );
    } else {
      this.memoryUploads.set(fileId, { data: input.data, mimeType: input.mimeType, fileName: safeName, ownerUid: app.ownerUid });
    }

    const now = new Date().toISOString();
    const updatedDocs = app.documents.map((d, i) =>
      i === docIndex
        ? {
            ...d,
            status: 'submitted' as const,
            fileName: safeName,
            fileUrl: `/api/uploads/${encodeURIComponent(fileId)}`,
            fileMime: input.mimeType,
            fileSize: input.data.length,
            uploadedAt: now,
            verifiedAt: undefined,
            verifiedBy: undefined,
            reference: `Uploaded ${safeName}`,
            updatedAt: now
          }
        : d
    );

    const updated: SetupApplication = { ...app, documents: updatedDocs, updatedAt: now };
    this.db.setupApplications[index] = updated;
    this.persist();
    return updated;
  }

  readApplicationScreeningProof(appId: string, key: string): ReturnType<LocalStore['readUpload']> {
    const record = this.getApplication(appId);
    const document = record?.documents.find((doc) => doc.key === key);
    const owner = record && this.listUsers().find((user) => user.uid === record.ownerUid);
    const url = document?.fileUrl;
    if (!owner || !url?.startsWith('/api/uploads/')) return null;
    return this.readUpload(owner, decodeURIComponent(url.slice('/api/uploads/'.length)));
  }

  readUpload(actor: SafeUser, fileId: string): { data: Buffer; mimeType: string; fileName: string } | null {
    const safeId = path.basename(fileId);
    if (safeId !== fileId || safeId.includes('..')) return null;

    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    const canRead = (ownerUid: string) => isStaff || actor.uid === ownerUid ||
      (actor.role === 'expert' && this.db.expertCases.some((entry) =>
        entry.expertUid === actor.uid && entry.ownerUid === ownerUid &&
        (!entry.applicationId || entry.sharedProofUrls?.includes('/api/uploads/' + encodeURIComponent(safeId)))
      ));
    if (this.uploadsDir) {
      const target = path.join(this.uploadsDir, safeId);
      const metaPath = path.join(this.uploadsDir, `${safeId}.meta.json`);
      if (!existsSync(target) || !existsSync(metaPath)) return null;
      const meta = JSON.parse(readFileSync(metaPath, 'utf8')) as {
        mimeType: string;
        fileName: string;
        ownerUid: string;
      };
      if (!canRead(meta.ownerUid)) {
        throw new StoreError(403, 'auth/forbidden', 'You do not have access to this uploaded document.');
      }
      return { data: readFileSync(target), mimeType: meta.mimeType, fileName: meta.fileName };
    }

    const mem = this.memoryUploads.get(safeId);
    if (!mem) return null;
    if (!canRead(mem.ownerUid)) throw new StoreError(403, 'auth/forbidden', 'You do not have access to this uploaded document.');
    return { data: mem.data, mimeType: mem.mimeType, fileName: mem.fileName };
  }

  saveApplicationProposal(actor: SafeUser, appId: string, proposal: SetupProposal): SetupApplication {
    this.db.setupApplications ??= [];
    const index = this.db.setupApplications.findIndex((a) => a.id === appId);
    if (index < 0) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
    const app = this.db.setupApplications[index];
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    if (!isStaff && app.ownerUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'You can only edit your own SETUP proposal.');
    }

    const now = new Date().toISOString();
    const updatedDocs = app.documents.map((d) =>
      d.key === 'project-proposal' && d.status === 'missing'
        ? { ...d, status: 'submitted' as const, reference: 'Drafted via AI Proposal Builder', updatedAt: now }
        : d
    );

    const updated: SetupApplication = {
      ...app,
      documents: updatedDocs,
      proposal: { ...proposal, updatedAt: now },
      updatedAt: now
    };
    this.db.setupApplications[index] = updated;
    this.persist();
    return updated;
  }

  queueApplicationScreening(appId: string): SetupApplication {
    const app = this.getApplication(appId);
    if (!app) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
    app.screening = { revision: (app.screening?.revision ?? 0) + 1, status: 'queued' };
    this.persist();
    return app;
  }

  finishApplicationScreening(appId: string, revision: number, brief?: AiScreeningBrief): void {
    const app = this.getApplication(appId);
    if (!app || app.screening?.revision !== revision) return;
    app.screening = { revision, status: brief ? 'complete' : 'failed' };
    if (brief) app.aiScreening = brief;
    this.persist();
  }

  advanceApplicationStage(
    actor: SafeUser,
    appId: string,
    patch: {
      stage: SetupStage;
      note: string;
      requestedAmount?: number;
      approvedAmount?: number;
      setupPhase?: number;
      refundMonths?: number;
      hardCopySubmitted?: boolean;
      moaNumber?: string;
      pdcCount?: number;
      returnDetails?: {
        correctionNeeded: string;
        nextActor: 'MSME' | 'DOST PSTO' | 'Technical Expert';
      };
      rtec?: Partial<RtecScorecard>;
    }
  ): SetupApplication {
    if (actor.role !== 'admin' && actor.role !== 'dost') {
      throw new StoreError(403, 'auth/forbidden', 'DOST staff access is required.');
    }
    this.db.setupApplications ??= [];
    const index = this.db.setupApplications.findIndex((a) => a.id === appId);
    if (index < 0) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');

    const existing = this.db.setupApplications[index];
    const now = new Date().toISOString();
    const funding = applicationTrack(existing) === 'setup-ifund';
    if (!funding && !SERVICE_STAGE_LABELS[patch.stage]) {
      throw new StoreError(400, 'application/invalid-service-stage', 'This stage applies only to SETUP funding cases.');
    }
    const requestedAmount =
      funding && typeof patch.requestedAmount === 'number' && Number.isFinite(patch.requestedAmount) && patch.requestedAmount > 0
        ? Math.max(5_000, Math.min(SETUP_IFUND_CAP, Math.round(patch.requestedAmount)))
        : existing.requestedAmount;
    const approvedAmount =
      funding && typeof patch.approvedAmount === 'number' && Number.isFinite(patch.approvedAmount) && patch.approvedAmount > 0
        ? Math.max(5_000, Math.min(SETUP_IFUND_CAP, Math.round(patch.approvedAmount)))
        : existing.approvedAmount;
    const approvalTier = approvalTierForAmount(approvedAmount ?? requestedAmount);
    const refundMonths = !funding ? 0 : patch.refundMonths === 60 ? 60 : patch.refundMonths === 36 ? 36 : existing.refundMonths;
    const setupPhase =
      typeof patch.setupPhase === 'number' && Number.isFinite(patch.setupPhase) && patch.setupPhase >= 1
        ? Math.min(10, Math.round(patch.setupPhase))
        : existing.setupPhase ?? 1;

    const rtec: RtecScorecard = funding && patch.rtec
      ? {
          technicalScore: Math.max(0, Math.min(100, Math.round(patch.rtec.technicalScore ?? existing.rtec.technicalScore))),
          financialScore: Math.max(0, Math.min(100, Math.round(patch.rtec.financialScore ?? existing.rtec.financialScore))),
          marketScore: Math.max(0, Math.min(100, Math.round(patch.rtec.marketScore ?? existing.rtec.marketScore))),
          technicalNotes: (patch.rtec.technicalNotes ?? existing.rtec.technicalNotes).trim().slice(0, 400),
          financialNotes: (patch.rtec.financialNotes ?? existing.rtec.financialNotes).trim().slice(0, 400),
          marketNotes: (patch.rtec.marketNotes ?? existing.rtec.marketNotes).trim().slice(0, 400),
          recommendation: patch.rtec.recommendation ?? existing.rtec.recommendation,
          evaluatedBy: actor.fullName,
          evaluatedAt: now
        }
      : existing.rtec;

    const hardCopySubmitted = funding && (patch.hardCopySubmitted ?? existing.hardCopySubmitted ?? false);
    const hardCopySubmittedAt = hardCopySubmitted
      ? existing.hardCopySubmittedAt ?? now
      : undefined;
    const endorsementStages: SetupStage[] = ['approval', 'moa-pdc', 'monitoring'];
    if (funding && patch.stage !== existing.stage && endorsementStages.includes(patch.stage) && !hardCopySubmitted) {
      throw new StoreError(409, 'application/hard-copy-required', 'Record physical receipt of the dossier at PSTO before advancing to this stage.');
    }

    let returnDetails = existing.returnDetails;
    if (patch.stage === 'returned') {
      const correction = (patch.returnDetails?.correctionNeeded || patch.note || '').trim().slice(0, 400);
      if (!correction) {
        throw new StoreError(400, 'application/return-reason-required', 'Specify what the MSME needs to correct before returning this case.');
      }
      const nextActor = patch.returnDetails?.nextActor ?? 'MSME';
      returnDetails = {
        correctionNeeded: correction,
        nextActor,
        returnedAt: now,
        returnedBy: actor.fullName
      };
    } else if (patch.stage !== existing.stage) {
      returnDetails = undefined;
    }

    const noteText =
      patch.note.trim().slice(0, 400) ||
      (patch.stage === 'returned' && returnDetails
        ? `Returned to ${returnDetails.nextActor}: ${returnDetails.correctionNeeded}`
        : `Updated stage to ${patch.stage}.`);

    const updated: SetupApplication = {
      ...existing,
      stage: patch.stage,
      requestedAmount,
      approvedAmount,
      approvalTier,
      officeLevel: funding ? officeLevelForStage(patch.stage, approvalTier) : existing.officeLevel,
      setupPhase,
      refundMonths,
      hardCopySubmitted,
      hardCopySubmittedAt,
      returnDetails,
      moaNumber: funding && patch.moaNumber !== undefined ? patch.moaNumber.trim().slice(0, 80) : existing.moaNumber,
      pdcCount:
        funding && typeof patch.pdcCount === 'number' && Number.isFinite(patch.pdcCount) && patch.pdcCount >= 0
          ? Math.round(patch.pdcCount)
          : existing.pdcCount,
      rtec,
      stageHistory: [
        ...existing.stageHistory,
        {
          stage: patch.stage,
          actorUid: actor.uid,
          actorName: actor.fullName,
          note: noteText,
          at: now
        }
      ],
      updatedAt: now
    };
    this.db.setupApplications[index] = updated;
    this.pushNotification({
      ownerUid: updated.ownerUid,
      kind: 'stage-update',
      title: `SETUP application updated: ${updated.stage}`,
      message: noteText,
      programTrack: updated.programTrack,
      actionRoute: '/msme/setup-application',
      actionLabel: 'Open SETUP tracker'
    });
    this.persist();
    return updated;
  }

  updateApplicationShortlist(
    actor: SafeUser,
    appId: string,
    suppliers: readonly ScopedSupplierMatch[]
  ): SetupApplication {
    this.db.setupApplications ??= [];
    const index = this.db.setupApplications.findIndex((a) => a.id === appId);
    if (index < 0) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');
    const existing = this.db.setupApplications[index];
    const isStaff = actor.role === 'admin' || actor.role === 'dost';
    if (!isStaff && existing.ownerUid !== actor.uid) {
      throw new StoreError(403, 'auth/forbidden', 'You can only update your own canvassing shortlist.');
    }

    // Keep canvassing shortlist strictly to distinct equipment leads (max 3; RSTL/service excluded)
    const seen = new Set<string>();
    const cleaned: ScopedSupplierMatch[] = [];
    for (const item of suppliers) {
      if (!item || item.kind !== 'equipment') continue;
      const key = item.supplier.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      cleaned.push(item);
      if (cleaned.length >= 3) break;
    }

    const updated: SetupApplication = {
      ...existing,
      canvassingShortlist: cleaned,
      updatedAt: new Date().toISOString()
    };
    this.db.setupApplications[index] = updated;
    this.persist();
    return updated;
  }

  overrideApplicationClassification(
    actor: SafeUser,
    appId: string,
    patch: {
      businessSector?: BusinessSectorLabel;
      primaryDomain?: TechnicalDomainLabel;
      secondaryDomains?: TechnicalDomainLabel[];
      observedGap?: string;
      interventionType?: InterventionType;
      referralTier?: ReferralTier;
      referralReason?: string;
      reason: string;
    }
  ): SetupApplication {
    if (actor.role !== 'admin' && actor.role !== 'dost') {
      throw new StoreError(403, 'auth/forbidden', 'DOST staff access is required.');
    }
    const reason = patch.reason.trim().slice(0, 400);
    if (!reason) {
      throw new StoreError(400, 'validation/reason-required', 'A staff reason is required to override classification.');
    }
    this.db.setupApplications ??= [];
    const index = this.db.setupApplications.findIndex((a) => a.id === appId);
    if (index < 0) throw new StoreError(404, 'application/not-found', 'SETUP application not found.');

    const existing = this.db.setupApplications[index];
    const profile = this.getBusinessProfile(existing.ownerUid);
    const assessment = this.getAssessmentById(existing.assessmentId);
    const base = existing.classification ?? classifyMsmeConcern({ profile, assessment });
    const now = new Date().toISOString();

    const nextClassification: TechnicalClassification = {
      ...base,
      status: 'staff-overridden',
      businessSector: patch.businessSector ?? base.businessSector,
      primaryDomain: patch.primaryDomain ?? base.primaryDomain,
      secondaryDomains: patch.secondaryDomains ?? base.secondaryDomains,
      observedGap: patch.observedGap?.trim() ? patch.observedGap.trim().slice(0, 260) : base.observedGap,
      interventionType: patch.interventionType ?? base.interventionType,
      referralTier: patch.referralTier ?? base.referralTier,
      referralReason: patch.referralReason?.trim() ? patch.referralReason.trim().slice(0, 260) : base.referralReason,
      explanation: `Staff-confirmed classification (${patch.businessSector ?? base.businessSector} · ${patch.primaryDomain ?? base.primaryDomain}): ${reason}`,
      staffOverride: {
        overriddenBy: actor.fullName,
        reason,
        at: now
      }
    };

    const updated: SetupApplication = {
      ...existing,
      classification: nextClassification,
      stageHistory: [
        ...existing.stageHistory,
        {
          stage: existing.stage,
          actorUid: actor.uid,
          actorName: actor.fullName,
          note: `Classification updated to ${nextClassification.businessSector} / ${nextClassification.primaryDomain} (${nextClassification.referralTier} referral): ${reason}`,
          at: now
        }
      ],
      updatedAt: now
    };
    this.db.setupApplications[index] = updated;
    this.persist();
    return updated;
  }

  private pushNotification(input: Omit<MsmeNotification, 'id' | 'read' | 'createdAt'>): MsmeNotification {
    this.db.notifications ??= [];
    const created: MsmeNotification = {
      ...input,
      id: `notif-${randomUUID()}`,
      read: false,
      createdAt: new Date().toISOString()
    };
    this.db.notifications.push(created);
    return created;
  }

  private triggerProgramMatchNotifications(uid: string, callId?: string): number {
    this.db.programCalls ??= [];
    this.db.notifications ??= [];
    const profile = this.getBusinessProfile(uid);
    const latestAssessment = this.listMyAssessments(uid)[0] ?? null;
    if (!profile && !latestAssessment) return 0;

    const classification = latestAssessment?.classification ?? classifyMsmeConcern({ profile, assessment: latestAssessment });
    const years = Number(profile?.yearsOperating ?? 0);
    let createdCount = 0;

    for (const call of this.db.programCalls) {
      if (callId && call.id !== callId) continue;
      const sectorMatch =
        !call.targetSectors.length || call.targetSectors.includes(classification.businessSector);
      const domainMatch =
        !call.targetDomains.length ||
        call.targetDomains.includes(classification.primaryDomain) ||
        classification.secondaryDomains.some((d) => call.targetDomains.includes(d));
      const yearsMatch = years >= (call.minYearsOperating ?? 0);

      if (!sectorMatch || !domainMatch || !yearsMatch) continue;

      const title = `Matched program: ${call.title}`;
      const alreadyNotified = this.db.notifications.some((n) => n.ownerUid === uid && n.title === title);
      if (alreadyNotified) continue;

      this.pushNotification({
        ownerUid: uid,
        kind: 'program-match',
        title,
        message: `${call.summary} Matched your ${classification.businessSector} / ${classification.primaryDomain} profile (deadline ${call.deadline}).`,
        programTrack: call.programTrack,
        actionRoute: '/msme/setup-application',
        actionLabel: 'View matching program'
      });
      createdCount += 1;
    }
    return createdCount;
  }

  listMyNotifications(uid: string): MsmeNotification[] {
    this.db.notifications ??= [];
    return newestFirst(
      this.db.notifications.filter((n) => n.ownerUid === uid),
      (item) => item.createdAt
    );
  }

  markNotificationRead(uid: string, notifId: string): MsmeNotification {
    this.db.notifications ??= [];
    const index = this.db.notifications.findIndex((n) => n.id === notifId && n.ownerUid === uid);
    if (index < 0) throw new StoreError(404, 'notification/not-found', 'Notification not found.');
    const updated: MsmeNotification = { ...this.db.notifications[index], read: true };
    this.db.notifications[index] = updated;
    this.persist();
    return updated;
  }

  listProgramCalls(): AssistanceProgramCall[] {
    this.db.programCalls ??= [];
    return newestFirst(this.db.programCalls, (c) => c.publishedAt);
  }

  previewProgramCallAudience(
    actor: SafeUser,
    input: {
      targetSectors: BusinessSectorLabel[];
      targetDomains: TechnicalDomainLabel[];
      minYearsOperating: number;
    }
  ): {
    matchedCount: number;
    appliedFilters: string[];
    matchedBusinesses: {
      ownerUid: string;
      businessName: string;
      sector: BusinessSectorLabel;
      domain: TechnicalDomainLabel;
      yearsOperating: number;
    }[];
  } {
    if (actor.role !== 'admin' && actor.role !== 'dost') {
      throw new StoreError(403, 'auth/forbidden', 'DOST staff access is required.');
    }
    const minYears = Math.max(0, Math.min(20, Math.round(input.minYearsOperating || 0)));
    const appliedFilters: string[] = [
      input.targetSectors.length ? `Sector: ${input.targetSectors.join(', ')}` : 'Sector: All priority sectors',
      input.targetDomains.length ? `Domain: ${input.targetDomains.join(', ')}` : 'Domain: All technical domains',
      `Min years operating: ${minYears}+`
    ];
    const matchedBusinesses: {
      ownerUid: string;
      businessName: string;
      sector: BusinessSectorLabel;
      domain: TechnicalDomainLabel;
      yearsOperating: number;
    }[] = [];

    const msmeUsers = this.db.users.filter((u) => u.role === 'msme' && u.status === 'active');
    for (const msme of msmeUsers) {
      const profile = this.getBusinessProfile(msme.uid);
      const latestAssessment = this.listMyAssessments(msme.uid)[0] ?? null;
      if (!profile && !latestAssessment) continue;
      const classification = latestAssessment?.classification ?? classifyMsmeConcern({ profile, assessment: latestAssessment });
      const years = Number(profile?.yearsOperating ?? 0);
      const sectorMatch =
        !input.targetSectors.length || input.targetSectors.includes(classification.businessSector);
      const domainMatch =
        !input.targetDomains.length ||
        input.targetDomains.includes(classification.primaryDomain) ||
        classification.secondaryDomains.some((d) => input.targetDomains.includes(d));
      const yearsMatch = years >= minYears;
      if (!sectorMatch || !domainMatch || !yearsMatch) continue;
      matchedBusinesses.push({
        ownerUid: msme.uid,
        businessName: profile?.businessName || latestAssessment?.businessName || msme.organization || msme.fullName,
        sector: classification.businessSector,
        domain: classification.primaryDomain,
        yearsOperating: years
      });
    }

    return {
      matchedCount: matchedBusinesses.length,
      appliedFilters,
      matchedBusinesses
    };
  }

  publishProgramCall(
    actor: SafeUser,
    input: {
      title: string;
      programTrack: string;
      targetSectors: BusinessSectorLabel[];
      targetDomains: TechnicalDomainLabel[];
      minYearsOperating: number;
      deadline: string;
      summary: string;
    }
  ): { call: AssistanceProgramCall; matchedCount: number } {
    if (actor.role !== 'admin' && actor.role !== 'dost') {
      throw new StoreError(403, 'auth/forbidden', 'DOST staff access is required.');
    }
    this.db.programCalls ??= [];
    const call: AssistanceProgramCall = {
      id: `call-${randomUUID()}`,
      title: input.title.trim().slice(0, 140),
      programTrack: input.programTrack.trim().slice(0, 100),
      targetSectors: input.targetSectors,
      targetDomains: input.targetDomains,
      minYearsOperating: Math.max(0, Math.min(20, Math.round(input.minYearsOperating || 0))),
      deadline: input.deadline.trim().slice(0, 40),
      summary: input.summary.trim().slice(0, 400),
      publishedBy: `${actor.fullName} (${actor.organization || 'DOST'})`,
      publishedAt: new Date().toISOString()
    };
    this.db.programCalls.push(call);

    // Event-driven fan-out: notify every registered MSME whose profile/assessment qualifies
    let matchedCount = 0;
    const msmeUsers = this.db.users.filter((u) => u.role === 'msme' && u.status === 'active');
    for (const msme of msmeUsers) {
      matchedCount += this.triggerProgramMatchNotifications(msme.uid, call.id);
    }
    this.persist();
    return { call, matchedCount };
  }

  getSupplierRatings(): Record<string, VerifiedSupplierRating> {
    this.db.supplierRatings ??= {};
    return { ...this.db.supplierRatings };
  }

  saveSupplierRating(
    actor: SafeUser,
    leadId: string,
    input: { rating: number; note: string }
  ): VerifiedSupplierRating {
    if (!['admin', 'dost', 'expert'].includes(actor.role)) {
      throw new StoreError(403, 'auth/forbidden', 'DOST staff or verified expert access is required to rate suppliers.');
    }
    const cleanRating = Math.max(1, Math.min(5, Math.round(input.rating)));
    const cleanNote = input.note.trim().slice(0, 320);
    if (!cleanNote) {
      throw new StoreError(400, 'validation/note-required', 'Enter a short technical verification note for this rating.');
    }
    this.db.supplierRatings ??= {};
    const saved: VerifiedSupplierRating = {
      leadId: leadId.trim().slice(0, 80),
      rating: cleanRating,
      verifiedBy: actor.fullName,
      roleLabel: actor.organization || (actor.role === 'expert' ? 'Verified Technical Expert' : 'DOST Personnel'),
      note: cleanNote,
      verifiedAt: new Date().toISOString()
    };
    this.db.supplierRatings[saved.leadId] = saved;
    this.persist();
    return saved;
  }

  buildGrantDecisionAnalytics(): GrantDecisionAnalytics {
    const apps = this.listAllApplications().filter((app) => applicationTrack(app) === 'setup-ifund');
    const cases = apps.map((application) =>
      evaluateCaseReadiness({
        application,
        profile: this.getBusinessProfile(application.ownerUid),
        assessment: this.getAssessmentById(application.assessmentId)
      })
    );

    const sectorCounts: Record<string, number> = {};
    const domainCounts: Record<string, number> = {};
    const referralTierCounts: Record<string, number> = {};
    const stageCounts: Record<string, number> = {};

    // Aggregate common technology gaps & sectors across all cases AND assessments not yet converted to applications
    const coveredAssessmentIds = new Set(apps.map((a) => a.assessmentId));
    for (const item of cases) {
      const s = item.classification.businessSector;
      const d = item.classification.primaryDomain;
      const r = item.classification.referralTier;
      const st = item.stage;
      sectorCounts[s] = (sectorCounts[s] || 0) + 1;
      domainCounts[d] = (domainCounts[d] || 0) + 1;
      referralTierCounts[r] = (referralTierCounts[r] || 0) + 1;
      stageCounts[st] = (stageCounts[st] || 0) + 1;
    }
    for (const a of this.db.assessments) {
      if (a.id && coveredAssessmentIds.has(a.id)) continue;
      const cls = a.classification ?? classifyMsmeConcern({ profile: this.getBusinessProfile(a.ownerUid), assessment: a });
      sectorCounts[cls.businessSector] = (sectorCounts[cls.businessSector] || 0) + 1;
      domainCounts[cls.primaryDomain] = (domainCounts[cls.primaryDomain] || 0) + 1;
      referralTierCounts[cls.referralTier] = (referralTierCounts[cls.referralTier] || 0) + 1;
    }

    let eligibleBeneficiariesCount = 0;
    let conditionalBeneficiariesCount = 0;
    for (const bp of this.db.businessProfiles) {
      const elig = evaluateSetupEligibility(bp);
      if (elig.status === 'eligible') eligibleBeneficiariesCount += 1;
      else if (elig.status === 'conditional') conditionalBeneficiariesCount += 1;
    }

    const totalClassified = Math.max(1, Object.values(domainCounts).reduce((sum, n) => sum + n, 0));
    const commonGaps = Object.entries(domainCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([domain, count]) => ({ domain, count, percent: Math.round((count / totalClassified) * 100) }));

    const totalSectors = Math.max(1, Object.values(sectorCounts).reduce((sum, n) => sum + n, 0));
    const topSectors = Object.entries(sectorCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([sector, count]) => ({ sector, count, percent: Math.round((count / totalSectors) * 100) }));

    return {
      generatedAt: new Date().toISOString(),
      totalApplications: cases.length,
      eligibleBeneficiariesCount,
      conditionalBeneficiariesCount,
      cases,
      commonGaps,
      topSectors,
      sectorCounts,
      domainCounts,
      referralTierCounts,
      stageCounts
    };
  }
}
