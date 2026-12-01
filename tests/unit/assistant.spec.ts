// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { createAssistantHandler } from '../../server/assistant';
import { LocalStore } from '../../server/localStore';

const reference = {
  title: 'Food processing guide',
  source: 'Synthetic reference used in tests',
  content: 'For food processing, check cabinet dryer capacity before purchase.'
};

function setupStore() {
  const store = new LocalStore({ inMemory: true });
  store.addKnowledge(reference);
  const token = store.signToken('user-msme');
  return { store, token };
}

function request(question = 'What cabinet dryer capacity do I need?', token = '') {
  return new Request('http://localhost/api/assistant', {
    method: 'POST',
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    body: JSON.stringify({ question, passages: [{ text: 'Unapproved client content' }] })
  });
}

function providerAnswer(content: string) {
  return Response.json({ choices: [{ finish_reason: 'stop', message: { content } }] });
}

describe('local DeepSeek assistant', () => {
  it('requires authentication and active status before loading references or calling the model', async () => {
    const { store, token } = setupStore();
    const fetcher = vi.fn<typeof fetch>();
    const handler = createAssistantHandler({ store, apiKey: 'provider-fixture', fetcher });

    expect((await handler(request())).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();

    const suspendedHandler = createAssistantHandler({
      apiKey: 'provider-fixture',
      fetcher,
      verifyUser: () => ({
        uid: 'disabled-user',
        fullName: 'Disabled Member',
        organization: 'Demo',
        email: 'disabled@example.test',
        role: 'msme',
        status: 'disabled',
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z'
      }),
      loadKnowledge: () => [reference]
    });
    expect((await suspendedHandler(request(undefined, token))).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('sends only approved references and the question to DeepSeek', async () => {
    const { store, token } = setupStore();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(providerAnswer('Check the rated dryer capacity before you purchase. [1]'));
    const handler = createAssistantHandler({ store, apiKey: 'provider-fixture', fetcher });
    const answer = await (await handler(request(undefined, token))).json();

    expect(answer.mode).toBe('deepseek');
    expect(answer.sources[0].title).toBe('Food processing guide');
    const [providerUrl, provider] = fetcher.mock.calls[0];
    expect(providerUrl).toBe('https://api.deepseek.com/chat/completions');
    expect(provider?.headers).toMatchObject({ Authorization: 'Bearer provider-fixture' });
    const data = JSON.parse(String(provider?.body));
    expect(data.model).toBe('deepseek-flash');
    expect(data.messages[1].content).toContain('Food processing guide');
    expect(data.messages[1].content).not.toContain('Unapproved client content');
  });

  it('uses the reference-only fallback without an API key, on missing knowledge, provider failure, or invalid citations', async () => {
    const { token } = setupStore();
    const noKeyHandler = createAssistantHandler({
      verifyUser: (auth) => (auth === 'Bearer ' + token ? {
        uid: 'u1',
        fullName: 'User',
        organization: 'Org',
        email: 'u1@example.test',
        role: 'msme',
        status: 'active',
        createdAt: '',
        updatedAt: ''
      } : null),
      loadKnowledge: () => [reference]
    });
    const offlineAnswer = await (await noKeyHandler(request(undefined, token))).json();
    expect(offlineAnswer).toMatchObject({ mode: 'references', grounded: true });

    const scenarios: { documents: typeof reference[]; provider?: Response; expectedGrounded: boolean }[] = [
      { documents: [], expectedGrounded: false },
      { documents: [reference], provider: new Response(null, { status: 502 }), expectedGrounded: true },
      {
        documents: [reference],
        provider: providerAnswer('An unsupported recommendation. [8]'),
        expectedGrounded: true
      }
    ];
    for (const scenario of scenarios) {
      const fetcher = vi.fn<typeof fetch>();
      if (scenario.provider) fetcher.mockResolvedValueOnce(scenario.provider);
      const handler = createAssistantHandler({
        apiKey: 'provider-fixture',
        fetcher,
        verifyUser: () => ({
          uid: 'u1',
          fullName: 'User',
          organization: 'Org',
          email: 'u1@example.test',
          role: 'msme',
          status: 'active',
          createdAt: '',
          updatedAt: ''
        }),
        loadKnowledge: () => scenario.documents
      });
      const answer = await (await handler(request(undefined, token))).json();
      expect(answer).toMatchObject({ mode: 'references', grounded: scenario.expectedGrounded });
      expect(fetcher).toHaveBeenCalledTimes(scenario.provider ? 1 : 0);
    }
  });

  it('bounds model calls for an authenticated user and keeps reference results available', async () => {
    const { store, token } = setupStore();
    let modelCalls = 0;
    const fetcher = vi.fn<typeof fetch>(async () => {
      modelCalls += 1;
      return providerAnswer('Check dryer capacity. [1]');
    });
    const handler = createAssistantHandler({ store, apiKey: 'provider-fixture', fetcher });
    for (let i = 0; i < 8; i += 1) await handler(request(undefined, token));
    const answer = await (await handler(request(undefined, token))).json();
    expect(modelCalls).toBe(8);
    expect(answer).toMatchObject({ mode: 'references', grounded: true });
  });
});
