// @vitest-environment node
import { Buffer } from 'node:buffer';
import { describe, expect, it, vi } from 'vitest';
import { createAssistantHandler } from '../../server/assistant';

const token = 'fixture.' + Buffer.from(JSON.stringify({ sub: 'test-member' })).toString('base64url') + '.signature';
const reference = {
  document: { fields: {
    title: { stringValue: 'Food processing guide' },
    source: { stringValue: 'Synthetic reference used in tests' },
    content: { stringValue: 'For food processing, check cabinet dryer capacity before purchase.' }
  } }
};
const config = { projectId: 'test-matchpath', apiKey: 'provider-fixture' };

function request(question = 'What cabinet dryer capacity do I need?', auth = token) {
  return new Request('http://localhost/api/assistant', {
    method: 'POST',
    headers: auth ? { Authorization: 'Bearer ' + auth } : {},
    body: JSON.stringify({ question, passages: [{ text: 'Unapproved client content' }] })
  });
}

function providerAnswer(content: string) {
  return Response.json({ choices: [{ finish_reason: 'stop', message: { content } }] });
}

describe('secured DeepSeek assistant', () => {
  it('requires authentication before loading references or calling the model', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const handler = createAssistantHandler({ ...config, fetcher });
    expect((await handler(request(undefined, ''))).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect((await handler(request())).status).toBe(403);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('sends only approved references and the question to DeepSeek', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json([reference]))
      .mockResolvedValueOnce(providerAnswer('Check the rated dryer capacity before you purchase. [1]'));
    const handler = createAssistantHandler({ ...config, fetcher });
    const answer = await (await handler(request())).json();

    expect(answer.mode).toBe('deepseek');
    expect(answer.sources[0].title).toBe('Food processing guide');
    const [, firestore] = fetcher.mock.calls[0];
    expect(firestore?.headers).toMatchObject({ Authorization: 'Bearer ' + token });
    const [providerUrl, provider] = fetcher.mock.calls[1];
    expect(providerUrl).toBe('https://api.deepseek.com/chat/completions');
    expect(provider?.headers).toMatchObject({ Authorization: 'Bearer provider-fixture' });
    const data = JSON.parse(String(provider?.body));
    expect(data.model).toBe('deepseek-flash');
    expect(data.messages[1].content).toContain('Food processing guide');
    expect(data.messages[1].content).not.toContain('Unapproved client content');
  });

  it('uses the reference-only fallback for missing knowledge, provider failures, or invalid citations', async () => {
    const scenarios: { documents: unknown[]; provider?: Response; expectedGrounded: boolean }[] = [
      { documents: [], expectedGrounded: false },
      { documents: [reference], provider: new Response(null, { status: 502 }), expectedGrounded: true },
      { documents: [reference], provider: providerAnswer('An unsupported recommendation. [8]'), expectedGrounded: true }
    ];
    for (const scenario of scenarios) {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(scenario.documents));
      if (scenario.provider) fetcher.mockResolvedValueOnce(scenario.provider);
      const handler = createAssistantHandler({ ...config, fetcher });
      const answer = await (await handler(request())).json();
      expect(answer).toMatchObject({ mode: 'references', grounded: scenario.expectedGrounded });
      expect(fetcher).toHaveBeenCalledTimes(scenario.provider ? 2 : 1);
    }
  });

  it('bounds model calls for an authenticated user and keeps reference results available', async () => {
    let modelCalls = 0;
    const fetcher = vi.fn<typeof fetch>(async (url) => {
      if (String(url).startsWith('https://firestore.googleapis.com/')) return Response.json([reference]);
      modelCalls += 1;
      return providerAnswer('Check dryer capacity. [1]');
    });
    const handler = createAssistantHandler({ ...config, fetcher });
    for (let i = 0; i < 8; i += 1) await handler(request());
    const answer = await (await handler(request())).json();
    expect(modelCalls).toBe(8);
    expect(answer).toMatchObject({ mode: 'references', grounded: true });
  });
});
