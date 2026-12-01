import { apiRequest, auth } from '@/services/apiClient';
import type {
  AssessmentAnswers,
  AssessmentRecord,
  AssistanceProgramCall,
  BusinessProfile,
  ChecklistDocStatus,
  ExpertCase,
  ExpertCaseContext,
  MarketScopeFilters,
  MarketScopeResult,
  MsmeNotification,
  ProposalQuestion,
  ScopedSupplierMatch,
  ServiceTrack,
  SetupApplication,
  SetupProposal,
  TechnologyRecommendation
} from '@/types/workspace';

export type ReportSummary = {
  businessCount: number;
  assessmentCount: number;
  recommendationCount: number;
  caseCount: number;
  averageScore: number;
  pendingReviews: number;
  approvedReviews: number;
  openCases: number;
  applicationCount?: number;
  rtecQueueCount?: number;
  moaApprovedCount?: number;
  industries: Record<string, number>;
  setupPipeline?: {
    totalRequestedPhp: number;
    totalApprovedPhp: number;
    hardCopyReceivedCount: number;
    returnedCount: number;
    verifiedDocsCount: number;
    totalRequiredDocsCount: number;
    byStage: Record<string, number>;
    byProvince: Record<string, number>;
  };
};

const requireSignedIn = () => {
  if (!auth.currentUser?.uid) throw new Error('Your session has expired. Please sign in again.');
};

export const toMillis = (value: unknown): number => {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') {
    return Number(value.toMillis()) || 0;
  }
  return 0;
};

export function sortNewestFirst<T>(items: readonly T[], timestamp: (item: T) => unknown): T[] {
  return [...items].sort((a, b) => toMillis(timestamp(b)) - toMillis(timestamp(a)));
}

export const asError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export async function getBusinessProfile(_uid?: string): Promise<BusinessProfile | null> {
  requireSignedIn();
  const data = await apiRequest<{ profile: BusinessProfile | null }>('/api/business-profile');
  return data.profile ?? null;
}

export async function saveBusinessProfile(
  input: Omit<BusinessProfile, 'ownerUid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  requireSignedIn();
  await apiRequest('/api/business-profile', {
    method: 'PUT',
    body: input
  });
}

export async function uploadProfileDocumentProof(
  docKey: string,
  file: { fileName: string; mimeType: string; dataBase64: string }
): Promise<BusinessProfile> {
  requireSignedIn();
  const data = await apiRequest<{ profile: BusinessProfile }>(
    `/api/business-profile/documents/${encodeURIComponent(docKey)}/upload`,
    { method: 'POST', body: file }
  );
  return data.profile;
}

export async function submitAssessment(
  answers: AssessmentAnswers,
  businessName: string,
  industry = ''
): Promise<string> {
  requireSignedIn();
  const data = await apiRequest<{ assessment: AssessmentRecord }>('/api/assessments', {
    method: 'POST',
    body: { answers, businessName, industry }
  });
  if (!data.assessment?.id) throw new Error('Unable to save assessment.');
  return data.assessment.id;
}

export async function getMyAssessments(): Promise<AssessmentRecord[]> {
  requireSignedIn();
  const data = await apiRequest<{ assessments: AssessmentRecord[] }>('/api/assessments');
  return sortNewestFirst(data.assessments ?? [], (item) => item.submittedAt);
}

/**
 * Generates ranked matches for one assessment. Previous matches for the SAME
 * assessment are replaced, so pressing the button twice never duplicates cards.
 * Every new recommendation starts as `pending` DOST review.
 */
export async function generateTechnologyMatches(
  assessmentId: string,
  answers: AssessmentAnswers,
  industry = ''
): Promise<TechnologyRecommendation[]> {
  requireSignedIn();
  const data = await apiRequest<{ recommendations: TechnologyRecommendation[] }>(
    '/api/recommendations/generate',
    {
      method: 'POST',
      body: { assessmentId, answers, industry }
    }
  );
  return data.recommendations ?? [];
}

export async function getMyRecommendations(): Promise<TechnologyRecommendation[]> {
  requireSignedIn();
  const data = await apiRequest<{ recommendations: TechnologyRecommendation[] }>('/api/recommendations');
  return sortNewestFirst(data.recommendations ?? [], (item) => item.createdAt);
}

export async function getExpertCases(): Promise<ExpertCase[]> {
  requireSignedIn();
  const data = await apiRequest<{ cases: ExpertCase[] }>('/api/cases/expert');
  return sortNewestFirst(data.cases ?? [], (item) => item.updatedAt);
}

export async function getMyCases(): Promise<ExpertCase[]> {
  requireSignedIn();
  const data = await apiRequest<{ cases: ExpertCase[] }>('/api/cases/mine');
  return sortNewestFirst(data.cases ?? [], (item) => item.updatedAt);
}

