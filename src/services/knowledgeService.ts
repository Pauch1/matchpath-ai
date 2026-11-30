import {
  addDoc, collection, getDocs, limit, query, serverTimestamp
} from 'firebase/firestore';
import { db } from '@/firebase';
import type {
  AssistantAnswer, DirectoryEntry, DirectoryType, KnowledgeDoc
} from '@/types/workspace';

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

const STOP = new Set(['the','a','an','and','or','of','to','in','on','for','is','are','what','how','do','does','can','i','my','we','our','with','be','it','this','that','at','by','from','as']);
const tokens = (t: string) =>
  t.toLowerCase().split(/[^a-z0-9₱]+/).filter((w) => w.length > 1 && !STOP.has(w));

type Passage = { title: string; source: string; text: string };

export function chunk(docs: KnowledgeDoc[]): Passage[] {
  const out: Passage[] = [];
  for (const d of docs) {
    const parts = d.content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    (parts.length ? parts : [d.content]).forEach((text) =>
      out.push({ title: d.title, source: d.source, text })
    );
  }
  return out;
}

export function rank(question: string, passages: Passage[], topK = 3): Passage[] {
  const q = new Set(tokens(question));
  if (!q.size) return [];
  return passages
    .map((p) => {
      const words = tokens(p.title + ' ' + p.text);
      const hits = words.filter((w) => q.has(w)).length;
      const coverage = new Set(words.filter((w) => q.has(w))).size / q.size;
      return { p, score: coverage * 10 + hits / Math.sqrt(words.length || 1) };
    })
    .filter((x) => x.score > 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((x) => x.p);
}

/**
 * Answers ONLY from approved references. If VITE_AI_API_URL is set it should point
 * to a server-side endpoint (e.g. a Cloud Function) that calls the LLM with the
 * retrieved passages; never put an LLM API key in browser code.
 */
export async function askAssistant(question: string): Promise<AssistantAnswer> {
  const passages = rank(question, chunk(await listKnowledge()));
  const sources = passages.map((p) => ({
    title: p.title,
    source: p.source,
    excerpt: p.text.length > 280 ? p.text.slice(0, 280) + '…' : p.text
  }));

  if (!passages.length) {
    return {
      grounded: false,
      sources: [],
      answer:
        'I could not find this in the approved DOST references. Please consult your DOST Provincial Office or a technical expert from the Directory.'
    };
  }

  const endpoint = import.meta.env.VITE_AI_API_URL as string | undefined;
  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, passages })
      });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.answer === 'string' && data.answer.trim()) {
          return { grounded: true, sources, answer: data.answer };
        }
      }
    } catch {
      /* fall through to extractive answer */
    }
  }

  return {
    grounded: true,
    sources,
    answer: 'Here is what the approved references say about your question:\n\n' + passages.map((p) => '• ' + p.text).join('\n\n')
  };
}
