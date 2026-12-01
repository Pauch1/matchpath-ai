import { apiRequest, auth } from '@/services/apiClient';
import type {
  AssessmentAnswers,
  AssessmentRecord,
  BusinessProfile,
  ExpertCase,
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
  industries: Record<string, number>;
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

export async function getReportSummary(_isStaff: boolean): Promise<ReportSummary> {
  requireSignedIn();
  const data = await apiRequest<{ summary: ReportSummary }>('/api/reports/summary');
  return data.summary;
}
