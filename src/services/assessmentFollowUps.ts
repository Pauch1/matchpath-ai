import type { AssessmentFollowUp } from './assessmentQuestionBank';

import { auth } from '@/services/apiClient';

export type AssessmentFollowUpContext = {
  industry: string;
  product: string;
  process: string;
  challenge: string;
  coveredQuestions: string[];
  assistanceTypes?: string[];
  language?: 'en' | 'tl';
};

export async function suggestAssessmentFollowUps(
  context: AssessmentFollowUpContext,
  signal: AbortSignal
): Promise<AssessmentFollowUp[]> {
  const endpoint = import.meta.env.VITE_AI_API_URL || '/api/assistant';
  const account = auth.currentUser;
  if (!endpoint || !account) return [];

  try {
    const assistantUrl = new URL(endpoint, window.location.origin);
    if (assistantUrl.origin !== window.location.origin) return [];
    const url = new URL('assessment-follow-ups', assistantUrl);
    const token = await account.getIdToken();
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(context),
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)])
    });
    if (!res.ok) return [];
    const result = await res.json();
    if (!Array.isArray(result.questions)) return [];
    return result.questions.filter((item: AssessmentFollowUp) =>
      item && typeof item.id === 'string' && /^ai-[a-z0-9-]+$/.test(item.id) &&
      typeof item.question === 'string' && item.question.trim().length > 0 && item.question.length <= 160 &&
      typeof item.reason === 'string' && item.reason.length <= 180
    ).slice(0, 3);
  } catch {
    return [];
  }
}
