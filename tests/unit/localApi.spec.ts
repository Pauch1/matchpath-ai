// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { createLocalApiHandler } from '../../server/localApi';
import { LocalStore } from '../../server/localStore';

function jsonReq(path: string, method = 'GET', body?: unknown, token?: string): Request {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(`http://localhost${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}

async function login(handler: ReturnType<typeof createLocalApiHandler>, email: string) {
  const res = await handler(
    jsonReq('/api/auth/login', 'POST', { email, password: 'DemoUser#2026' })
  );
  expect(res.status).toBe(200);
  return (await res.json()) as { token: string; profile: { uid: string; role: string } };
}

describe('local REST API and RBAC boundaries', () => {
  it('authenticates seeded demo accounts, rejects bad passwords, and registers new MSMEs', async () => {
    const store = new LocalStore({ inMemory: true });
    const handler = createLocalApiHandler({ store });

    const bad = await handler(
      jsonReq('/api/auth/login', 'POST', { email: 'admin.demo@matchpath.test', password: 'WrongPassword' })
    );
    expect(bad.status).toBe(401);

    const admin = await login(handler, 'admin.demo@matchpath.test');
    expect(admin.profile.role).toBe('admin');

    const reg = await handler(
      jsonReq('/api/auth/register', 'POST', {
        fullName: 'New Entrepreneur',
        organization: 'Romblon Coco Craft',
        email: 'coco.craft@example.test',
        password: 'Password#2026'
      })
    );
    expect(reg.status).toBe(201);
    const created = (await reg.json()) as { token: string; profile: { role: string } };
    expect(created.profile.role).toBe('msme');

    const me = await handler(jsonReq('/api/auth/me', 'GET', undefined, created.token));
    expect(me.status).toBe(200);
  });

  it('enforces RBAC across MSME, Expert, DOST, and Admin routes', async () => {
    const store = new LocalStore({ inMemory: true });
    const handler = createLocalApiHandler({ store });

    expect((await handler(jsonReq('/api/business-profile'))).status).toBe(401);

    const msme = await login(handler, 'island.harvest@matchpath.test');
    const dost = await login(handler, 'dost.demo@matchpath.test');
    const expert = await login(handler, 'expert.demo@matchpath.test');
    const admin = await login(handler, 'admin.demo@matchpath.test');

    // MSME sees seeded workspace + directory + knowledge + own summary
    const dirRes = await handler(jsonReq('/api/directory', 'GET', undefined, msme.token));
    expect(dirRes.status).toBe(200);
    expect(((await dirRes.json()) as { entries: unknown[] }).entries).toHaveLength(4);

    const summaryRes = await handler(jsonReq('/api/reports/summary', 'GET', undefined, msme.token));
    expect(summaryRes.status).toBe(200);
    const summary = ((await summaryRes.json()) as { summary: { caseCount: number; businessCount: number } }).summary;
    expect(summary.businessCount).toBe(1);
    expect(summary.caseCount).toBe(1);

    // MSME is blocked from staff, admin, and directory-write endpoints
    expect((await handler(jsonReq('/api/staff/businesses', 'GET', undefined, msme.token))).status).toBe(403);
    expect((await handler(jsonReq('/api/staff/users', 'GET', undefined, msme.token))).status).toBe(403);
    expect(
      (
        await handler(
          jsonReq(
            '/api/directory',
            'POST',
            {
              type: 'expert',
              name: 'Unauthorized',
              organization: 'Org',
              expertise: [],
              location: 'Here',
              contact: 'x@example.test',
              verified: true
            },
            msme.token
          )
        )
      ).status
    ).toBe(403);

    // DOST cannot change user roles/status, Admin can (except self-edit)
    const dostPatch = await handler(
      jsonReq('/api/staff/users/user-msme', 'PATCH', { role: 'expert', status: 'active' }, dost.token)
    );
    expect(dostPatch.status).toBe(403);

    const selfPatch = await handler(
      jsonReq('/api/staff/users/user-admin', 'PATCH', { role: 'dost', status: 'active' }, admin.token)
    );
    expect(selfPatch.status).toBe(400);

    const validAdminPatch = await handler(
      jsonReq('/api/staff/users/user-msme', 'PATCH', { role: 'expert', status: 'active' }, admin.token)
    );
    expect(validAdminPatch.status).toBe(200);
    expect(((await validAdminPatch.json()) as { user: { role: string } }).user.role).toBe('expert');

    // Assigned expert sees and updates their seeded case; unassigned expert/MSME cannot
    const expertCasesRes = await handler(jsonReq('/api/cases/expert', 'GET', undefined, expert.token));
    expect(expertCasesRes.status).toBe(200);
    const expertCases = ((await expertCasesRes.json()) as { cases: { id: string; title: string }[] }).cases;
    expect(expertCases[0].title).toBe('Drying process consultation');

    const updateDenied = await handler(
      jsonReq(
        `/api/cases/${expertCases[0].id}`,
        'PATCH',
        { status: 'resolved', notes: 'Forged update' },
        msme.token
      )
    );
    expect(updateDenied.status).toBe(403);

    const updateOk = await handler(
      jsonReq(
        `/api/cases/${expertCases[0].id}`,
        'PATCH',
        { status: 'in-progress', notes: 'Checked 220V supply and ventilation.' },
        expert.token
      )
    );
    expect(updateOk.status).toBe(200);
  });

  it('runs server-side technology matching, DOST review, and case referral persistence', async () => {
    const store = new LocalStore({ inMemory: true });
    const handler = createLocalApiHandler({ store });

    const msme = await login(handler, 'msme.demo@matchpath.test');
    const dost = await login(handler, 'dost.demo@matchpath.test');

    const answers = {
      digitalMaturity: 2,
      inventoryManagement: 'paper',
      accountingMethod: 'paper',
      onlinePresence: 'social',
      productionChallenges: ['quality', 'slow'],
      connectivity: 'limited',
      budgetRange: 'medium',
      goals: ['Efficiency'],
      guided: {
        version: 1 as const,
        product: 'Dried mango slices',
        process: 'Wash, slice, sun-dry on trays, and pack.',
        bottleneck: 'Slow uneven drying during rainy weather',
        equipment: 'Open sun-drying racks',
        capacity: { amount: 25, unit: 'kg', period: 'Batch' },
        availablePower: 'Standard outlet available',
        workspace: 'Shared workspace',
        environmentalConditions: ['High humidity', 'Heavy rain or flooding'],
        budgetPhp: 45000,
        followUps: []
      }
    };

    const createAssRes = await handler(
      jsonReq('/api/assessments', 'POST', { answers, businessName: 'Romblon Dried Mango Co.', industry: 'Food Processing' }, msme.token)
    );
    expect(createAssRes.status).toBe(201);
    const createdAssessment = ((await createAssRes.json()) as { assessment: { id: string } }).assessment;

    const genRes = await handler(
      jsonReq(
        '/api/recommendations/generate',
        'POST',
        { assessmentId: createdAssessment.id, answers, industry: 'Food Processing' },
        msme.token
      )
    );
    expect(genRes.status).toBe(201);
    const recs = ((await genRes.json()) as { recommendations: { id: string; reviewStatus: string }[] }).recommendations;
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((r) => r.reviewStatus === 'pending')).toBe(true);

    const reviewRes = await handler(
      jsonReq(
        `/api/staff/recommendations/${recs[0].id}/review`,
        'PATCH',
        { reviewStatus: 'approved', reviewNote: 'Endorsed for PSTO-Romblon site visit.' },
        dost.token
      )
    );
    expect(reviewRes.status).toBe(200);
    const reviewed = ((await reviewRes.json()) as { recommendation: { reviewStatus: string; reviewNote: string } }).recommendation;
    expect(reviewed.reviewStatus).toBe('approved');
    expect(reviewed.reviewNote).toBe('Endorsed for PSTO-Romblon site visit.');
  });
});
