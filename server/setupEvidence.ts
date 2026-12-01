import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import type { SetupApplication, SetupEvidenceFinding } from '../src/types/workspace';

import type { LocalStore } from './localStore.ts';

const require = createRequire(import.meta.url);
const markers: Record<string, RegExp> = {
  'letter-of-intent': /letter of (intent|interest|request)|request.{0,40}(assistance|setup)/i,
  'tna-form-01': /technology needs assessment|tna.{0,14}0?1/i,
  'tna-form-04': /scope of assessment|tna.{0,14}0?4/i,
  'project-proposal': /project proposal|executive summary|proponent|setup form 001|project profile/i,
  'business-registration': /certificate of.{0,30}registration|business name registration/i,
  'bir-registration': /bureau of internal revenue|form.{0,8}2303/i,
  'lgu-permit': /business permit|mayor.{0,5}s permit/i,
  'historical-fs-3yr': /financial statements?|balance sheet|statement of financial position/i,
  'projected-fs-5yr': /projected|forecast|projection/i,
  'supplier-quotes-3': /quotation|unit price|price quote/i,
  'waste-disposal-plan': /waste (disposal|management)|effluent/i,
  'board-res-or-fda': /board resolution|license to operate|food and drug administration/i,
  'ip-disclosure': /invention disclosure|ip disclosure|ipdf/i,
  'lab-request': /laboratory|one.?lab|test request/i,
  'training-request': /training request|training registration/i,
  'consultancy-request': /letter of request|consult(ancy|ation)/i,
  'onestore-onboarding': /one.?store|merchant onboarding/i
};

async function readEvidencePages(data: Buffer, mimeType: string): Promise<string[]> {
  if (mimeType === 'application/pdf') {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const task = getDocument({ data: Uint8Array.from(data), stopAtErrors: true });
    try {
      const pdf = await task.promise;
      const pages: string[] = [];
      for (let sheet = 1; sheet <= Math.min(pdf.numPages, 5); sheet++) {
        const page = await pdf.getPage(sheet);
        const content = await page.getTextContent();
        pages.push(content.items.map((item) => 'str' in item ? item.str : '').join(' ').slice(0, 10000));
      }
      return pages;
    } finally {
      await task.destroy();
    }
  }
  const { createWorker } = await import('tesseract.js');
  const langPath = join(dirname(require.resolve('@tesseract.js-data/eng')), '4.0.0_best_int');
  const worker = await createWorker('eng', 1, { langPath, cacheMethod: 'none', errorHandler: () => {} });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      worker.recognize(data),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('OCR timed out')), 15000); })
    ]);
    return [result.data.text.slice(0, 10000)];
  } finally {
    clearTimeout(timer);
    await worker.terminate();
  }
}

export async function inspectSetupProofs(store: LocalStore, app: SetupApplication): Promise<SetupEvidenceFinding[]> {
  const findings: SetupEvidenceFinding[] = [];
  const priorFindings = new Map(app.aiScreening?.evidenceFindings?.map((finding) => [finding.documentKey, finding]));
  for (const doc of app.documents) {
    if (!doc.fileUrl || doc.status === 'not-applicable') continue;
    const prior = priorFindings.get(doc.key);
    if (prior?.proofUrl === doc.fileUrl && prior.result !== 'unreadable') {
      findings.push(prior);
      continue;
    }
    let pages: string[] = [];
    try {
      const proof = store.readApplicationScreeningProof(app.id, doc.key);
      if (proof) pages = await readEvidencePages(proof.data, proof.mimeType);
    } catch {
      // A damaged or unsupported document remains available for officer inspection.
    }
    const pattern = markers[doc.key];
    const match = pattern ? pages.findIndex((text) => pattern.test(text)) : -1;
    findings.push({
      documentKey: doc.key,
      proofUrl: doc.fileUrl,
      result: match >= 0 ? 'matches-type' : pages.some((text) => text.trim().length >= 12) ? 'needs-review' : 'unreadable',
      matchedPage: match >= 0 ? match + 1 : undefined
    });
  }
  return findings;
}
