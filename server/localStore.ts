import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { AccountStatus, UserProfile, UserRole } from '../src/types/auth';
import type {
  AssessmentAnswers,
  AssessmentRecord,
  BusinessProfile,
  DirectoryEntry,
  DirectoryType,
  ExpertCase,
  KnowledgeDoc,
  ReviewStatus,
  TechnologyRecommendation
} from '../src/types/workspace';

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
  private readonly secret: string;
  private db: LocalDatabase;

  constructor(options: { dataDir?: string; inMemory?: boolean; sessionSecret?: string } = {}) {
    if (options.inMemory) {
      this.dbFile = null;
      this.secret = options.sessionSecret || randomBytes(32).toString('hex');
      this.db = createSeedDatabase();
      return;
    }

    const dir = options.dataDir || path.resolve(process.cwd(), '.local-data');
    mkdirSync(dir, { recursive: true });
    this.dbFile = path.join(dir, 'matchpath-db.json');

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
      ownerUid: uid,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };
    if (index >= 0) this.db.businessProfiles[index] = saved;
    else this.db.businessProfiles.push(saved);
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
    const record: AssessmentRecord = {
      id: `assessment-${randomUUID()}`,
      ownerUid: uid,
      businessName: input.businessName,
      industry: input.industry,
      answers: input.answers,
      overallScore: input.overallScore,
      submittedAt: new Date().toISOString()
    };
    this.db.assessments.push(record);
    this.persist();
    return record;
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
    industries: Record<string, number>;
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

    const averageScore = assessments.length
      ? Math.round(assessments.reduce((sum, a) => sum + Number(a.overallScore || 0), 0) / assessments.length)
      : 0;
    const industries: Record<string, number> = {};
    for (const b of businesses) {
      const key = b.industry || 'Unspecified';
      industries[key] = (industries[key] || 0) + 1;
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
      industries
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
}
