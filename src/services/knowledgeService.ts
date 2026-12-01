import { answerFromReferences, chunk, rank } from './assistantReferences';

import { apiRequest, auth } from '@/services/apiClient';
import type { AssistantAnswer, DirectoryEntry, DirectoryType, KnowledgeDoc } from '@/types/workspace';

export { chunk, rank } from './assistantReferences';

/* ---------------- Directory of experts, institutions, programs ---------------- */

export async function listDirectory(): Promise<DirectoryEntry[]> {
  const data = await apiRequest<{ entries: DirectoryEntry[] }>('/api/directory');
  return [...(data.entries ?? [])].sort((a, b) => a.name.localeCompare(b.name));
}

export async function addDirectoryEntry(input: {
  type: DirectoryType;
  name: string;
  organization: string;
  expertise: string[];
  location: string;
  contact: string;
  verified: boolean;
}): Promise<void> {
  await apiRequest('/api/directory', {
    method: 'POST',
    body: input
  });
}

/* ---------------- Knowledge-grounded assistant (retrieval first) ---------------- */

export async function listKnowledge(): Promise<KnowledgeDoc[]> {
  const data = await apiRequest<{ docs: KnowledgeDoc[] }>('/api/knowledge');
  return data.docs ?? [];
}

export async function addKnowledge(input: { title: string; source: string; content: string }): Promise<void> {
  await apiRequest('/api/knowledge', {
    method: 'POST',
    body: input
  });
}

export async function askAssistant(question: string): Promise<AssistantAnswer> {
  const endpoint = import.meta.env.VITE_AI_API_URL || '/api/assistant';
  if (auth.currentUser) {
    try {
      const url = new URL(endpoint, window.location.origin);
      if (url.origin !== window.location.origin) throw new Error('Use a same-origin assistant endpoint');
      const token = await auth.currentUser.getIdToken();
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ question }),
        redirect: 'error',
        signal: AbortSignal.timeout(22_000)
      });
      if (res.ok) {
        const data: AssistantAnswer = await res.json();
        if (
          typeof data.answer === 'string' &&
          typeof data.grounded === 'boolean' &&
          Array.isArray(data.sources) &&
          (data.mode === 'deepseek' || data.mode === 'references')
        ) {
          return data;
        }
      }
    } catch {
      // Local knowledge reference fallback remains available if the assistant endpoint fails.
    }
  }
  return answerFromReferences(rank(question, chunk(await listKnowledge())));
}
