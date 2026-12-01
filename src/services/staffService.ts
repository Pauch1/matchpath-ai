import { apiRequest, auth } from '@/services/apiClient';
import { sortNewestFirst } from '@/services/workspaceService';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';
import type {
  AiScreeningBrief,
  AssessmentRecord,
  AssistanceProgramCall,
  BusinessProfile,
  BusinessSectorLabel,
  ChecklistDocStatus,
  DecisionChatMessage,
  DecisionChatResponse,
  ExpertCase,
  GrantDecisionAnalytics,
  InterventionType,
  ProgramCallAudiencePreview,
  ReferralTier,
  ReviewStatus,
  RtecScorecard,
  SetupApplication,
  SetupStage,
  TechnicalDomainLabel,
  TechnologyRecommendation,
  VerifiedSupplierRating
} from '@/types/workspace';

const requireSignedIn = () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Your session has expired. Please sign in again.');
  return uid;
};

export async function listBusinesses(): Promise<(BusinessProfile & { id: string })[]> {
  requireSignedIn();
  const data = await apiRequest<{ businesses: (BusinessProfile & { id: string })[] }>('/api/staff/businesses');
  return sortNewestFirst(data.businesses ?? [], (item) => item.updatedAt);
}

export async function listAssessments(): Promise<AssessmentRecord[]> {
  requireSignedIn();
  const data = await apiRequest<{ assessments: AssessmentRecord[] }>('/api/staff/assessments');
  return sortNewestFirst(data.assessments ?? [], (item) => item.submittedAt);
}

export async function listRecommendations(): Promise<TechnologyRecommendation[]> {
  requireSignedIn();
  const data = await apiRequest<{ recommendations: TechnologyRecommendation[] }>('/api/staff/recommendations');
  return sortNewestFirst(data.recommendations ?? [], (item) => item.createdAt);
}

/** Human-in-the-loop review required by the proposal. */
export async function reviewRecommendation(id: string, status: ReviewStatus, note: string): Promise<void> {
  requireSignedIn();
  await apiRequest(`/api/staff/recommendations/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    body: { reviewStatus: status, reviewNote: note.trim() }
  });
}

export async function listCases(): Promise<ExpertCase[]> {
  requireSignedIn();
  const data = await apiRequest<{ cases: ExpertCase[] }>('/api/staff/cases');
  return sortNewestFirst(data.cases ?? [], (item) => item.updatedAt);
}

export async function listUsersByRole(role?: UserRole): Promise<UserProfile[]> {
  requireSignedIn();
  const query = role ? `?role=${encodeURIComponent(role)}` : '';
  const data = await apiRequest<{ users: UserProfile[] }>(`/api/staff/users${query}`);
  return data.users ?? [];
}

export async function createCase(input: {
  businessName: string;
  ownerUid: string;
  expertUid: string;
  assessmentId?: string;
  title: string;
  description: string;
  category: string;
}): Promise<void> {
  requireSignedIn();
  await apiRequest('/api/staff/cases', {
    method: 'POST',
    body: input
  });
}

export async function updateUserAccess(target: string, role: UserRole, status: AccountStatus): Promise<void> {
  const uid = requireSignedIn();
  if (target === uid) throw new Error('You cannot change your own role or status.');
  await apiRequest(`/api/staff/users/${encodeURIComponent(target)}`, {
    method: 'PATCH',
    body: { role, status }
  });
}

export async function resetUserPassword(target: string, newPassword: string): Promise<void> {
  const uid = requireSignedIn();
  if (target === uid) throw new Error('You cannot reset your own password here.');
  await apiRequest(`/api/staff/users/${encodeURIComponent(target)}/reset-password`, {
    method: 'POST',
    body: { newPassword }
  });
}

export async function listApplicationReferrals(appId: string): Promise<{ referrals: ExpertCase[]; recipients: UserProfile[] }> {
  return apiRequest<{ referrals: ExpertCase[]; recipients: UserProfile[] }>(
    '/api/staff/applications/' + encodeURIComponent(appId) + '/referrals'
  );
}

export async function sendApplicationReferral(appId: string, input: { recipientUid: string; pathway: string; sharedKeys: string[] }): Promise<ExpertCase> {
  const data = await apiRequest<{ referral: ExpertCase }>(
    '/api/staff/applications/' + encodeURIComponent(appId) + '/referrals',
    { method: 'POST', body: input }
  );
  return data.referral;
}

export async function listStaffApplications(): Promise<SetupApplication[]> {
  requireSignedIn();
  const data = await apiRequest<{ applications: SetupApplication[] }>('/api/staff/applications');
  return sortNewestFirst(data.applications ?? [], (item) => item.updatedAt);
}

export async function verifyApplicationDocument(
  appId: string,
  docKey: string,
  status: ChecklistDocStatus,
  reference = '',
  hardCopyReceived?: boolean
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/applications/${encodeURIComponent(appId)}/documents/${encodeURIComponent(docKey)}`,
    {
      method: 'PATCH',
      body: { status, reference, ...(typeof hardCopyReceived === 'boolean' ? { hardCopyReceived } : {}) }
    }
  );
  return data.application;
}