export async function updateExpertCase(
  caseId: string,
  status: ExpertCase['status'],
  notes: string
): Promise<void> {
  requireSignedIn();
  await apiRequest(`/api/cases/${encodeURIComponent(caseId)}`, {
    method: 'PATCH',
    body: { status, notes }
  });
}

export async function getExpertCaseContext(caseId: string): Promise<ExpertCaseContext> {
  requireSignedIn();
  const data = await apiRequest<{ context: ExpertCaseContext }>(`/api/cases/${encodeURIComponent(caseId)}/context`);
  return data.context;
}

export async function getReportSummary(_isStaff: boolean): Promise<ReportSummary> {
  requireSignedIn();
  const data = await apiRequest<{ summary: ReportSummary }>('/api/reports/summary');
  return data.summary;
}

export async function getMyApplications(): Promise<SetupApplication[]> {
  requireSignedIn();
  const data = await apiRequest<{ applications: SetupApplication[] }>('/api/applications/mine');
  return sortNewestFirst(data.applications ?? [], (item) => item.updatedAt);
}

export async function createSetupApplication(input: {
  assessmentId: string;
  serviceTrack?: ServiceTrack;
  requestedAmount?: number;
  setupPhase?: number;
  refundMonths?: 36 | 60;
  note?: string;
}): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>('/api/applications', {
    method: 'POST',
    body: input
  });
  return data.application;
}

export async function updateApplicationDocument(
  appId: string,
  docKey: string,
  status: ChecklistDocStatus,
  reference = ''
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/applications/${encodeURIComponent(appId)}/documents/${encodeURIComponent(docKey)}`,
    {
      method: 'PATCH',
      body: { status, reference }
    }
  );
  return data.application;
}

export async function uploadApplicationDocumentProof(
  appId: string,
  docKey: string,
  file: { fileName: string; mimeType: string; dataBase64: string }
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/applications/${encodeURIComponent(appId)}/documents/${encodeURIComponent(docKey)}/upload`,
    {
      method: 'POST',
      body: file
    }
  );
  return data.application;
}

export async function fetchProposalQuestions(
  appId: string
): Promise<{ mode: 'deepseek' | 'rules-fallback'; questions: ProposalQuestion[] }> {
  requireSignedIn();
  return apiRequest<{ mode: 'deepseek' | 'rules-fallback'; questions: ProposalQuestion[] }>(
    `/api/applications/${encodeURIComponent(appId)}/proposal/questions`,
    { method: 'POST', body: {} }
  );
}

export async function draftApplicationProposal(
  appId: string,
  questions: ProposalQuestion[]
): Promise<{ application: SetupApplication; proposal: SetupProposal }> {
  requireSignedIn();
  return apiRequest<{ application: SetupApplication; proposal: SetupProposal }>(
    `/api/applications/${encodeURIComponent(appId)}/proposal/draft`,
    { method: 'POST', body: { questions } }
  );
}

export async function saveApplicationProposal(
  appId: string,
  proposal: SetupProposal
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/applications/${encodeURIComponent(appId)}/proposal`,
    { method: 'PUT', body: { proposal } }
  );
  return data.application;
}

export async function attachProposalPdfToChecklist(
  appId: string
): Promise<{ application: SetupApplication; fileName: string }> {
  requireSignedIn();
  return apiRequest<{ application: SetupApplication; fileName: string }>(
    `/api/applications/${encodeURIComponent(appId)}/proposal/attach-pdf`,
    { method: 'POST', body: {} }
  );
}

export async function fetchMarketScope(params?: {
  assessmentId?: string;
  filters?: MarketScopeFilters;
}): Promise<MarketScopeResult> {
  requireSignedIn();
  return apiRequest<MarketScopeResult>('/api/market-scope', {
    method: 'POST',
    body: params ?? {}
  });
}

export async function saveApplicationShortlist(
  appId: string,
  suppliers: ScopedSupplierMatch[]
): Promise<SetupApplication> {
  requireSignedIn();
  const data = await apiRequest<{ application: SetupApplication }>(
    `/api/applications/${encodeURIComponent(appId)}/shortlist`,
    { method: 'PUT', body: { suppliers } }
  );
  return data.application;
}

export async function getMyNotifications(): Promise<{
  notifications: MsmeNotification[];
  programCalls: AssistanceProgramCall[];
}> {
  requireSignedIn();
  return apiRequest<{ notifications: MsmeNotification[]; programCalls: AssistanceProgramCall[] }>('/api/notifications');
}

export async function markNotificationRead(notifId: string): Promise<MsmeNotification> {
  requireSignedIn();
  const data = await apiRequest<{ notification: MsmeNotification }>(
    `/api/notifications/${encodeURIComponent(notifId)}/read`,
    { method: 'PATCH', body: {} }
  );
  return data.notification;
}
