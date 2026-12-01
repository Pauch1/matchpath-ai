import { describe, expect, it } from 'vitest';

import {
  buildDefaultProposalQuestions,
  buildRulesScreeningBrief,
  checklistProgress,
  classifyInquiryDepartment,
  compileFallbackProposal,
  createDefaultSetupChecklist,
  createEmptyRtecScorecard,
  estimateSetupRefund,
  evaluateSetupEligibility,
  extractProvince,
  summarizeCaseAction
} from '@/services/dostWorkflow';
import type { BusinessProfile } from '@/types/workspace';

function baseProfile(overrides: Partial<BusinessProfile> = {}): BusinessProfile {
  return {
    ownerUid: 'u-1',
    businessName: 'Romblon Coco Chips',
    ownerName: 'Ana Cruz',
    email: 'ana@example.test',
    phone: '09170001111',
    address: 'Odiongan, Romblon',
    industry: 'Food Processing',
    employeeCount: 6,
    yearsOperating: 4,
    annualRevenueRange: '₱300,001–₱3,000,000',
    description: 'Coco chips processor',
    technologyUsed: ['Production equipment'],
    filipinoOwned: true,
    registrationType: 'DTI',
    hasLguPermit: true,
    hasFdaLto: 'in-progress',
    priorDostAssistance: false,
    createdAt: '',
    updatedAt: '',
    ...overrides
  };
}

describe('dostWorkflow rules engine', () => {
  it('classifies eligible, conditional (<3 yrs), and alternative-program MSMEs', () => {
    const ok = evaluateSetupEligibility(baseProfile());
    expect(ok.status).toBe('eligible');
    expect(ok.checks.every((c) => c.passed)).toBe(true);

    const young = evaluateSetupEligibility(baseProfile({ yearsOperating: 1 }));
    expect(young.status).toBe('conditional');
    expect(young.checks.find((c) => c.key === 'years')?.passed).toBe(false);

    const unregistered = evaluateSetupEligibility(baseProfile({ registrationType: 'Unregistered' }));
    expect(unregistered.status).toBe('alternative-program');
    expect(unregistered.recommendedPrograms.length).toBeGreaterThan(0);
  });

  it('calculates 0% interest 36-month refund, approval tiers, and repayment risk', () => {
    const rdEst = estimateSetupRefund(360_000, '₱300,001–₱3,000,000', 'yes');
    expect(rdEst.monthlyRefund36).toBe(10_000);
    expect(rdEst.graceMonths).toBe(12);
    expect(rdEst.termMonths).toBe(36);
    expect(rdEst.approvalTier).toBe('Regional Director');
    expect(rdEst.repaymentRisk).toBe('low');

    const npmoEst = estimateSetupRefund(2_880_000, '₱3,000,001–₱15,000,000', 'yes');
    expect(npmoEst.approvalTier).toBe('NPMO / Usec');
    expect(npmoEst.monthlyRefund36).toBe(80_000);

    const highRisk = estimateSetupRefund(120_000, 'Below ₱300,000', 'no');
    expect(highRisk.repaymentRisk).toBe('high');
  });

  it('builds the 12-item DOST SETUP checklist (with BIR & Proposal), proposal coach, and inquiry routing', () => {
    const docs = createDefaultSetupChecklist(baseProfile());
    expect(docs).toHaveLength(12);
    expect(docs.some((d) => d.key === 'bir-registration')).toBe(true);
    expect(docs.some((d) => d.key === 'project-proposal')).toBe(true);
    expect(checklistProgress(docs).submitted).toBe(0);

    const soleNonFood = createDefaultSetupChecklist(
      baseProfile({ industry: 'Retail', registrationType: 'DTI' })
    );
    expect(soleNonFood.find((d) => d.key === 'board-res-or-fda')?.status).toBe('not-applicable');

    const est60 = estimateSetupRefund(1_500_000, '₱3,000,001–₱15,000,000', 'yes', 60);
    expect(est60.termMonths).toBe(60);
    expect(est60.monthlyRefund36).toBe(25_000);

    const brief = buildRulesScreeningBrief(
      { requestedAmount: 120_000, documents: docs, industry: 'Food Processing', refundMonths: 36, hardCopySubmitted: false },
      baseProfile({ yearsOperating: 2 }),
      null,
      []
    );
    expect(brief.mode).toBe('rules-fallback');
    expect(brief.missingRequirements.length).toBe(12);
    expect(brief.suggestedAction).toBe('revise');
    expect(brief.overallScore).toBeGreaterThanOrEqual(25);

    const qs = buildDefaultProposalQuestions(
      { businessName: 'Stick It Decal', industry: 'Manufacturing', requestedAmount: 1_500_000 },
      baseProfile({ businessName: 'Stick It Decal', industry: 'Manufacturing' }),
      null,
      []
    );
    expect(qs).toHaveLength(6);
    qs[0].answer = 'Eliminates Manila acrylic outsourcing and increases monthly profit by ₱60,000.';
    const drafted = compileFallbackProposal(
      {
        businessName: 'Stick It Decal',
        industry: 'Manufacturing',
        requestedAmount: 1_500_000,
        refundMonths: 36,
        graceMonths: 12,
        approvalTier: 'Regional Director'
      },
      baseProfile({ businessName: 'Stick It Decal' }),
      null,
      qs
    );
    expect(drafted.financialImpact).toContain('₱60,000');
    expect(drafted.projectTitle).toContain('Stick It Decal');
    expect(drafted.objectives).toContain('General Objective');
    expect(drafted.lineItemBudget).toContain('1,500,000');
    expect(drafted.repaymentScheme).toContain('36 equal monthly');
    expect(drafted.scheduleOfActivities).toContain('Month 1');

    expect(classifyInquiryDepartment('Can DOST test pH level and shelf life?').category).toContain('RSTL');
    expect(classifyInquiryDepartment('How do I patent my invention?').category).toContain('IP');
    expect(classifyInquiryDepartment('Where to apply for research grant?').category).toContain('Research');
    expect(extractProvince('Brgy. Tabing-Dagat, Odiongan, Romblon')).toBe('Romblon');

    const baseApp = {
      id: 'app-q1',
      ownerUid: 'u1',
      businessName: 'Island Harvest',
      industry: 'Food Processing',
      assessmentId: 'a1',
      requestedAmount: 185_000,
      approvalTier: 'Regional Director' as const,
      stage: 'rtec' as const,
      programTrack: 'SETUP 4.0 iFund',
      documents: docs.map((d, idx) => ({
        ...d,
        status: idx < 2 ? ('submitted' as const) : ('verified' as const)
      })),
      hardCopySubmitted: false,
      rtec: { ...createEmptyRtecScorecard(), technicalScore: 84, financialScore: 82, marketScore: 80 },
      graceMonths: 12,
      refundMonths: 36,
      stageHistory: [],
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z'
    };

    const blocked = summarizeCaseAction(baseApp);
    expect(blocked.bucket).toBe('needs-review');
    expect(blocked.blocker).toContain('Verify 2 documents');
    expect(blocked.blocker).toContain('Record PSTO hard-copy receipt');

    const cleared = summarizeCaseAction({
      ...baseApp,
      hardCopySubmitted: true,
      documents: baseApp.documents.map((d) => ({ ...d, status: 'verified' as const }))
    });
    expect(cleared.bucket).toBe('ready-endorsement');
    expect(cleared.primaryActionLabel).toBe('Submit for endorsement');
  });
});
