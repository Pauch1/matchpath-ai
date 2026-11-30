// @vitest-environment node
import { Buffer } from 'node:buffer';
import { describe, expect, it, vi } from 'vitest';
import { createAssessmentFollowUpsHandler } from '../../server/assistant';

const token = 'fixture.' + Buffer.from(JSON.stringify({ sub: 'fixture-owner' })).toString('base64url') + '.signature';
const configuration = { projectId: 'test-matchpath', apiKey: 'provider-fixture' };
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

function request(data: unknown = assessment, signedIn = true) {
  return new Request('http://localhost/api/assessment-follow-ups', {
    method: 'POST',
    headers: signedIn ? { Authorization: 'Bearer ' + token } : {},
    body: JSON.stringify(data)
  });
}

function account(role = 'msme', status = 'active') {
  return Response.json({ fields: { role: { stringValue: role }, status: { stringValue: status } } });
}

function provider(content: string, finishReason = 'stop') {
  return Response.json({ choices: [{ finish_reason: finishReason, message: { content } }] });
}

describe('adaptive assessment question endpoint', () => {
  it('requires Firebase authentication and an active MSME role before calling DeepSeek', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const handle = createAssessmentFollowUpsHandler({ ...configuration, fetcher });

    expect((await handle(request(assessment, false))).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
    for (const denied of [new Response(null, { status: 401 }), account('msme', 'disabled'), account('dost')]) {
      fetcher.mockResolvedValueOnce(denied);
      expect((await handle(request())).status).toBe(403);
    }
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(String(fetcher.mock.calls[0][0])).toContain('/documents/users/fixture-owner');
    expect(fetcher.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer ' + token });
  });

  it('sends business-only context and exposes only stable, validated questions', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      if (String(url).startsWith('https://firestore.googleapis.com/')) return account();
      return provider(JSON.stringify({ questions: [
        validQuestion,
        { topic: 'utilities', question: 'Which power supply is available at the work site?', reason: 'Power affects equipment choice.' },
        { topic: 'site', question: 'What is the exact address of your workspace?', reason: 'It identifies the site.' }
      ] }));
    });
    const handle = createAssessmentFollowUpsHandler({ ...configuration, fetcher });
    const first = await (await handle(request({ ...assessment, owner: { password: 'not-forwarded' } }))).json();
    const second = await (await handle(request())).json();

    expect(first).toEqual(second);
    expect(first.questions).toEqual([{
      id: expect.stringMatching(/^ai-[a-f0-9]{12}$/),
      question: validQuestion.question,
      reason: validQuestion.reason
    }]);
    const [, upstream] = fetcher.mock.calls[1];
    const body = JSON.parse(String(upstream?.body));
    expect(body.messages[1].content).toBe(JSON.stringify(assessment));
    expect(String(upstream?.body)).not.toContain('not-forwarded');
    expect(body.response_format).toEqual({ type: 'json_object' });
  });

  it('does not forward submitted fields that include sensitive information', async () => {
    const fetcher = vi.fn<typeof fetch>();
    const handle = createAssessmentFollowUpsHandler({ ...configuration, fetcher });
    const res = await handle(request({ ...assessment, product: 'Owner contact mango@example.test' }));
    expect(res.status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('falls back to no extra questions when the model fails or returns invalid output', async () => {
    const badReplies = [
      new Response(null, { status: 502 }),
      provider('Not JSON'),
      provider(JSON.stringify({ questions: [validQuestion] }), 'length'),
      provider(JSON.stringify({ questions: [{ ...validQuestion, topic: 'approval' }] })),
      provider(JSON.stringify({ questions: [validQuestion], approval: true }))
    ];
    for (const reply of badReplies) {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(account()).mockResolvedValueOnce(reply);
      const handle = createAssessmentFollowUpsHandler({ ...configuration, fetcher });
      const res = await handle(request());
      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({ questions: [] });
    }
  });

  it('limits additional model calls for an authenticated user', async () => {
    let providerCalls = 0;
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      if (String(url).startsWith('https://firestore.googleapis.com/')) return account();
      providerCalls += 1;
      return provider(JSON.stringify({ questions: [validQuestion] }));
    });
    const handle = createAssessmentFollowUpsHandler({ ...configuration, fetcher });

    for (let i = 0; i < 4; i += 1) await handle(request());
    const res = await handle(request());
    await expect(res.json()).resolves.toEqual({ questions: [] });
    expect(providerCalls).toBe(4);
  });
});
