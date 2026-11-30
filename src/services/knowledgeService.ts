import {
  addDoc, collection, getDocs, limit, query, serverTimestamp
} from 'firebase/firestore';
import { auth, db } from '@/firebase';
import { answerFromReferences, chunk, rank } from './assistantReferences';

import type {
  AssistantAnswer, DirectoryEntry, DirectoryType, KnowledgeDoc
} from '@/types/workspace';

export { chunk, rank } from './assistantReferences';

/* ---------------- Directory of experts, institutions, programs ---------------- */

export async function listDirectory(): Promise<DirectoryEntry[]> {
  const snap = await getDocs(query(collection(db, 'directory'), limit(500)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as DirectoryEntry)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function addDirectoryEntry(input: {
  type: DirectoryType; name: string; organization: string;
  expertise: string[]; location: string; contact: string; verified: boolean;
}) {
  await addDoc(collection(db, 'directory'), { ...input, createdAt: serverTimestamp() });
}

/* ---------------- Knowledge-grounded assistant (retrieval first) ---------------- */

export async function listKnowledge(): Promise<KnowledgeDoc[]> {
  const snap = await getDocs(query(collection(db, 'knowledgeBase'), limit(300)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as KnowledgeDoc);
}

export async function addKnowledge(input: { title: string; source: string; content: string }) {
  await addDoc(collection(db, 'knowledgeBase'), { ...input, createdAt: serverTimestamp() });
}

export async function askAssistant(question: string): Promise<AssistantAnswer> {
  const endpoint = import.meta.env.VITE_AI_API_URL || (import.meta.env.DEV ? '/api/assistant' : '');
  if (endpoint && auth.currentUser) {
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
        if (typeof data.answer === 'string' && typeof data.grounded === 'boolean' && Array.isArray(data.sources) &&
          (data.mode === 'deepseek' || data.mode === 'references')) return data;
      }
    } catch {
      // The authenticated Firestore search remains available if the model endpoint fails.
    }
  }
  return answerFromReferences(rank(question, chunk(await listKnowledge())));
}
