import { applicationStageLabel } from '../src/services/dostWorkflow.ts';
import type { SetupApplication } from '../src/types/workspace';

export interface CaseEmailConfig {
  apiKey?: string;
  sender?: string;
  publicUrl?: string;
  fetcher?: typeof globalThis.fetch;
}

export async function sendCaseStatusEmail(
  config: CaseEmailConfig,
  recipient: string,
  previous: SetupApplication,
  current: SetupApplication
): Promise<boolean> {
  if (!config.apiKey || !config.sender || !recipient || /@(?:[^@]+\.)?(?:test|example|invalid|localhost)$/i.test(recipient)) {
    return false;
  }

  const correction = current.stage === 'returned' && current.returnDetails?.nextActor === 'MSME';
  const sameCorrection = previous.stage === 'returned' &&
    previous.returnDetails?.nextActor === current.returnDetails?.nextActor &&
    previous.returnDetails?.correctionNeeded === current.returnDetails?.correctionNeeded;
  const decisionStages = ['approval', 'moa-pdc', 'monitoring', 'disapproved'];
  const decision = current.stage !== previous.stage && decisionStages.includes(current.stage);
  if (!(correction && !sameCorrection) && !decision) return false;

  const subject = correction ? 'MatchPath AI · Information requested' : 'MatchPath AI · Application status updated';
  const stage = applicationStageLabel(current);
  let tracker = '';
  try {
    if (config.publicUrl) {
      const url = new URL('/msme/setup-application', config.publicUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') tracker = url.href;
    }
  } catch {
    // An invalid public URL does not prevent a status alert.
  }

  const textContent = [
    correction ? 'A DOST officer requested additional information for your application.' : 'A DOST officer updated your application status.',
    'Status: ' + stage,
    'Sign in to MatchPath AI and open the application tracker for details.',
    tracker
  ].filter(Boolean).join('\n\n');
  const response = await (config.fetcher ?? globalThis.fetch)('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': config.apiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: config.sender, name: 'MatchPath AI' },
      to: [{ email: recipient }],
      subject,
      textContent
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error('Brevo case email failed with HTTP ' + response.status);
  return true;
}
