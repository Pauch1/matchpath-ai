import { describe, expect, it } from 'vitest';

import {
  classifyMsmeConcern,
  estimateBusinessImpact,
  evaluateCaseReadiness,
  formatLeadPrice,
  matchHistoricalCases,
  scopeMarketLeads,
  VERIFIED_SOURCING_LEADS
} from '@/services/marketScoping';
import type { AssessmentRecord, BusinessProfile, SetupApplication } from '@/types/workspace';

describe('marketScoping classifier, sourcing leads & 3-dimension readiness', () => {
  it('separates actual retail business sector from Digital operations POS domain', () => {
    const profile: Partial<BusinessProfile> = {
      businessName: 'Odiongan Corner Mart',
      industry: 'Retail',
      description: 'Neighborhood grocery store looking for a POS cashier and inventory scanner.',
      yearsOperating: 5,
      filipinoOwned: true
    };
    const assessment: Partial<AssessmentRecord> = {
      industry: 'Retail',
      answers: {
        digitalMaturity: 1,
        inventoryManagement: 'manual',
        accountingMethod: 'manual',
        onlinePresence: 'none',
        productionChallenges: ['manual'],
        connectivity: 'reliable',
        budgetRange: 'medium',
        goals: ['efficiency'],
        guided: {
          version: 1,
          product: 'Retail grocery goods',
          process: 'Manual notebook checkout and stock counting',
          bottleneck: 'Slow checkout and inaccurate POS sales records',
          equipment: 'Calculator and paper receipt book',
          capacity: null,
          availablePower: 'Standard outlet available',
          workspace: 'Dedicated shop',
          environmentalConditions: [],
          budgetPhp: 65000,
          followUps: []
        }
      }
    };

    const result = classifyMsmeConcern({ profile, assessment });
    expect(result.status).toBe('classified');
    expect(result.businessSector).toBe('Other regional priority');
    expect(result.businessSector).not.toBe('ICT and electronics');
    expect(result.primaryDomain).toBe('Digital operations');
    expect(result.evidence.length).toBeGreaterThanOrEqual(2);
  });

  it('marks thin or empty facts as Needs classification instead of guessing', () => {
    const result = classifyMsmeConcern({ profile: null, assessment: null });
    expect(result.status).toBe('needs-classification');
    expect(result.businessSector).toBe('Needs classification');
    expect(result.primaryDomain).toBe('Needs classification');
    expect(result.referralTier).toBe('PSTO');
  });

  it('scopes at most 5 distinct equipment suppliers, separates RSTL as service referral, and flags unknowns', () => {
    const profile: Partial<BusinessProfile> = {
      industry: 'Food Processing',
      address: 'Odiongan, Romblon',
      description: 'Dried mango producer'
    };
    const assessment: Partial<AssessmentRecord> = {
      industry: 'Food Processing',
      answers: {
        digitalMaturity: 2,
        inventoryManagement: 'manual',
        accountingMethod: 'spreadsheet',
        onlinePresence: 'social',
        productionChallenges: ['quality'],
        connectivity: 'limited',
        budgetRange: 'medium',
        goals: ['quality'],
        guided: {
          version: 1,
          product: 'Dried mango',
          process: 'Sun-drying slices on trays and sealing in pouches',
          bottleneck: 'Inconsistent drying under rain and humidity',
          equipment: 'Sun-drying racks',
          capacity: { amount: 25, unit: 'kg', period: 'Batch' },
          availablePower: 'Standard outlet available',
          workspace: 'Shared workspace',
          environmentalConditions: ['High humidity', 'Heavy rain or flooding'],
          budgetPhp: 45000,
          followUps: []
        }
      }
    };

    const scoped = scopeMarketLeads({ profile, assessment });
    expect(scoped.equipmentShortlist.length).toBeGreaterThan(0);
    expect(scoped.equipmentShortlist.length).toBeLessThanOrEqual(5);
    expect(scoped.equipmentShortlist.every((s) => s.kind === 'equipment')).toBe(true);
    expect(scoped.serviceReferrals.some((s) => s.id === 'dost-mimaropa-rstl' && s.kind === 'service')).toBe(true);
    expect(scoped.equipmentShortlist[0].category).toMatch(/Food drying|Vacuum packaging/i);
    expect(scoped.equipmentShortlist[0].unknowns.length).toBeGreaterThan(0);
    expect(formatLeadPrice(VERIFIED_SOURCING_LEADS[0].pricePhp)).toContain('Quote required');
    expect(formatLeadPrice({ min: 358000, max: 358000, basis: 'published_sale_price' })).toContain('₱358,000');

    const edgeSearch = scopeMarketLeads({
      profile: { industry: 'Food Processing', address: 'Odiongan, Romblon' },
      filters: { query: 'edge banding machine' }
    });
    expect(edgeSearch.equipmentShortlist[0].id).toBe('macdesign-ebm180');
  });

  it('evaluates live 3-dimension readiness and excludes service leads from 3-equipment canvassing count', () => {
    const app: SetupApplication = {
      id: 'app-test',
      ownerUid: 'u1',
      businessName: 'Stick It Decal',
      industry: 'Creative & Signage',
      assessmentId: 'a1',
      requestedAmount: 358000,
      approvalTier: 'Regional Director',
      stage: 'documents',
      programTrack: 'SETUP 4.0 iFund',
      canvassingShortlist: [
        {
          ...VERIFIED_SOURCING_LEADS.find((l) => l.id === 'photolock-cmh1309-b-a')!,
          matchScore: 88,
          technicalFitScore: 68,
          coverageScore: 20,
          fitReasons: ['Matches Metals and fabrication'],
          unknowns: ['Written warranty unpublished']
        },
        {
          ...VERIFIED_SOURCING_LEADS.find((l) => l.id === 'dost-mimaropa-rstl')!,
          matchScore: 40,
          technicalFitScore: 20,
          coverageScore: 20,
          fitReasons: ['Service referral'],
          unknowns: []
        }
      ],
      documents: [
        { key: 'letter-of-intent', label: 'LOI', stage: 'TNA', required: true, status: 'verified' },
        { key: 'supplier-quotes-3', label: '3 Quotes', stage: 'Proposal', required: true, status: 'missing' }
      ],
      hardCopySubmitted: false,
      rtec: {
        technicalScore: 0,
        financialScore: 0,
        marketScore: 0,
        technicalNotes: '',
        financialNotes: '',
        marketNotes: '',
        recommendation: 'pending'
      },
      graceMonths: 12,
      refundMonths: 36,
      stageHistory: [],
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z'
    };

    const readiness = evaluateCaseReadiness({ application: app, profile: null, assessment: null });
    expect(readiness.technicalFeasibility.checks.length).toBeGreaterThanOrEqual(3);
    expect(readiness.supplierCoverage.checks[0].detail).toContain('1 of 3');
    expect(readiness.documentReadiness.checks.some((c) => c.label.includes('Formal 3 supplier quotations') && c.status === 'missing')).toBe(true);
  });

  it('matches historical DOST beneficiary cases and computes indicative ROI & payback honestly', () => {
    const cls = classifyMsmeConcern({
      profile: { industry: 'Gifts, Decors, and Handicrafts', description: 'Signage and decal fabrication shop' },
      assessment: {
        industry: 'Gifts, Decors, and Handicrafts',
        answers: {
          digitalMaturity: 2,
          inventoryManagement: 'manual',
          accountingMethod: 'spreadsheet',
          onlinePresence: 'social',
          productionChallenges: ['slow'],
          connectivity: 'reliable',
          budgetRange: 'high',
          goals: ['productivity'],
          guided: {
            version: 1,
            product: 'Acrylic signage and motor decals',
            process: 'Manual cutting and vinyl plotting',
            bottleneck: 'Slow manual acrylic cutting',
            equipment: 'Vinyl plotter',
            capacity: null,
            availablePower: 'Dedicated supply available',
            workspace: 'Dedicated space available',
            environmentalConditions: [],
            budgetPhp: 358000,
            followUps: []
          }
        }
      }
    });

    const cases = matchHistoricalCases({ classification: cls });
    expect(cases.length).toBeGreaterThanOrEqual(2);
    expect(cases[0].id).toBe('hist-stick-it-decal');

    const impact = estimateBusinessImpact({
      requestedAmount: 120_000,
      monthlyBenefitPhp: 8_000,
      refundMonths: 36,
      counterpartReady: 'yes',
      primaryDomain: 'Processing and preservation'
    });
    expect(impact.monthlyRefund).toBe(3333);
    expect(impact.indicativePaybackMonths).toBe(15);
    expect(impact.threeYearNetCashflow).toBe(168_000);
    expect(impact.repaymentRisk).toBe('low');
    expect(impact.caveat).toContain('Indicative estimate');
  });

  it('classifies pure Tagalog assessment entries accurately and generates plain-language help per lead', () => {
    const profile: Partial<BusinessProfile> = {
      businessName: 'Mangga ng Romblon',
      industry: 'Pagkain',
      address: 'Odiongan, Romblon',
      yearsOperating: 4,
      filipinoOwned: true
    };
    const assessment: Partial<AssessmentRecord> = {
      industry: 'Pagkain',
      answers: {
        digitalMaturity: 1,
        inventoryManagement: 'manual',
        accountingMethod: 'manual',
        onlinePresence: 'none',
        productionChallenges: ['quality'],
        connectivity: 'limited',
        budgetRange: 'medium',
        goals: ['quality'],
        guided: {
          version: 1,
          product: 'Pinatuyong mangga',
          process: 'Hinihiwa at binibilad sa araw nang paisa-isang batch',
          bottleneck: 'Hindi pantay ang pagkatuyo kapag maulan at madaling mapanis',
          equipment: 'Biladan sa araw',
          capacity: { amount: 20, unit: 'kilo', period: 'Batch' },
          availablePower: 'Standard outlet available',
          workspace: 'Shared workspace',
          environmentalConditions: [],
          budgetPhp: 45000,
          followUps: []
        }
      }
    };

    const cls = classifyMsmeConcern({ profile, assessment });
    expect(cls.businessSector).toBe('Food processing');
    expect(cls.primaryDomain).toBe('Processing and preservation');

    const scoped = scopeMarketLeads({ profile, assessment, classification: cls });
    expect(scoped.equipmentShortlist[0].category).toBe('Food drying');
    expect(scoped.equipmentShortlist[0].plainLanguageHelp).toContain('Pinatuyong mangga');
    expect(scoped.equipmentShortlist[0].plainLanguageHelp).toContain('sun drying');
  });

  it('routes non-equipment requests (patent/IP, lab testing, packaging, training, oneStore.ph) without forcing SETUP equipment', () => {
    const profile: Partial<BusinessProfile> = {
      businessName: 'Mindoro Herbal Balm Co.',
      industry: 'Health and Wellness',
      address: 'Calapan, Oriental Mindoro',
      yearsOperating: 2,
      filipinoOwned: true
    };
    const assessment: Partial<AssessmentRecord> = {
      industry: 'Health and Wellness',
      answers: {
        digitalMaturity: 2,
        inventoryManagement: 'spreadsheet',
        accountingMethod: 'manual',
        onlinePresence: 'social',
        productionChallenges: [],
        connectivity: 'reliable',
        budgetRange: 'low',
        goals: ['online'],
        guided: {
          version: 1,
          assistanceTypes: ['patent-ip', 'lab-testing', 'packaging', 'training-food-safety', 'digital-tools'],
          product: 'Herbal soothing balm',
          process: 'Small-batch infusion and jarring',
          bottleneck: 'Need patent filing, shelf-life lab report, FDA label design, cGMP training, and oneStore.ph listing',
          equipment: '',
          capacity: null,
          availablePower: 'Power supply not verified',
          workspace: 'Space not yet confirmed',
          environmentalConditions: [],
          budgetPhp: 12000,
          followUps: []
        }
      }
    };

    const cls = classifyMsmeConcern({ profile, assessment });
    expect(cls.interventionType).toBe('Specialist assessment');
    expect(cls.referralTier).toBe('National');
    const programNames = cls.candidatePrograms.map((p) => p.program).join(' | ');
    expect(programNames).not.toContain('DOST SETUP 4.0 / TNA');
    expect(programNames).toContain('DOST-TAPI IP Assistance');
    expect(programNames).toContain('DOST-MIMAROPA RSTL / OneLab');
    expect(programNames).toContain('DOST Packaging & Labeling Assistance');
    expect(programNames).toContain('DOST Food Safety');
    expect(programNames).toContain('oneStore.ph');
  });
});
