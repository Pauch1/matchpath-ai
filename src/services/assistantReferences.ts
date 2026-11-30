import type { AssistantAnswer, KnowledgeDoc } from '../types/workspace';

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

export function answerFromReferences(passages: Passage[]): AssistantAnswer {
  if (!passages.length) return {
    mode: 'references',
    grounded: false,
    sources: [],
    answer: 'I could not find this in the approved DOST references. Please consult your DOST Provincial Office or a technical expert from the Directory.'
  };

  return {
    mode: 'references',
    grounded: true,
    answer: 'Here is what the approved references say about your question:\n\n' +
      passages.map((p, i) => '[' + (i + 1) + '] ' + p.text).join('\n\n'),
    sources: passages.map((p) => ({
      title: p.title,
      source: p.source,
      excerpt: p.text.length > 280 ? p.text.slice(0, 280) + '…' : p.text
    }))
  };
}