export async function runApplicationAiScreening(
  appId: string
): Promise<{ application: SetupApplication; brief: AiScreeningBrief }> {
  requireSignedIn();
  return apiRequest<{ application: SetupApplication; brief: AiScreeningBrief }>(
    `/api/staff/applications/${encodeURIComponent(appId)}/ai-brief`,
    { method: 'POST', body: {} }
  );
}

export async function advanceApplicationStage(
  appId: string,
  patch: {
    stage: SetupStage;
    note: string;
    requestedAmount?: number;
    approvedAmount?: number;
    setupPhase?: number;
    refundMonths?: 36 | 60;
    hardCopySubmitted?: boolean;
    moaNumber?: string;
    pdcCount?: number;
    returnDetails?: {
      correctionNeeded: string;
      nextActor: 'MSME' | 'DOST PSTO' | 'Technical Expert';
    };
    rtec?: Partial<RtecScorecard>;
  }
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/staff/applications/${encodeURIComponent(appId)}/stage`,
    {
      method: 'PATCH',
      body: patch
    }
  );
  return data.application;
}

export async function overrideApplicationClassification(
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
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/staff/applications/${encodeURIComponent(appId)}/classification`,
    {
      method: 'PATCH',
      body: patch
    }
  );
  return data.application;
}

export async function getGrantDecisionAnalytics(): Promise<GrantDecisionAnalytics> {
  requireSignedIn();
  const data = await apiRequest<{ analytics: GrantDecisionAnalytics }>('/api/staff/decision-analytics');
  return data.analytics;
}

export async function sendDostDecisionChat(payload: {
  applicationId?: string;
  messages: DecisionChatMessage[];
}): Promise<DecisionChatResponse> {
  requireSignedIn();
  return apiRequest<DecisionChatResponse>('/api/staff/decision-chat', {
    method: 'POST',
    body: payload
  });
}

export async function listProgramCalls(): Promise<AssistanceProgramCall[]> {
  requireSignedIn();
  const data = await apiRequest<{ programCalls: AssistanceProgramCall[] }>('/api/staff/program-calls');
  return data.programCalls ?? [];
}

export async function previewProgramCallAudience(input: {
  targetSectors: BusinessSectorLabel[];
  targetDomains: TechnicalDomainLabel[];
  minYearsOperating: number;
}): Promise<ProgramCallAudiencePreview> {
  requireSignedIn();
  const data = await apiRequest<{ preview: ProgramCallAudiencePreview }>('/api/staff/program-calls/preview', {
    method: 'POST',
    body: input
  });
  return data.preview;
}

export async function publishProgramCall(input: {
  title: string;
  programTrack: string;
  targetSectors: BusinessSectorLabel[];
  targetDomains: TechnicalDomainLabel[];
  minYearsOperating: number;
  deadline: string;
  summary: string;
}): Promise<{ call: AssistanceProgramCall; matchedCount: number }> {
  requireSignedIn();
  return apiRequest<{ call: AssistanceProgramCall; matchedCount: number }>('/api/staff/program-calls', {
    method: 'POST',
    body: input
  });
}

export async function getVerifiedSupplierRatings(): Promise<Record<string, VerifiedSupplierRating>> {
  requireSignedIn();
  const data = await apiRequest<{ ratings: Record<string, VerifiedSupplierRating> }>('/api/staff/supplier-ratings');
  return data.ratings ?? {};
}

export async function saveVerifiedSupplierRating(
  leadId: string,
  input: { rating: number; note: string }
): Promise<VerifiedSupplierRating> {
  requireSignedIn();
  const data = await apiRequest<{ rating: VerifiedSupplierRating }>(
    `/api/staff/supplier-ratings/${encodeURIComponent(leadId)}`,
    { method: 'PUT', body: input }
  );
  return data.rating;
}
