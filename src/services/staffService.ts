import { apiRequest, auth } from '@/services/apiClient';
import { sortNewestFirst } from '@/services/workspaceService';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';
import type {
  AssessmentRecord,
  BusinessProfile,
  ExpertCase,
  ReviewStatus,
  TechnologyRecommendation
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
