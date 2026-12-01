// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { sendCaseStatusEmail } from '../../server/caseEmail';
import type { SetupApplication } from '../../src/types/workspace';

describe('Brevo application alerts', () => {
  it('emails the applicant about newly requested information without sharing private notes', async () => {
    const fetcher = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('{}', { status: 201 }));
    const config = { apiKey: 'mock-key', sender: 'staff@example.com', publicUrl: 'https://matchpath.example.com', fetcher };
    const previous = { stage: 'documents', serviceTrack: 'training' } as SetupApplication;
    const current: SetupApplication = {
      ...previous,
      stage: 'returned',
      returnDetails: { correctionNeeded: 'Private correction details', nextActor: 'MSME', returnedBy: 'Officer', returnedAt: '2026-12-02' }
    };

    expect(await sendCaseStatusEmail(config, 'owner@example.com', previous, current)).toBe(true);
    expect(await sendCaseStatusEmail(config, 'owner@example.com', current, current)).toBe(false);
    expect(await sendCaseStatusEmail(config, 'demo@matchpath.test', previous, current)).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, request] = fetcher.mock.calls[0];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    const payload = JSON.parse(String(request?.body));
    expect(payload.to).toEqual([{ email: 'owner@example.com' }]);
    expect(payload.textContent).toContain('Needs information');
    expect(payload.textContent).toContain('https://matchpath.example.com/msme/setup-application');
    expect(payload.textContent).not.toContain('Private correction details');
  });
});
