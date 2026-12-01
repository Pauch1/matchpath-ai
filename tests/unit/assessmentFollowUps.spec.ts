// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

import { createAssessmentFollowUpsHandler } from '../../server/assistant';
import { LocalStore } from '../../server/localStore';

const assessment = {
  industry: 'Food Processing',
  product: 'Dried mango',
  process: 'Slice mangoes and dry in covered trays',
  challenge: 'Production slows during rainy periods',
  coveredQuestions: ['What power supply is available at your work site?']
};
const validQuestion = {
  topic: 'capacity',
  question: 'How many kilograms of mango do you need to dry per batch?',
  reason: 'The batch size helps compare equipment capacity.'
};

function request(data: unknown = assessment, token = '') {
  return new Request('http://localhost/api/assessment-follow-ups', {
    method: 'POST',
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    body: JSON.stringify(data)
  });
}

function provider(content: string, finishReason = 'stop') {
  return Response.json({ choices: [{ finish_reason: finishReason, message: { content } }] });
}

describe('adaptive assessment question endpoint', () => {
  it('requires local authentication and an active MSME role before calling DeepSeek', async () => {
    const store = new LocalStore({ inMemory: true });
    const msmeToken = store.signToken('user-msme');
    const dostToken = store.signToken('user-dost');
    const fetcher = vi.fn<typeof fetch>();
    const handle = createAssessmentFollowUpsHandler({ store, apiKey: 'provider-fixture', fetcher });

    expect((await handle(request(assessment, ''))).status).toBe(401);
    expect((await handle(request(assessment, dostToken))).status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();

    const noKeyHandle = createAssessmentFollowUpsHandler({ store, fetcher });
    const offline = await noKeyHandle(request(assessment, msmeToken));
    expect(offline.status).toBe(200);
    await expect(offline.json()).resolves.toEqual({ questions: [] });
  });

  it('drops unrelated AI topics for patent-only requests', async () => {
    const store = new LocalStore({ inMemory: true });
    const patentQuestion = {
      topic: 'ip',
      question: 'Which kind of IP protection are you looking for?',
      reason: 'Helps identify the appropriate IP referral.'
    };
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(provider(JSON.stringify({ questions: [validQuestion, patentQuestion] })));
    const handle = createAssessmentFollowUpsHandler({ store, apiKey: 'provider-fixture', fetcher });

    const response = await handle(request({ ...assessment, assistanceTypes: ['patent-ip'] }, store.signToken('user-msme')));
    expect(response.status).toBe(200);
    const { questions } = await response.json();
    expect(questions.map((item: { question: string }) => item.question)).toEqual([patentQuestion.question]);
  });

  it('sends business-only context and exposes only stable, validated questions', async () => {
    const store = new LocalStore({ inMemory: true });
    const msmeToken = store.signToken('user-msme');
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async () =>
      provider(
        JSON.stringify({
          questions: [
            validQuestion,
            {
              topic: 'utilities',
              question: 'Which power supply is available at the work site?',
              reason: 'Power affects equipment choice.'
            },
            {
              topic: 'site',
              question: 'What is the exact address of your workspace?',
              reason: 'It identifies the site.'
            }
          ]
        })
      )
    );
    const handle = createAssessmentFollowUpsHandler({ store, apiKey: 'provider-fixture', fetcher });
    const first = await (
      await handle(request({ ...assessment, owner: { password: 'not-forwarded' } }, msmeToken))
    ).json();
    const second = await (await handle(request(assessment, msmeToken))).json();

    expect(first).toEqual(second);
    expect(first.questions).toEqual([
      {
        id: expect.stringMatching(/^ai-[a-f0-9]{12}$/),
        question: validQuestion.question,
        reason: validQuestion.reason
      }
    ]);
    const [, upstream] = fetcher.mock.calls[0];
    const body = JSON.parse(String(upstream?.body));
    expect(body.messages[1].content).toBe(JSON.stringify(assessment));
    expect(String(upstream?.body)).not.toContain('not-forwarded');
    expect(body.response_format).toEqual({ type: 'json_object' });
  });

  it('does not forward submitted fields that include sensitive information', async () => {
    const store = new LocalStore({ inMemory: true });
    const msmeToken = store.signToken('user-msme');
    const fetcher = vi.fn<typeof fetch>();
    const handle = createAssessmentFollowUpsHandler({ store, apiKey: 'provider-fixture', fetcher });
    const res = await handle(request({ ...assessment, product: 'Owner contact mango@example.test' }, msmeToken));
    expect(res.status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('falls back to no extra questions when the model fails or returns invalid output', async () => {
    const store = new LocalStore({ inMemory: true });
    const msmeToken = store.signToken('user-msme');
    const badReplies = [
      new Response(null, { status: 502 }),
      provider('Not JSON'),
      provider(JSON.stringify({ questions: [validQuestion] }), 'length'),
      provider(JSON.stringify({ questions: [{ ...validQuestion, topic: 'approval' }] })),
      provider(JSON.stringify({ questions: [validQuestion], approval: true }))
    ];
    for (const reply of badReplies) {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(reply);
      const handle = createAssessmentFollowUpsHandler({ store, apiKey: 'provider-fixture', fetcher });
      const res = await handle(request(assessment, msmeToken));
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({ questions: [] });
    }
  });

  it('limits additional model calls for an authenticated user', async () => {
    const store = new LocalStore({ inMemory: true });
    const msmeToken = store.signToken('user-msme');
    let providerCalls = 0;
    const fetcher = vi.fn<typeof fetch>(async () => {
      providerCalls += 1;
      return provider(JSON.stringify({ questions: [validQuestion] }));
    });
    const handle = createAssessmentFollowUpsHandler({ store, apiKey: 'provider-fixture', fetcher });

    for (let i = 0; i < 4; i += 1) await handle(request(assessment, msmeToken));
    const res = await handle(request(assessment, msmeToken));
    await expect(res.json()).resolves.toEqual({ questions: [] });
    expect(providerCalls).toBe(4);
  });
});
