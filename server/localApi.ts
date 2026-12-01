import { Buffer } from 'node:buffer';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { matchTechnologies, overallReadiness } from '../src/services/matchingEngine.ts';
import type { AccountStatus, UserRole } from '../src/types/auth';
import type { AssessmentAnswers, BusinessProfile, DirectoryType, ExpertCase, ReviewStatus } from '../src/types/workspace';

import { createAssessmentFollowUpsHandler, createAssistantHandler } from './assistant.ts';
import { LocalStore, StoreError, type SafeUser } from './localStore.ts';

const API_BODY_LIMIT = 65_536;
const AI_BODY_LIMIT = 4096;
const VALID_ROLES = new Set<UserRole>(['admin', 'dost', 'msme', 'expert']);
const VALID_STATUSES = new Set<AccountStatus>(['active', 'pending', 'disabled']);
const VALID_CASE_STATUSES = new Set<ExpertCase['status']>(['pending', 'in-progress', 'resolved']);
const VALID_REVIEW_STATUSES = new Set<ReviewStatus>(['pending', 'approved', 'rejected']);
const VALID_DIRECTORY_TYPES = new Set<DirectoryType>(['expert', 'institution', 'program']);

type Fetch = typeof globalThis.fetch;

export type LocalApiConfig = {
  store?: LocalStore;
  dataDir?: string;
  apiKey?: string;
  model?: string;
  fetcher?: Fetch;
};

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (Buffer.byteLength(raw) > API_BODY_LIMIT) {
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

      // Authenticated workspace routes
      const user = requireActiveUser(store, request);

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
            technologyUsed: asStringArray(body.technologyUsed)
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
        const answers = body.answers as AssessmentAnswers | undefined;
        const industry = asString(body.industry) || store.getBusinessProfile(user.uid)?.industry || '';
        if (!assessmentId || !answers || typeof answers !== 'object') {
          throw new StoreError(400, 'validation/invalid-input', 'Assessment ID and answers are required.');
        }
        const matches = matchTechnologies(answers, industry);
        const recommendations = store.replaceRecommendations(user.uid, assessmentId, matches);
        return Response.json({ recommendations }, { status: 201 });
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

      if (pathname === '/api/staff/users') {
        if (method !== 'GET') return Response.json({ error: 'Method not allowed' }, { status: 405 });
        requireStaff(user);
        const roleParam = url.searchParams.get('role');
        if (roleParam && !VALID_ROLES.has(roleParam as UserRole)) {
          throw new StoreError(400, 'validation/invalid-role', 'Invalid role filter.');
        }
        return Response.json({ users: store.listUsers((roleParam as UserRole) || undefined) });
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
    const maxBytes = isAiPath ? AI_BODY_LIMIT : API_BODY_LIMIT;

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

    response.writeHead(result.status, {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    });
    response.end(await result.text());
  };
}
