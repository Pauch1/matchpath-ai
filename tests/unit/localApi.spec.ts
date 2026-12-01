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
  it.each([
    [['patent-ip'], ['patent-ip-tapi'], ['patent-ip']],
    [['patent-ip', 'lab-testing', 'packaging'], ['patent-ip-tapi', 'rstl-lab-testing', 'packaging-labeling'], ['patent-ip', 'lab-testing', 'packaging']]
  ])('scopes recommendations and receiving pathways to %j', async (selected, expectedIds, tracks) => {
    const store = new LocalStore({ inMemory: true });
    const handler = createLocalApiHandler({ store, apiKey: 'fixture', fetcher: async () => Response.json({
      choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({
        referralPathway: 'Technology upgrading', referralReason: 'Out of scope.'
      }) } }]
    }) });
    const msme = await login(handler, 'island.harvest@matchpath.test');
    const staff = await login(handler, 'dost.demo@matchpath.test');
    const answers = {
      digitalMaturity: 1, inventoryManagement: 'manual', accountingMethod: 'manual', onlinePresence: 'none', connectivity: 'limited',
      productionChallenges: ['quality'], goals: ['productivity'], budgetRange: 'medium',
      guided: { version: 1, assistanceTypes: selected, product: 'Mango packs', process: 'Dry and seal', bottleneck: 'Humid weather' }
    };
    const created = await handler(jsonReq('/api/assessments', 'POST', { answers, industry: 'Food Processing' }, msme.token));
    expect(created.status).toBe(201);
    const { assessment } = await created.json();
    const recommendations = await handler(jsonReq('/api/recommendations/generate', 'POST', {
      assessmentId: assessment.id, answers
    }, msme.token));
    expect(recommendations.status).toBe(201);
    expect((await recommendations.json()).recommendations.map((r: { techId: string }) => r.techId).sort()).toEqual([...expectedIds].sort());
    const market = await handler(jsonReq('/api/market-scope', 'POST', { assessmentId: assessment.id }, msme.token));
    const scope = await market.json();
    expect(scope.classification.candidatePrograms).toHaveLength(tracks.length);
    expect(scope.equipmentShortlist).toEqual([]);
    expect(scope.historicalCases).toEqual([]);
    expect(scope.serviceReferrals).toHaveLength(selected.includes('lab-testing') ? 1 : 0);
    expect(scope.materialsShortlist).toHaveLength(selected.includes('packaging') ? 1 : 0);
    if (tracks.length === 1) expect(scope.classification.primaryDomain).toBe('Intellectual property');

    const pathways: Record<string, string> = { 'patent-ip': 'IP assistance', 'lab-testing': 'Laboratory testing', packaging: 'Packaging' };
    for (const serviceTrack of tracks) {
      const request = await handler(jsonReq('/api/applications', 'POST', { assessmentId: assessment.id, serviceTrack }, msme.token));
      expect(request.status).toBe(201);
      const { application } = await request.json();
      expect(application).toMatchObject({ serviceTrack, requestedAmount: 0 });
      await expect.poll(() => store.getApplication(application.id)?.screening?.status).toBe('complete');
      const referral = await handler(jsonReq('/api/staff/applications/' + application.id + '/referrals', 'GET', undefined, staff.token));
      expect((await referral.json()).automatic.pathway).toBe(pathways[serviceTrack]);
    }
  });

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
    expect(((await dirRes.json()) as { entries: unknown[] }).entries).toHaveLength(9);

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

  it('runs the end-to-end DOST SETUP application, document checklist, AI screening (DeepSeek + fallback), and RTEC stage workflow', async () => {
    const store = new LocalStore({ inMemory: true });
    let deepSeekCalls = 0;
    const mockFetcher = (async (_url, init) => {
      deepSeekCalls += 1;
      const input = JSON.parse(String(init?.body));
      const isFunding = input.messages?.[0]?.content?.startsWith('You are');
      return new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: {
                content: JSON.stringify({
                  referralPathway: isFunding ? 'Laboratory testing' : undefined,
                  referralReason: 'The MSME needs product testing before it can validate shelf life.',
                  technicalScore: 84,
                  financialScore: 78,
                  marketScore: 81,
                  technicalNotes: '220V single-phase verified for cabinet dryer.',
                  financialNotes: '36-month refund within capacity with partial buffer.',
                  marketNotes: 'Seasonal fruit supply noted.',
                  suggestedAction: 'revise',
                  missingRequirements: ['3-Year Historical FS', 'Waste Disposal Plan'],
                  riskFlags: ['Confirm waste plan before RTEC'],
                  suggestedConditions: ['Submit waste disposal plan and CPA-signed FS'],
                  summary: 'Draft RTEC score 81/100; resolve two missing documents prior to final endorsement.'
                })
              }
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof globalThis.fetch;

    const handlerWithAi = createLocalApiHandler({
      store,
      apiKey: 'test-key',
      fetcher: mockFetcher
    });
    const handlerFallback = createLocalApiHandler({ store });

    const msme = await login(handlerWithAi, 'msme.demo@matchpath.test');
    const dost = await login(handlerWithAi, 'dost.demo@matchpath.test');

    // Save eligibility profile and create assessment
    const profileRes = await handlerWithAi(
      jsonReq(
        '/api/business-profile',
        'PUT',
        {
          businessName: 'Romblon Dried Mango Co.',
          ownerName: 'Maria Santos',
          address: 'Odiongan, Romblon',
          industry: 'Food Processing',
          yearsOperating: 4,
          annualRevenueRange: '₱300,001–₱3,000,000',
          filipinoOwned: true,
          registrationType: 'DTI',
          hasLguPermit: true,
          hasFdaLto: 'in-progress'
        },
        msme.token
      )
    );
    expect(profileRes.status).toBe(200);

    const assRes = await handlerWithAi(
      jsonReq(
        '/api/assessments',
        'POST',
        {
          businessName: 'Romblon Dried Mango Co.',
          industry: 'Food Processing',
          answers: {
            digitalMaturity: 2,
            inventoryManagement: 'manual',
            accountingMethod: 'spreadsheet',
            onlinePresence: 'social',
            productionChallenges: ['quality', 'slow'],
            connectivity: 'limited',
            budgetRange: 'medium',
            goals: ['quality']
          }
        },
        msme.token
      )
    );
    expect(assRes.status).toBe(201);
    const assessmentId = ((await assRes.json()) as { assessment: { id: string } }).assessment.id;

    // Create SETUP application
    const createAppRes = await handlerWithAi(
      jsonReq('/api/applications', 'POST', { assessmentId, requestedAmount: 120_000 }, msme.token)
    );
    expect(createAppRes.status).toBe(201);
    const createdApp = ((await createAppRes.json()) as { application: { id: string; stage: string } }).application;
    expect(createdApp.stage).toBe('intake');
    await expect.poll(() => store.getApplication(createdApp.id)?.aiScreening?.mode).toBe('deepseek');
    expect(deepSeekCalls).toBe(1);

    const automaticPath = '/api/staff/applications/' + createdApp.id + '/referrals';
    const expertReceiver = await login(handlerWithAi, 'expert.demo@matchpath.test');
    const pending = await handlerWithAi(jsonReq(automaticPath, 'GET', undefined, dost.token));
    expect((await pending.json()).automatic).toMatchObject({ pathway: 'Laboratory testing', status: 'waiting-for-agency' });
    const directoryEntry = {
      type: 'institution',
      name: 'DOST Romblon Laboratory Testing',
      organization: 'DOST PSTO-Romblon',
      expertise: ['Laboratory testing'],
      location: 'Romblon',
      contact: 'expert.demo@matchpath.test'
    };
    const unverified = await handlerWithAi(jsonReq('/api/directory', 'POST', { ...directoryEntry, verified: false }, dost.token));
    expect(unverified.status).toBe(201);
    expect(store.listExpertCases(expertReceiver.profile.uid).filter((item) => item.applicationId === createdApp.id)).toHaveLength(0);
    const verified = await handlerWithAi(jsonReq('/api/directory', 'POST', { ...directoryEntry, verified: true }, dost.token));
    expect(verified.status).toBe(201);
    const automated = await handlerWithAi(jsonReq(automaticPath, 'GET', undefined, dost.token));
    expect((await automated.json()).automatic).toMatchObject({ status: 'assigned', pathway: 'Laboratory testing', agency: 'DOST PSTO-Romblon' });
    await handlerWithAi(jsonReq('/api/staff/applications', 'GET', undefined, dost.token));
    const inbox = await handlerWithAi(jsonReq('/api/cases/expert', 'GET', undefined, expertReceiver.token));
    const assignedCases = (await inbox.json()).cases.filter((item: { applicationId?: string }) => item.applicationId === createdApp.id);
    expect(assignedCases).toHaveLength(1);
    expect(assignedCases[0]).toMatchObject({
      expertUid: expertReceiver.profile.uid,
      category: 'Laboratory testing',
      routingSource: 'automatic',
      sharedProofUrls: []
    });
    const automaticContext = await handlerWithAi(jsonReq('/api/cases/' + assignedCases[0].id + '/context', 'GET', undefined, expertReceiver.token));
    expect((await automaticContext.json()).context).toMatchObject({ businessProfile: null, latestAssessment: null, setupApplication: null });

    const trainingResponse = await handlerWithAi(
      jsonReq('/api/applications', 'POST', { assessmentId, serviceTrack: 'training', requestedAmount: 99_000 }, msme.token)
    );
    expect(trainingResponse.status).toBe(201);
    const { application: training } = await trainingResponse.json();
    expect(training).toMatchObject({ serviceTrack: 'training', requestedAmount: 0, refundMonths: 0 });
    expect(training.documents.map((doc: { key: string }) => doc.key)).toEqual(['training-request', 'training-participants', 'business-registration']);
    const invalidStage = await handlerWithAi(
      jsonReq('/api/staff/applications/' + training.id + '/stage', 'PATCH', { stage: 'moa-pdc' }, dost.token)
    );
    expect(invalidStage.status).toBe(400);
    const serviceStage = await handlerWithAi(
      jsonReq('/api/staff/applications/' + training.id + '/stage', 'PATCH', { stage: 'approval', hardCopySubmitted: false, approvedAmount: 5000 }, dost.token)
    );
    expect(serviceStage.status).toBe(200);
    expect((await serviceStage.json()).application.approvedAmount).toBeUndefined();
    const expert = await login(handlerWithAi, 'expert.demo@matchpath.test');
    const referralPath = '/api/staff/applications/' + training.id + '/referrals';
    const referralDraft = { pathway: 'Training', recipientUid: expert.profile.uid, sharedKeys: [] };
    expect((await handlerWithAi(jsonReq(referralPath, 'POST', referralDraft, msme.token))).status).toBe(403);
    const referralResult = await handlerWithAi(jsonReq(referralPath, 'POST', referralDraft, dost.token));
    expect(referralResult.status).toBe(201);
    const { referral } = await referralResult.json();
    const context = await handlerWithAi(jsonReq('/api/cases/' + referral.id + '/context', 'GET', undefined, expert.token));
    expect((await context.json()).context.setupApplication).toMatchObject({ id: training.id, uploadedDocuments: [] });
    expect((await handlerWithAi(jsonReq(referralPath, 'POST', referralDraft, dost.token))).status).toBe(409);

    // MSME marks LOI as submitted, but cannot verify docs or advance stage
    const submitDocRes = await handlerWithAi(
      jsonReq(
        `/api/applications/${createdApp.id}/documents/letter-of-intent`,
        'PATCH',
        { status: 'submitted', reference: 'LOI-2026-01' },
        msme.token
      )
    );
    expect(submitDocRes.status).toBe(200);

    const msmeVerifyDenied = await handlerWithAi(
      jsonReq(
        `/api/applications/${createdApp.id}/documents/letter-of-intent`,
        'PATCH',
        { status: 'verified', reference: 'Forged' },
        msme.token
      )
    );
    expect(msmeVerifyDenied.status).toBe(403);

    const msmeStageDenied = await handlerWithAi(
      jsonReq(`/api/staff/applications/${createdApp.id}/stage`, 'PATCH', { stage: 'approval', note: 'Self approve' }, msme.token)
    );
    expect(msmeStageDenied.status).toBe(403);

    // DOST verifies doc, runs DeepSeek screening, and checks rules-fallback handler
    const dostVerify = await handlerWithAi(
      jsonReq(
        `/api/applications/${createdApp.id}/documents/letter-of-intent`,
        'PATCH',
        { status: 'verified', reference: 'Verified at PSTO' },
        dost.token
      )
    );
    expect(dostVerify.status).toBe(200);

    const aiRes = await handlerWithAi(
      jsonReq(`/api/staff/applications/${createdApp.id}/ai-brief`, 'POST', {}, dost.token)
    );
    expect(aiRes.status).toBe(200);
    const aiBody = (await aiRes.json()) as { brief: { mode: string; overallScore: number; technicalScore: number } };
    expect(deepSeekCalls).toBeGreaterThan(1);
    expect(aiBody.brief.mode).toBe('deepseek');
    expect(aiBody.brief.overallScore).toBe(81);

    const fallbackRes = await handlerFallback(
      jsonReq(`/api/staff/applications/${createdApp.id}/ai-brief`, 'POST', {}, dost.token)
    );
    expect(fallbackRes.status).toBe(200);
    const fallbackBody = (await fallbackRes.json()) as { brief: { mode: string; missingRequirements: string[] } };
    expect(fallbackBody.brief.mode).toBe('rules-fallback');
    expect(fallbackBody.brief.missingRequirements.length).toBeGreaterThan(0);

    const blockedStage = await handlerWithAi(
      jsonReq(`/api/staff/applications/${createdApp.id}/stage`, 'PATCH', { stage: 'approval', hardCopySubmitted: false }, dost.token)
    );
    expect(blockedStage.status).toBe(409);
    const missingEvidence = await handlerWithAi(
      jsonReq(`/api/applications/${createdApp.id}/documents/bir-registration`, 'PATCH', { status: 'verified' }, dost.token)
    );
    expect(missingEvidence.status).toBe(409);

    // DOST records RTEC scorecard and advances to MOA & PDCs
    const stageRes = await handlerWithAi(
      jsonReq(
        `/api/staff/applications/${createdApp.id}/stage`,
        'PATCH',
        {
          stage: 'moa-pdc',
          hardCopySubmitted: true,
          moaNumber: 'MOA-R4B-2026-099',
          pdcCount: 36,
          note: 'Endorsed by RTEC and Regional Director.',
          rtec: {
            technicalScore: 86,
            financialScore: 82,
            marketScore: 84,
            technicalNotes: 'Power verified',
            financialNotes: 'PDCs ready',
            marketNotes: 'Regional buyers ready',
            recommendation: 'endorse'
          }
        },
        dost.token
      )
    );
    expect(stageRes.status).toBe(200);
    const advanced = ((await stageRes.json()) as { application: { stage: string; moaNumber: string; pdcCount: number } }).application;
    expect(advanced.stage).toBe('moa-pdc');
    expect(advanced.moaNumber).toBe('MOA-R4B-2026-099');
    expect(advanced.pdcCount).toBe(36);

    // Proof upload (PDF) + authenticated download + AI Proposal Builder fallback
    const pdfPayload = Buffer.from('%PDF-1.4 sample proof').toString('base64');
    const uploadRes = await handlerFallback(
      jsonReq(
        `/api/applications/${createdApp.id}/documents/bir-registration/upload`,
        'POST',
        { fileName: 'bir-2303.pdf', mimeType: 'application/pdf', dataBase64: pdfPayload },
        msme.token
      )
    );
    expect(uploadRes.status).toBe(201);
    const uploadedApp = ((await uploadRes.json()) as { application: { documents: { key: string; fileUrl?: string }[] } }).application;
    const birDoc = uploadedApp.documents.find((d) => d.key === 'bir-registration');
    expect(birDoc?.fileUrl).toContain('/api/uploads/');

    const downloadRes = await handlerFallback(
      jsonReq(`${birDoc!.fileUrl}?token=${encodeURIComponent(dost.token)}`, 'GET')
    );
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers.get('content-type')).toBe('application/pdf');

    const birDocumentPath = '/api/applications/' + createdApp.id + '/documents/bir-registration';
    expect((await handlerFallback(jsonReq(birDocumentPath, 'PATCH', { status: 'verified' }, dost.token))).status).toBe(200);
    const replacement = await handlerFallback(jsonReq(birDocumentPath + '/upload', 'POST',
      { fileName: 'new-bir-2303.pdf', mimeType: 'application/pdf', dataBase64: pdfPayload }, msme.token));
    expect(replacement.status).toBe(201);
    const replaced = (await replacement.json()).application.documents.find((doc: { key: string }) => doc.key === 'bir-registration');
    expect(replaced).toMatchObject({ status: 'submitted', fileName: 'new-bir-2303.pdf' });

    const propQRes = await handlerFallback(
      jsonReq(`/api/applications/${createdApp.id}/proposal/questions`, 'POST', {}, msme.token)
    );
    expect(propQRes.status).toBe(200);
    const propQBody = (await propQRes.json()) as { questions: { id: string; pillar: string; question: string; hint: string; answer: string }[] };
    expect(propQBody.questions.length).toBeGreaterThanOrEqual(4);
    propQBody.questions[0].answer = 'Cuts spoilage by 40% and adds ₱25,000 monthly profit.';

    const propDraftRes = await handlerFallback(
      jsonReq(
        `/api/applications/${createdApp.id}/proposal/draft`,
        'POST',
        { questions: propQBody.questions },
        msme.token
      )
    );
    expect(propDraftRes.status).toBe(200);
    const propDraftBody = (await propDraftRes.json()) as {
      proposal: { financialImpact: string };
      application: { documents: { key: string; status: string }[] };
    };
    expect(propDraftBody.proposal.financialImpact).toContain('₱25,000');
    expect(propDraftBody.application.documents.find((d) => d.key === 'project-proposal')?.status).toBe('submitted');

    // Assistant inquiry department routing (RSTL pH / shelf-life)
    const assistantRes = await handlerFallback(
      jsonReq('/api/assistant', 'POST', { question: 'Can DOST test pH level and shelf life?' }, msme.token)
    );
    expect(assistantRes.status).toBe(200);
    const assistantBody = (await assistantRes.json()) as { routing?: { category: string } };
    expect(assistantBody.routing?.category).toContain('RSTL');
  });

  it('supports PII-safe market scoping, canvassing shortlist, staff classification override, live 3-dimension analytics, and DOST consultation chat', async () => {
    const store = new LocalStore({ inMemory: true });
    let capturedSearchPayload: Record<string, unknown> | null = null;
    const mockFetcher = (async (url: string | URL, init?: RequestInit) => {
      if (String(url).includes('live-search.test')) {
        capturedSearchPayload = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            leads: [
              {
                supplier: 'Mindoro Agrotech Live',
                model: 'MD-12 Cabinet Dryer',
                category: 'Food drying',
                base: 'Calapan, Oriental Mindoro',
                url: 'https://example.test/md-12',
                delivery: 'Provincial cargo across MIMAROPA',
                warrantyAndSupport: 'One-year written warranty advertised'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('Not found', { status: 404 });
    }) as typeof globalThis.fetch;

    const handler = createLocalApiHandler({
      store,
      liveSearchUrl: 'https://live-search.test/query',
      fetcher: mockFetcher
    });

    const sampleMsme = await login(handler, 'island.harvest@matchpath.test');
    const dost = await login(handler, 'dost.demo@matchpath.test');

    // 1. Market scoping strips PII from outbound live search query & separates RSTL service referral
    const scopeRes = await handler(
      jsonReq('/api/market-scope', 'POST', { assessmentId: 'assessment-sample-1' }, sampleMsme.token)
    );
    expect(scopeRes.status).toBe(200);
    const scopeBody = (await scopeRes.json()) as {
      sourceMode: string;
      classification: { businessSector: string; primaryDomain: string };
      equipmentShortlist: { id: string; kind: string; supplier: string }[];
      serviceReferrals: { id: string; kind: string }[];
    };
    expect(scopeBody.sourceMode).toBe('live-search');
    expect(scopeBody.classification.businessSector).toBe('Food processing');
    expect(scopeBody.equipmentShortlist.length).toBeLessThanOrEqual(5);
    expect(scopeBody.equipmentShortlist.every((s) => s.kind === 'equipment')).toBe(true);
    expect(scopeBody.serviceReferrals.some((s) => s.id === 'dost-mimaropa-rstl')).toBe(true);
    expect(capturedSearchPayload).not.toBeNull();
    expect(JSON.stringify(capturedSearchPayload)).not.toContain('Lito Mendoza');
    expect(JSON.stringify(capturedSearchPayload)).not.toContain('0917');
    expect(JSON.stringify(capturedSearchPayload)).not.toContain('Dapawan');

    // 2. Saving canvassing shortlist excludes service referrals & never marks formal quotes verified
    const pinRes = await handler(
      jsonReq(
        '/api/applications/app-sample-1/shortlist',
        'PUT',
        { suppliers: [...scopeBody.equipmentShortlist.slice(0, 2), ...scopeBody.serviceReferrals] },
        sampleMsme.token
      )
    );
    expect(pinRes.status).toBe(200);
    const pinBody = (await pinRes.json()) as {
      application: { canvassingShortlist: { kind: string }[]; documents: { key: string; status: string }[] };
    };
    expect(pinBody.application.canvassingShortlist.length).toBe(2);
    expect(pinBody.application.canvassingShortlist.every((s) => s.kind === 'equipment')).toBe(true);
    expect(pinBody.application.documents.find((d) => d.key === 'supplier-quotes-3')?.status).toBe('submitted');

    // 3. DOST staff overrides classification with mandatory reason (MSME forbidden)
    const msmeOverrideDenied = await handler(
      jsonReq(
        '/api/staff/applications/app-sample-1/classification',
        'PATCH',
        { businessSector: 'Food processing', reason: 'Attempt' },
        sampleMsme.token
      )
    );
    expect(msmeOverrideDenied.status).toBe(403);

    const staffOverrideRes = await handler(
      jsonReq(
        '/api/staff/applications/app-sample-1/classification',
        'PATCH',
        {
          businessSector: 'Food processing',
          primaryDomain: 'Packaging and labeling',
          referralTier: 'Regional',
          reason: 'Confirmed shelf-life packaging priority during PSTO intake'
        },
        dost.token
      )
    );
    expect(staffOverrideRes.status).toBe(200);
    const overrideBody = (await staffOverrideRes.json()) as {
      application: { classification: { status: string; primaryDomain: string; staffOverride?: { reason: string } } };
    };
    expect(overrideBody.application.classification.status).toBe('staff-overridden');
    expect(overrideBody.application.classification.primaryDomain).toBe('Packaging and labeling');
    expect(overrideBody.application.classification.staffOverride?.reason).toContain('PSTO intake');

    // 4. Live 3-dimension decision analytics
    const analyticsRes = await handler(jsonReq('/api/staff/decision-analytics', 'GET', undefined, dost.token));
    expect(analyticsRes.status).toBe(200);
    const analyticsBody = (await analyticsRes.json()) as {
      analytics: {
        totalApplications: number;
        cases: {
          applicationId: string;
          technicalFeasibility: { score: number };
          supplierCoverage: { score: number };
          documentReadiness: { score: number };
        }[];
      };
    };
    expect(analyticsBody.analytics.totalApplications).toBeGreaterThanOrEqual(1);
    expect(analyticsBody.analytics.cases[0].technicalFeasibility.score).toBeGreaterThan(0);

    // 5. DOST multi-turn decision chatbot (RBAC enforced + grounded fallback reply)
    const msmeChatDenied = await handler(
      jsonReq(
        '/api/staff/decision-chat',
        'POST',
        { applicationId: 'app-sample-1', messages: [{ role: 'user', content: 'Check readiness' }] },
        sampleMsme.token
      )
    );
    expect(msmeChatDenied.status).toBe(403);

    const chatRes = await handler(
      jsonReq(
        '/api/staff/decision-chat',
        'POST',
        {
          applicationId: 'app-sample-1',
          messages: [
            {
              role: 'user',
              content:
                'What documents or technical checks are still missing before RTEC review, and which DOST office, expert, or lab should help next?'
            }
          ]
        },
        dost.token
      )
    );
    expect(chatRes.status).toBe(200);
    const chatBody = (await chatRes.json()) as {
      mode: string;
      reply: string;
      suggestedQuestions: string[];
      citations: { label: string }[];
    };
    expect(chatBody.mode).toBe('rules-fallback');
    expect(chatBody.reply).toContain('Island Harvest Foods');
    expect(chatBody.reply).toContain('Advisory only');
    expect(chatBody.suggestedQuestions.length).toBe(3);
    expect(chatBody.citations.length).toBeGreaterThan(0);

    // 6. Business Profile registration proof upload carries over to SETUP checklist & DOST staff view
    const profileUploadRes = await handler(
      jsonReq(
        '/api/business-profile/documents/lgu-permit/upload',
        'POST',
        {
          fileName: 'mayors-permit-2026.pdf',
          mimeType: 'application/pdf',
          dataBase64: Buffer.from('%PDF-1.4\nMAYORS-PERMIT\n%%EOF').toString('base64')
        },
        sampleMsme.token
      )
    );
    expect(profileUploadRes.status).toBe(201);
    const profileUploadBody = (await profileUploadRes.json()) as {
      profile: { profileDocuments?: Record<string, { fileName: string; fileUrl: string }> };
    };
    expect(profileUploadBody.profile.profileDocuments?.['lgu-permit']?.fileName).toBe('mayors-permit-2026.pdf');

    const staffBusinessesRes = await handler(jsonReq('/api/staff/businesses', 'GET', undefined, dost.token));
    expect(staffBusinessesRes.status).toBe(200);
    const staffBizBody = (await staffBusinessesRes.json()) as {
      businesses: { businessName: string; profileDocuments?: Record<string, { fileName: string }> }[];
    };
    const islandBiz = staffBizBody.businesses.find((b) => b.businessName === 'Island Harvest Foods');
    expect(islandBiz?.profileDocuments?.['lgu-permit']?.fileName).toBe('mayors-permit-2026.pdf');

    // 7. Verified supplier rating (RBAC enforced) propagates into market scoping
    const msmeRateDenied = await handler(
      jsonReq('/api/staff/supplier-ratings/bne-bne-dry-01', 'PUT', { rating: 5, note: 'Self rate' }, sampleMsme.token)
    );
    expect(msmeRateDenied.status).toBe(403);

    const dostRateRes = await handler(
      jsonReq(
        '/api/staff/supplier-ratings/bne-bne-dry-01',
        'PUT',
        { rating: 4, note: 'Confirm 6 kW breaker capacity on site before delivery.' },
        dost.token
      )
    );
    expect(dostRateRes.status).toBe(200);

    const rescoped = await handler(
      jsonReq('/api/market-scope', 'POST', { assessmentId: 'assessment-sample-1' }, sampleMsme.token)
    );
    const rescopedBody = (await rescoped.json()) as {
      equipmentShortlist: { id: string; verifiedRating?: { rating: number } | null }[];
      historicalCases: { id: string }[];
      impactEstimate?: { monthlyRefund: number };
    };
    expect(rescopedBody.equipmentShortlist.find((l) => l.id === 'bne-bne-dry-01')?.verifiedRating?.rating).toBe(4);
    expect(rescopedBody.historicalCases.length).toBeGreaterThan(0);
    expect(rescopedBody.impactEstimate?.monthlyRefund).toBeGreaterThan(0);

    const callsPath = '/api/staff/program-calls';
    const mismatch = { title: 'Mismatched test program', programTrack: 'SETUP', minYearsOperating: 0,
      deadline: '2027-05-30', summary: 'Testing audience scope.' };
    await handler(jsonReq(callsPath, 'POST', { ...mismatch, targetSectors: ['Wood products and furniture'], targetDomains: [] }, dost.token));
    await handler(jsonReq(callsPath, 'POST', { ...mismatch, title: 'Mismatched test domain',
      targetSectors: [], targetDomains: ['Metals and fabrication'] }, dost.token));

    // 8. Event-driven program call auto-notifies matching MSMEs + mark-read works
    const publishRes = await handler(
      jsonReq(
        '/api/staff/program-calls',
        'POST',
        {
          title: 'MIMAROPA Solar & Mechanical Drying Call 2027',
          programTrack: 'SETUP 4.0 iFund',
          targetSectors: ['Food processing'],
          targetDomains: ['Processing and preservation'],
          minYearsOperating: 3,
          deadline: '2027-05-30',
          summary: 'Special call for provincial food processors upgrading drying units.'
        },
        dost.token
      )
    );
    expect(publishRes.status).toBe(201);
    const publishBody = (await publishRes.json()) as { matchedCount: number };
    expect(publishBody.matchedCount).toBeGreaterThanOrEqual(1);

    const notifRes = await handler(jsonReq('/api/notifications', 'GET', undefined, sampleMsme.token));
    expect(notifRes.status).toBe(200);
    const notifBody = (await notifRes.json()) as { notifications: { id: string; title: string; read: boolean }[] };
    expect(notifBody.notifications.some((n) => n.title.includes('Mismatched test'))).toBe(false);
    const matchedNotif = notifBody.notifications.find((n) => n.title.includes('Solar & Mechanical Drying Call'));
    expect(matchedNotif).toBeDefined();
    expect(matchedNotif?.read).toBe(false);

    const markReadRes = await handler(
      jsonReq(`/api/notifications/${matchedNotif!.id}/read`, 'PATCH', {}, sampleMsme.token)
    );
    expect(markReadRes.status).toBe(200);
    expect(((await markReadRes.json()) as { notification: { read: boolean } }).notification.read).toBe(true);
  });

  it('supports admin password reset, expert case dossier context, SETUP report analytics, and Tavily live search', async () => {
    const store = new LocalStore({ inMemory: true });
    let capturedTavilyQuery = '';
    const mockTavilyFetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('api.tavily.com')) {
        const body = JSON.parse(String(init?.body || '{}')) as { query?: string };
        capturedTavilyQuery = body.query || '';
        return new Response(
          JSON.stringify({
            results: [
              {
                title: 'Commercial 12-Tray Stainless Food Dehydrator ₱78,500',
                url: 'https://example-supplier.ph/food-dehydrator-12-tray',
                content: 'Nationwide Philippines shipping and 1 year warranty from Metro Manila supplier.'
              }
            ]
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 404 });
    }) as typeof globalThis.fetch;

    const handler = createLocalApiHandler({
      store,
      tavilyApiKey: 'tvly-test-key',
      fetcher: mockTavilyFetcher
    });

    const admin = await login(handler, 'admin.demo@matchpath.test');
    const expert = await login(handler, 'expert.demo@matchpath.test');
    const sampleMsme = await login(handler, 'island.harvest@matchpath.test');
    const demoMsme = await login(handler, 'msme.demo@matchpath.test');

    // 1. Admin resets demo MSME password and MSME logs in with new password
    const resetRes = await handler(
      jsonReq(`/api/staff/users/${encodeURIComponent(demoMsme.profile.uid)}/reset-password`, 'POST', { newPassword: 'TempReset#2026' }, admin.token)
    );
    expect(resetRes.status).toBe(200);
    const loginNewRes = await handler(
      jsonReq('/api/auth/login', 'POST', { email: 'msme.demo@matchpath.test', password: 'TempReset#2026' })
    );
    expect(loginNewRes.status).toBe(200);

    // 2. Expert inspects case dossier for assigned case
    const casesRes = await handler(jsonReq('/api/cases/expert', 'GET', undefined, expert.token));
    const casesBody = (await casesRes.json()) as { cases: { id: string }[] };
    expect(casesBody.cases.length).toBeGreaterThan(0);
    const ctxRes = await handler(jsonReq(`/api/cases/${casesBody.cases[0].id}/context`, 'GET', undefined, expert.token));
    expect(ctxRes.status).toBe(200);
    const ctxBody = (await ctxRes.json()) as {
      context: { businessProfile: { businessName: string } | null; latestAssessment: { id: string } | null };
    };
    expect(ctxBody.context.businessProfile?.businessName).toBeTruthy();
    expect(ctxBody.context.latestAssessment).toBeTruthy();

    // 3. Reports summary includes SETUP pipeline & iFund analytics
    const reportRes = await handler(jsonReq('/api/reports/summary', 'GET', undefined, admin.token));
    expect(reportRes.status).toBe(200);
    const reportBody = (await reportRes.json()) as {
      summary: {
        setupPipeline: {
          totalRequestedPhp: number;
          byStage: Record<string, number>;
          byProvince: Record<string, number>;
        };
      };
    };
    expect(reportBody.summary.setupPipeline.totalRequestedPhp).toBeGreaterThan(0);
    expect(Object.keys(reportBody.summary.setupPipeline.byStage).length).toBeGreaterThan(0);
    expect(Object.keys(reportBody.summary.setupPipeline.byProvince).length).toBeGreaterThan(0);

    // 4. Tavily live search sends zero MSME PII and merges live leads cleanly
    const scopeRes = await handler(
      jsonReq('/api/market-scope', 'POST', { assessmentId: 'assessment-sample-1' }, sampleMsme.token)
    );
    expect(scopeRes.status).toBe(200);
    const scopeBody = (await scopeRes.json()) as {
      sourceMode: string;
      equipmentShortlist: { supplier: string; pricePhp: { min: number | null }; plainLanguageHelp?: string }[];
    };
    expect(scopeBody.sourceMode).toBe('live-search');
    expect(capturedTavilyQuery.toLowerCase()).not.toContain('island harvest');
    expect(capturedTavilyQuery.toLowerCase()).not.toContain('elena');
    expect(scopeBody.equipmentShortlist.some((l) => l.supplier.includes('example-supplier.ph') && l.pricePhp.min === 78500)).toBe(true);
    expect(scopeBody.equipmentShortlist[0].plainLanguageHelp).toBeTruthy();

    // 5. Verbatim DOST SETUP Form 001 PDF download and auto-attach to checklist
    const myAppsRes = await handler(jsonReq('/api/applications/mine', 'GET', undefined, sampleMsme.token));
    const myAppsBody = (await myAppsRes.json()) as { applications: { id: string }[] };
    expect(myAppsBody.applications.length).toBeGreaterThan(0);
    const sampleAppId = myAppsBody.applications[0].id;

    const pdfRes = await handler(jsonReq(`/api/applications/${sampleAppId}/proposal/pdf`, 'GET', undefined, sampleMsme.token));
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get('content-type')).toBe('application/pdf');
    expect(pdfRes.headers.get('content-disposition')).toContain('DOST-SETUP-Form-001-');
    const pdfText = Buffer.from(await pdfRes.arrayBuffer()).toString('latin1');
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('REPUBLIC OF THE PHILIPPINES');
    expect(pdfText).toContain('DEPARTMENT OF SCIENCE AND TECHNOLOGY');
    expect(pdfText).toContain('SETUP FORM 001');
    expect(pdfText).toContain('PROJECT PROFILE');
    expect(pdfText).toContain('Project Line-Item Budget');
    expect(pdfText).toContain('PREPARED AND SUBMITTED BY:');

    const attachRes = await handler(
      jsonReq(`/api/applications/${sampleAppId}/proposal/attach-pdf`, 'POST', {}, sampleMsme.token)
    );
    expect(attachRes.status).toBe(201);
    const attachBody = (await attachRes.json()) as {
      fileName: string;
      application: { documents: { key: string; status: string; fileUrl?: string; fileName?: string }[] };
    };
    expect(attachBody.fileName).toMatch(/^DOST-SETUP-Form-001-.*\.pdf$/);
    const propDoc = attachBody.application.documents.find((d) => d.key === 'project-proposal');
    expect(propDoc?.status).toBe('submitted');
    expect(propDoc?.fileUrl).toContain('/api/uploads/');
    await expect.poll(() => store.getApplication(sampleAppId)?.aiScreening?.evidenceFindings?.find((item) => item.documentKey === 'project-proposal')?.result, { timeout: 8000 }).toBe('matches-type');
  });
});
