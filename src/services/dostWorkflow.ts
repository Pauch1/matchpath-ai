import type {
  AiScreeningBrief,
  AssistanceNeedType,
  ServiceTrack,
  AssessmentRecord,
  BusinessProfile,
  InquiryRouting,
  OfficeLevel,
  ProposalQuestion,
  RtecScorecard,
  SetupApplication,
  SetupDocumentItem,
  SetupProposal,
  SetupRefundEstimate,
  SetupStage,
  TechnologyRecommendation
} from '../types/workspace';

export const SETUP_IFUND_CAP = 5_000_000;
/**
 * Configurable regional vs. national approval tier indicator.
 * Exact peso cutoffs vary by DOST administrative issuance; requests above this
 * threshold flag national/NPMO or Undersecretary clearance alongside RTEC review.
 */
export const RD_APPROVAL_THRESHOLD = 2_000_000;

export type EligibilityCheck = {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
};

export type SetupEligibilityResult = {
  status: 'eligible' | 'conditional' | 'alternative-program';
  checks: EligibilityCheck[];
  recommendedPrograms: string[];
  summary: string;
};

export type StageMeta = {
  stage: SetupStage;
  label: string;
  shortLabel: string;
  timeline: string;
  description: string;
};

export const SETUP_STAGE_META: StageMeta[] = [
  {
    stage: 'intake',
    label: 'PSTO Intake & Pre-Screen',
    shortLabel: 'Intake',
    timeline: '~1 working day',
    description: 'PSTD and provincial staff verify eligibility, sector alignment, and Letter of Intent.'
  },
  {
    stage: 'tna',
    label: 'On-Site TNA Audit',
    shortLabel: 'TNA',
    timeline: '3–5 working days',
    description: 'DOST technical team inspects power, space, production flow, and accomplishes TNA Form 4.'
  },
  {
    stage: 'documents',
    label: 'Proposal & Document Packaging',
    shortLabel: 'Documents',
    timeline: 'MSME preparation',
    description: 'Complete 3-year FS, 5-year projections, permits, waste plan, and 3 supplier quotations.'
  },
  {
    stage: 'rtec',
    label: 'RTEC 3-Pillar Evaluation',
    shortLabel: 'RTEC',
    timeline: 'Regional committee review',
    description: 'Technical, Financial, and Market experts deliberate and sign the RTEC Executive Report.'
  },
  {
    stage: 'approval',
    label: 'RD / NPMO Approval',
    shortLabel: 'Approval',
    timeline: 'Tiered clearance',
    description: 'DOST Regional Director or SETUP NPMO / Usec signs project funding authorization.'
  },
  {
    stage: 'moa-pdc',
    label: 'MOA & PDC Execution',
    shortLabel: 'MOA & PDCs',
    timeline: 'Contract & security',
    description: 'Notarized MOA, Post-Dated Checks (PDCs), counterpart commitment, and equipment insurance.'
  },
  {
    stage: 'monitoring',
    label: 'Active Implementation & Refund',
    shortLabel: 'Monitoring',
    timeline: '1-yr grace · 36-mo refund',
    description: 'Equipment deployment, productivity tracking, and monthly 0% interest iFund refund.'
  }
];

export const ALL_STAGE_LABELS: Record<SetupStage, string> = {
  intake: 'PSTO Intake & Pre-Screen',
  tna: 'On-Site TNA Audit',
  documents: 'Proposal & Document Packaging',
  rtec: 'RTEC 3-Pillar Evaluation',
  approval: 'RD / NPMO Approval',
  'moa-pdc': 'MOA & PDC Execution',
  monitoring: 'Active Implementation & Monitoring',
  returned: 'Returned for Revision',
  disapproved: 'Not Endorsed / Routed Elsewhere'
};

const PRIORITY_SECTOR_PATTERN =
  /food processing|agriculture|manufacturing|information technology|marine|aquaculture|furniture|handicraft|health|halal|metals|retail|tourism/i;

const CORE_SETUP_SECTORS = new Set([
  'Food Processing',
  'Agriculture',
  'Manufacturing',
  'Information Technology',
  'Metals and Engineering',
  'Furniture',
  'Gifts, Decors, and Handicrafts',
  'Marine and Aquaculture',
  'Health and Wellness'
]);

export function recommendComplementaryPrograms(profile: BusinessProfile | null): string[] {
  const programs = new Set<string>();
  const industry = profile?.industry || '';
  if (/agriculture|marine|aquaculture/i.test(industry)) programs.add('CAPE (Agricultural Productivity Consultancy)');
  if (/food processing|manufacturing/i.test(industry)) programs.add('MPEX (Manufacturing Productivity Extension)');
  if (/food processing|health/i.test(industry)) {
    programs.add('RSTL / OneLab (Shelf-life, Moisture & Microbial Testing)');
    programs.add('Packaging & Labeling Assistance (DOST-ITDI)');
  }
  if (!profile?.yearsOperating || profile.yearsOperating < 3 || profile.registrationType === 'Unregistered') {
    programs.add('iFWD PH (OFW Enterprise Support) or CEST (Community Livelihood)');
  }
  if (!programs.size) {
    programs.add('DOST Technical Consultancy & RSTL Testing Services');
  }
  return [...programs];
}

export function evaluateSetupEligibility(profile: BusinessProfile | null): SetupEligibilityResult {
  if (!profile) {
    return {
      status: 'conditional',
      checks: [],
      recommendedPrograms: ['SETUP 4.0', 'RSTL / OneLab'],
      summary: 'Complete your business profile to run the DOST SETUP 4.0 eligibility pre-screen.'
    };
  }

  const isRegistered = Boolean(profile.registrationType && profile.registrationType !== 'Unregistered');
  const isFilipino = profile.filipinoOwned !== false;
  const hasYears = (profile.yearsOperating ?? 0) >= 3;
  const hasPermit = profile.hasLguPermit === true;
  const isPrioritySector =
    CORE_SETUP_SECTORS.has(profile.industry) || PRIORITY_SECTOR_PATTERN.test(profile.industry || '');

  const checks: EligibilityCheck[] = [
    {
      key: 'ownership',
      label: '100% Filipino-owned enterprise',
      passed: profile.filipinoOwned === true,
      detail:
        profile.filipinoOwned === true
          ? 'Confirmed wholly Filipino-owned.'
          : 'Confirm 100% Filipino ownership required under SETUP guidelines.'
    },
    {
      key: 'registration',
      label: 'Registered with DTI, SEC, or CDA',
      passed: isRegistered,
      detail: isRegistered
        ? `Registered under ${profile.registrationType}.`
        : 'DTI, SEC, or CDA registration is required before RTEC endorsement.'
    },
    {
      key: 'permit',
      label: 'Valid LGU Business Permit',
      passed: hasPermit,
      detail: hasPermit
        ? 'Active local business permit confirmed.'
        : 'Mayor’s / LGU Business Permit is required in the proposal package.'
    },
    {
      key: 'years',
      label: 'At least 3 years commercial operation',
      passed: hasYears,
      detail: hasYears
        ? `${profile.yearsOperating} years operating meets the standard 3-year SETUP benchmark.`
        : `${profile.yearsOperating || 0} year(s) operating — standard SETUP requires ≥ 3 years (flag for PSTO verification or starter programs).`
    },
    {
      key: 'sector',
      label: 'DOST priority sector alignment',
      passed: isPrioritySector,
      detail: isPrioritySector
        ? `${profile.industry || 'Sector'} aligns with DOST priority sectors.`
        : 'Confirm regional priority sector alignment with PSTO.'
    }
  ];

  const complementary = recommendComplementaryPrograms(profile);

  if (!isFilipino || !isRegistered) {
    return {
      status: 'alternative-program',
      checks,
      recommendedPrograms: complementary,
      summary:
        'Enterprise does not yet meet baseline SETUP registration/ownership rules. Route to consultancy, RSTL testing, or pre-commercial support first.'
    };
  }

  if (hasYears && hasPermit && profile.filipinoOwned === true && isPrioritySector) {
    return {
      status: 'eligible',
      checks,
      recommendedPrograms: ['SETUP 4.0 iFund', ...complementary],
      summary: 'Meets standard DOST SETUP 4.0 pre-screening requirements. Ready for TNA and proposal packaging.'
    };
  }

  return {
    status: 'conditional',
    checks,
    recommendedPrograms: ['SETUP 4.0 (Conditional PSTO Verification)', ...complementary],
    summary:
      'Eligible for PSTO technical assessment, with items to verify before formal RTEC endorsement (e.g., 3-year track record or LGU permit).'
  };
}

function estimateMonthlyRevenueCeiling(range?: string): number | null {
  if (!range) return null;
  if (/below ₱300,000/i.test(range)) return 25_000;
  if (/₱300,001/i.test(range)) return 150_000;
  if (/₱3,000,001/i.test(range)) return 600_000;
  if (/above ₱15,000,000/i.test(range)) return 1_500_000;
  return null;
}

export function approvalTierForAmount(amount: number): 'Regional Director' | 'NPMO / Usec' {
  return amount > RD_APPROVAL_THRESHOLD ? 'NPMO / Usec' : 'Regional Director';
}

export function officeLevelForStage(
  stage: SetupStage,
  approvalTier: 'Regional Director' | 'NPMO / Usec'
): OfficeLevel {
  if (stage === 'intake' || stage === 'tna' || stage === 'documents' || stage === 'returned') {
    return 'PSTO';
  }
  if (stage === 'approval' && approvalTier === 'NPMO / Usec') {
    return 'National / NPMO';
  }
  return 'Regional Office';
}

export function estimateSetupRefund(
  costAmount: number,
  annualRevenueRange?: string,
  counterpartReady?: string,
  refundMonths: 36 | 60 = 36
): SetupRefundEstimate {
  const requestedAmount = Math.max(0, Math.min(SETUP_IFUND_CAP, Math.round(costAmount)));
  const graceMonths = 12;
  const termMonths = refundMonths === 60 ? 60 : 36;
  const monthlyRefund36 = Math.round(requestedAmount / termMonths);
  const approvalTier = approvalTierForAmount(requestedAmount);
  const monthlyRev = estimateMonthlyRevenueCeiling(annualRevenueRange);

  let repaymentRisk: SetupRefundEstimate['repaymentRisk'] = 'low';
  let riskNote = `0% interest over ${termMonths} monthly PDCs after 1-year grace period.`;

  if (counterpartReady === 'no') {
    repaymentRisk = 'high';
    riskNote =
      'No counterpart/working-capital buffer reported. COA audits warn machinery often stalls without raw-material working capital.';
  } else if (monthlyRev !== null && monthlyRefund36 > monthlyRev * 0.25) {
    repaymentRisk = 'high';
    riskNote = `Estimated ₱${monthlyRefund36.toLocaleString('en-PH')}/mo refund exceeds 25% of revenue bracket; consider 60-month term or verify 5-year cash flow.`;
  } else if (counterpartReady === 'partial' || monthlyRev === null) {
    repaymentRisk = 'moderate';
    riskNote = 'Verify working-capital buffer, equipment insurance, and 3-year financial statements before RTEC.';
  }

  return {
    requestedAmount,
    monthlyRefund36,
    graceMonths,
    termMonths,
    approvalTier,
    repaymentRisk,
    riskNote
  };
}

export function createDefaultSetupChecklist(profile?: BusinessProfile | null): SetupDocumentItem[] {
  const now = new Date().toISOString();
  const isFoodOrHealth = /food|health|agri/i.test(profile?.industry || '');
  const needsBoardOrFda = profile?.registrationType === 'SEC' || profile?.registrationType === 'CDA' || isFoodOrHealth;

  return [
    {
      key: 'letter-of-intent',
      label: 'Letter of Intent addressed to DOST Regional Director / PSTD',
      stage: 'TNA',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'tna-form-01',
      label: 'Accomplished DOST TNA Form 01 & Attachment A (Enterprise Profile)',
      stage: 'TNA',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'tna-form-04',
      label: 'On-Site TNA Form 4 (Scope of Assessment & PSTO Validation)',
      stage: 'TNA',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'project-proposal',
      label: 'Full-Blown DOST SETUP Project Proposal (5 Aspects + Profit, Employment & Community Impact)',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'business-registration',
      label: 'DTI, SEC, or CDA Certificate of Registration',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'bir-registration',
      label: 'BIR Certificate of Registration (Form 2303)',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'lgu-permit',
      label: 'Valid LGU Business Permit (Mayor’s Permit)',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'historical-fs-3yr',
      label: 'Past 3 Years Historical Financial Statements (CPA-signed + notarized)',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'projected-fs-5yr',
      label: '5-Year Projected Financial Statements & Refund Plan',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'supplier-quotes-3',
      label: 'Three (3) Competitive Supplier Quotations & Technical Specs',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'waste-disposal-plan',
      label: 'Waste Disposal System & Environmental Compliance Plan',
      stage: 'Proposal',
      required: true,
      status: 'missing',
      updatedAt: now
    },
    {
      key: 'board-res-or-fda',
      label: 'Board Resolution (SEC/CDA) and/or FDA-LTO Clearance (Food/Health)',
      stage: 'MOA',
      required: needsBoardOrFda,
      status: needsBoardOrFda ? 'missing' : 'not-applicable',
      updatedAt: now
    }
  ];
}

export function createEmptyRtecScorecard(): RtecScorecard {
  return {
    technicalScore: 0,
    financialScore: 0,
    marketScore: 0,
    technicalNotes: '',
    financialNotes: '',
    marketNotes: '',
    recommendation: 'pending'
  };
}

export const SERVICE_TRACKS: Record<ServiceTrack, { label: string; destination: string }> = {
  'setup-ifund': { label: 'SETUP iFund', destination: 'DOST PSTO / SETUP' },
  'patent-ip': { label: 'Patent/IP', destination: 'DOST-TAPI IPRAP' },
  'lab-testing': { label: 'Lab Testing', destination: 'RSTL / OneLab' },
  training: { label: 'Training', destination: 'PSTO Training' },
  packaging: { label: 'Packaging', destination: 'DOST-ITDI' },
  consultancy: { label: 'Consultancy', destination: 'MPEX / CAPE' },
  'onestore-digital': { label: 'oneStore.ph', destination: 'oneStore.ph' }
};

const TRACK_BY_NEED: Record<AssistanceNeedType, ServiceTrack> = {
  equipment: 'setup-ifund',
  'lab-testing': 'lab-testing',
  packaging: 'packaging',
  'training-food-safety': 'training',
  consultancy: 'consultancy',
  'patent-ip': 'patent-ip',
  'digital-tools': 'onestore-digital'
};

export function selectedServiceTracks(needs?: readonly AssistanceNeedType[]): ServiceTrack[] {
  return [...new Set((needs ?? []).filter((need) => Object.hasOwn(TRACK_BY_NEED, need)).map((need) => TRACK_BY_NEED[need]))];
}

export function inferServiceTrack(needs?: readonly AssistanceNeedType[]): ServiceTrack {
  if (needs?.includes('equipment')) return 'setup-ifund';
  return selectedServiceTracks(needs)[0] ?? 'setup-ifund';
}

export function applicationTrack(app: Pick<SetupApplication, 'serviceTrack'>): ServiceTrack {
  return app.serviceTrack ?? 'setup-ifund';
}

const SERVICE_REQUIREMENTS: Record<Exclude<ServiceTrack, 'setup-ifund'>, readonly (readonly [string, string, boolean?])[]> = {
  'patent-ip': [
    ['ip-disclosure', 'IP / Invention Disclosure Form (IPDF / IDF)'],
    ['ip-description', 'Technical Description & Drawings / Brand Mark'],
    ['ip-identity', 'DTI / SEC / CDA or Valid ID'],
    ['ip-assignment', 'Deed of Assignment / Co-ownership', false]
  ],
  'lab-testing': [
    ['lab-request', 'RSTL / OneLab Test Request Form'],
    ['lab-sample', 'Product Sample Details & Target Parameters'],
    ['lab-fee', 'Lab Fee / Subsidy Reference']
  ],
  training: [
    ['training-request', 'Training Request / Registration Form'],
    ['training-participants', 'Participant / FSCO List'],
    ['business-registration', 'Business Registration', false]
  ],
  packaging: [
    ['letter-of-intent', 'Letter of Intent'],
    ['business-registration', 'DTI / SEC / BMBE Registration'],
    ['packaging-sample', 'Product Profile & Current Packaging Sample']
  ],
  consultancy: [
    ['consultancy-request', 'Letter of Request'],
    ['consultancy-registration', 'DTI / SEC & Mayor’s Permit'],
    ['consultancy-profile', 'Current Workflow / Farm Profile']
  ],
  'onestore-digital': [
    ['onestore-onboarding', 'Merchant Onboarding Form'],
    ['onestore-identity', 'DTI / SEC & Valid ID'],
    ['onestore-products', 'Product Photos & Pricing Sheet']
  ]
};

export function createChecklistForTrack(track: ServiceTrack, profile: BusinessProfile | null): SetupDocumentItem[] {
  if (track === 'setup-ifund') return createDefaultSetupChecklist(profile);
  const now = new Date().toISOString();
  return SERVICE_REQUIREMENTS[track].map(([key, label, required = true]) => ({
    key, label, required, stage: 'TNA', status: 'missing', updatedAt: now
  }));
}

export const SERVICE_STAGE_LABELS: Partial<Record<SetupStage, string>> = {
  intake: 'Received',
  tna: 'Service review',
  documents: 'Evidence review',
  approval: 'Referred to receiving team',
  monitoring: 'Service fulfilled',
  returned: 'Needs information',
  disapproved: 'Closed / redirected'
};

export function applicationStageLabel(app: Pick<SetupApplication, 'serviceTrack' | 'stage'>, stage = app.stage): string {
  return applicationTrack(app) === 'setup-ifund' ? ALL_STAGE_LABELS[stage] : (SERVICE_STAGE_LABELS[stage] ?? stage);
}

export function checklistProgress(documents: readonly SetupDocumentItem[]): {
  verified: number;
  submitted: number;
  totalRequired: number;
  percentReady: number;
} {
  const required = documents.filter((d) => d.required && d.status !== 'not-applicable');
  const verified = required.filter((d) => d.status === 'verified').length;
  const submitted = required.filter((d) => d.status === 'submitted' || d.status === 'verified').length;
  const totalRequired = required.length || 1;
  return {
    verified,
    submitted,
    totalRequired: required.length,
    percentReady: Math.round((submitted / totalRequired) * 100)
  };
}

export function buildRulesScreeningBrief(
  app: Pick<SetupApplication, 'requestedAmount' | 'documents' | 'industry' | 'proposal' | 'hardCopySubmitted' | 'refundMonths'>,
  profile: BusinessProfile | null,
  assessment: AssessmentRecord | null,
  recs: readonly TechnologyRecommendation[]
): AiScreeningBrief {
  const eligibility = evaluateSetupEligibility(profile);
  const refund = estimateSetupRefund(
    app.requestedAmount,
    profile?.annualRevenueRange,
    assessment?.answers.guided?.counterpartEquityReady,
    app.refundMonths === 60 ? 60 : 36
  );
  const guided = assessment?.answers.guided;
  const missingRequirements = app.documents
    .filter((d) => d.required && d.status === 'missing')
    .map((d) => d.label);

  const riskFlags: string[] = [];
  const suggestedConditions: string[] = [];

  // Technical score (0–100)
  let technicalScore = 76;
  if (!guided) technicalScore -= 15;
  if (guided && /no mains power|unreliable|not verified/i.test(guided.availablePower)) {
    technicalScore -= 12;
    riskFlags.push(`Electrical readiness concern: ${guided.availablePower}.`);
    suggestedConditions.push('Verify single-phase/3-phase power load during PSTO site inspection.');
  }
  if (guided && /limited space|not yet confirmed|no physical setup/i.test(guided.workspace)) {
    technicalScore -= 8;
    riskFlags.push(`Workspace constraint: ${guided.workspace}.`);
  }
  if (guided?.wasteDisposalReady === 'needs-plan') {
    technicalScore -= 8;
    riskFlags.push('Waste disposal / environmental compliance plan is not yet in place.');
    suggestedConditions.push('Submit facility waste disposal plan before RTEC endorsement.');
  }
  if (recs.some((r) => (r.feasibility?.warnings?.length ?? 0) > 0)) {
    suggestedConditions.push('Address equipment utility and flood-elevation warnings from TNA matching.');
  }
  if (app.proposal?.technicalAspect?.trim()) {
    technicalScore += 4;
  } else {
    riskFlags.push('Full-blown SETUP Project Proposal (Profit, Employment & Community Impact) has not been drafted yet.');
    suggestedConditions.push('Complete the AI-guided SETUP Project Proposal before RTEC deliberation.');
  }

  // Financial score (0–100)
  let financialScore = 78;
  if (refund.repaymentRisk === 'high') {
    financialScore -= 24;
    riskFlags.push(refund.riskNote);
    suggestedConditions.push('Require working-capital proof and updated 5-year cash flow projections.');
  } else if (refund.repaymentRisk === 'moderate') {
    financialScore -= 10;
    riskFlags.push(refund.riskNote);
  }
  if (profile && (profile.yearsOperating ?? 0) < 3) {
    financialScore -= 14;
    riskFlags.push(`Operating ${profile.yearsOperating || 0} year(s); below standard 3-year SETUP requirement.`);
  }
  if (app.proposal?.financialImpact?.trim()) {
    financialScore += 4;
  }
  const missingFinanceDocs = ['historical-fs-3yr', 'projected-fs-5yr', 'supplier-quotes-3', 'bir-registration'].filter((k) =>
    app.documents.some((d) => d.key === k && d.status === 'missing')
  );
  if (missingFinanceDocs.length) {
    financialScore -= missingFinanceDocs.length * 5;
    suggestedConditions.push('Verify BIR Form 2303, 3-year historical FS, 5-year projections, and 3 competitive quotations.');
  }

  // Market & Supply score (0–100)
  let marketScore = 76;
  if (guided?.rawMaterialSupply === 'constrained') {
    marketScore -= 20;
    riskFlags.push('Raw material supply reported as constrained — risk of under-utilized machinery.');
    suggestedConditions.push('Document supplier backup contracts for raw materials.');
  } else if (guided?.rawMaterialSupply === 'seasonal') {
    marketScore -= 6;
    riskFlags.push('Seasonal raw material supply; align monthly refund capacity across lean months.');
  }
  if (/food/i.test(app.industry) && profile?.hasFdaLto !== 'yes') {
    marketScore -= 6;
    suggestedConditions.push('Coordinate FDA-LTO and RSTL nutrition/microbiological testing.');
  }
  if (app.proposal?.employmentImpact?.trim() && app.proposal?.communityImpact?.trim()) {
    marketScore += 5;
  }
  if (!app.hardCopySubmitted) {
    riskFlags.push('Physical hard-copy requirements have not yet been marked received at PSTO.');
    suggestedConditions.push('Confirm hard-copy dossier at PSTO before endorsing to the Regional Office.');
  }

  technicalScore = Math.max(25, Math.min(96, technicalScore));
  financialScore = Math.max(25, Math.min(96, financialScore));
  marketScore = Math.max(25, Math.min(96, marketScore));
  const overallScore = Math.round((technicalScore + financialScore + marketScore) / 3);

  let suggestedAction: AiScreeningBrief['suggestedAction'] = 'endorse';
  if (eligibility.status === 'alternative-program') {
    suggestedAction = 'alternative-program';
  } else if (missingRequirements.length > 0 || overallScore < 75 || refund.repaymentRisk === 'high' || !app.hardCopySubmitted) {
    suggestedAction = 'revise';
  }

  const uploadedCount = app.documents.filter((d) => Boolean(d.fileUrl)).length;
  const summary =
    suggestedAction === 'endorse'
      ? `Pre-screening score ${overallScore}/100 (${uploadedCount} proof file(s) uploaded, proposal complete). Ready for RTEC endorsement (${refund.approvalTier}).`
      : suggestedAction === 'alternative-program'
        ? `Pre-screening recommends complementary DOST support (${eligibility.recommendedPrograms[0] || 'MPEX/RSTL'}) before SETUP equipment funding.`
        : `Pre-screening score ${overallScore}/100: ${missingRequirements.length} missing requirement(s) and ${riskFlags.length} risk flag(s) to resolve before Regional Office endorsement.`;

  return {
    mode: 'rules-fallback',
    generatedAt: new Date().toISOString(),
    overallScore,
    suggestedAction,
    technicalScore,
    financialScore,
    marketScore,
    technicalNotes: `Power: ${guided?.availablePower || 'not verified'}; Space: ${guided?.workspace || 'not verified'}; Top intervention: ${recs[0]?.title || 'TBD'}; Uploaded proofs: ${uploadedCount}.`,
    financialNotes: `Requested ₱${refund.requestedAmount.toLocaleString('en-PH')} (${refund.approvalTier}, est. ₱${refund.monthlyRefund36.toLocaleString('en-PH')}/mo × ${refund.termMonths} mos, risk: ${refund.repaymentRisk}).`,
    marketNotes: `Raw material supply: ${guided?.rawMaterialSupply || 'unspecified'}; FDA-LTO: ${profile?.hasFdaLto || 'unspecified'}; Proposal impact documented: ${app.proposal?.communityImpact ? 'Yes' : 'No'}.`,
    missingRequirements,
    riskFlags,
    suggestedConditions: suggestedConditions.length
      ? suggestedConditions
      : ['Proceed to RTEC deliberation and confirm MOA/PDC readiness.'],
    summary
  };
}

export function buildDefaultProposalQuestions(
  app: Pick<SetupApplication, 'businessName' | 'industry' | 'requestedAmount'>,
  profile: BusinessProfile | null,
  assessment: AssessmentRecord | null,
  recs: readonly TechnologyRecommendation[]
): ProposalQuestion[] {
  const product = assessment?.answers.guided?.product || profile?.description || app.industry;
  const topTech = recs[0]?.title || 'upgraded production equipment';
  const bottleneck = assessment?.answers.guided?.bottleneck || 'manual production delays and outsourcing costs';

  return [
    {
      id: 'q-profit',
      pillar: 'profit',
      question: `How much will adopting "${topTech}" save or add to ${app.businessName}'s monthly income?`,
      hint: 'Example: stop outsourcing parts to Manila, cut spoilage by 30%, or increase monthly orders from 40 to 120 batches.',
      answer: ''
    },
    {
      id: 'q-employment',
      pillar: 'employment',
      question: 'How many new local jobs or staff roles will this upgrade create or sustain?',
      hint: 'Example: hire 2 machine operators and 1 packaging assistant from our municipality.',
      answer: ''
    },
    {
      id: 'q-community',
      pillar: 'community',
      question: `How will local farmers, suppliers, or nearby buyers benefit as ${app.businessName} expands ${product}?`,
      hint: 'Example: buy more mangoes/raw materials from local growers or serve local shops without Manila shipping delays.',
      answer: ''
    },
    {
      id: 'q-market',
      pillar: 'market',
      question: 'Who are your confirmed or target buyers, and how will you sell the higher output?',
      hint: 'Example: provincial grocery stores, motorcycle dealers, online orders, or institutional buyers.',
      answer: ''
    },
    {
      id: 'q-operations',
      pillar: 'operations',
      question: `How will your daily workflow change to solve "${bottleneck}" once the equipment is installed?`,
      hint: 'Describe power supply (220V/3-phase), dedicated space, and who will operate and maintain the unit.',
      answer: ''
    },
    {
      id: 'q-waste',
      pillar: 'operations',
      question: 'How will you properly handle scrap, wastewater, or packaging waste from increased production?',
      hint: 'Example: compost fruit peels, segregate acrylic/metal scrap for recyclers, maintain sanitation drainage.',
      answer: ''
    }
  ];
}

export function compileFallbackProposal(
  app: Pick<
    SetupApplication,
    'businessName' | 'industry' | 'requestedAmount' | 'refundMonths' | 'graceMonths' | 'approvalTier' | 'canvassingShortlist'
  >,
  profile: BusinessProfile | null,
  assessment: AssessmentRecord | null,
  questions: readonly ProposalQuestion[]
): SetupProposal {
  const answerOf = (pillar: ProposalQuestion['pillar'], idPrefix?: string) =>
    questions.find((q) => (idPrefix ? q.id === idPrefix : q.pillar === pillar))?.answer?.trim() || '';

  const product = assessment?.answers.guided?.product?.trim() || app.industry;
  const bottleneck = assessment?.answers.guided?.bottleneck?.trim() || 'manual production bottlenecks';
  const profitAns = answerOf('profit', 'q-profit') || 'Expected to increase batch throughput, reduce outsourcing/spoilage, and grow net profit margin.';
  const employAns = answerOf('employment', 'q-employment') || `Retain current ${profile?.employeeCount || 1} staff and add local operators as production scales.`;
  const commAns = answerOf('community', 'q-community') || 'Strengthens local provincial sourcing and provides reliable local supply without Manila lead times.';
  const marketAns = answerOf('market', 'q-market') || 'Serves established provincial retail and institutional customers with improved quality consistency.';
  const opsAns = answerOf('operations', 'q-operations') || `Upgrades existing workflow (${assessment?.answers.guided?.process || app.industry}) with verified site power and workspace.`;
  const wasteAns = answerOf('operations', 'q-waste') || 'Implements segregated solid waste handling, sanitation protocols, and LGU-compliant disposal.';

  const termMonths = app.refundMonths || 36;
  const graceMonths = app.graceMonths || 12;
  const monthly = Math.round(app.requestedAmount / termMonths);
  const pinnedList = app.canvassingShortlist ?? [];
  const equipmentLines = pinnedList.length
    ? pinnedList
        .map((s, idx) => {
          const price =
            s.pricePhp.min !== null
              ? `₱${s.pricePhp.min.toLocaleString('en-PH')}`
              : 'Quote required (confirm via 3 written bids)';
          return `${idx + 1}. ${s.supplier} — ${s.model} (${s.category}; ${price}; Specs: ${s.specs})`;
        })
        .join('\n')
    : `1. Proposed primary production equipment for ${product} — confirm final specs & 3 written quotations during TNA Form 4.`;

  const projectTitle = `Technology Upgrading of ${app.businessName}’s ${product} Production Line under DOST SETUP 4.0`;
  const objectives = [
    `General Objective: Upgrade ${app.businessName}’s production capability to resolve "${bottleneck}" and improve competitiveness.`,
    `Specific Objectives: (1) Acquire and commission verified production equipment aligned with site power and capacity; (2) Improve output consistency and reduce waste/spoilage; (3) Sustain operations and fulfill 100% of the ${termMonths}-month 0% interest DOST SETUP refund schedule.`
  ].join('\n');
  const technicalWithDevices = `${opsAns}\n\nResearched & Canvassed Equipment Leads:\n${equipmentLines}`;
  const scheduleOfActivities =
    'Month 1–2: PSTO TNA validation, 3 competitive supplier quotations & RTEC review.\nMonth 3: MOA signing, PDC issuance & equipment procurement.\nMonth 4–5: Provincial freight delivery, installation, test-running & operator training.\nMonth 6+: Full commercial operation & DOST PSTO quarterly monitoring.';
  const proponentCounterpart =
    'MSME Counterpart (Cash & In-Kind): Equipment freight/delivery & site installation, dedicated workshop space & electrical line prep, comprehensive equipment insurance, local permits, and initial raw-material working capital.';
  const lineItemBudget = [
    `DOST SETUP Capital Outlay (Equipment Acquisition Requested): ₱${app.requestedAmount.toLocaleString('en-PH')}`,
    pinnedList.length
      ? `Reference Canvassed Models: ${pinnedList.map((s) => `${s.supplier} ${s.model}`).join('; ')} (final award subject to 3 written quotations).`
      : 'Itemized equipment costs to be finalized from 3 competitive written supplier quotations.',
    proponentCounterpart
  ].join('\n');
  const repaymentScheme = `0% interest SETUP Innovation Fund assistance of ₱${app.requestedAmount.toLocaleString('en-PH')} (${app.approvalTier} tier), payable in ${termMonths} equal monthly Post-Dated Checks (PDCs) of ~₱${monthly.toLocaleString('en-PH')}/month starting after the ${graceMonths}-month grace period.`;

  return {
    questions: questions.map((q) => ({ ...q })),
    projectTitle,
    objectives,
    executiveSummary: `${app.businessName} (${app.industry}) requests ₱${app.requestedAmount.toLocaleString('en-PH')} under DOST SETUP 4.0 (${app.approvalTier} tier) to resolve "${bottleneck}", repayable at 0% interest over ${termMonths} monthly PDCs (~₱${monthly.toLocaleString('en-PH')}/mo) after a ${graceMonths}-month grace period.`,
    technicalAspect: technicalWithDevices,
    scheduleOfActivities,
    marketingAspect: marketAns,
    managementAspect: `Managed by ${profile?.ownerName || 'the business owner'} at ${profile?.address || 'the declared business site'} with ${profile?.employeeCount || 1} personnel and ${profile?.yearsOperating || 0} year(s) of commercial track record (${profile?.registrationType || 'registration in progress'}).`,
    financialImpact: `${profitAns} Estimated monthly refund of ₱${monthly.toLocaleString('en-PH')} (0% interest × ${termMonths} mos) backed by MSME counterpart working capital and equipment insurance.`,
    proponentCounterpart,
    lineItemBudget,
    repaymentScheme,
    employmentImpact: employAns,
    communityImpact: commAns,
    wasteDisposalPlan: wasteAns,
    generatedMode: 'rules-fallback',
    updatedAt: new Date().toISOString()
  };
}

export function classifyInquiryDepartment(question: string): InquiryRouting {
  const q = question.toLowerCase();

  if (/\b(ph|shelf[- ]?life|microb|lab|rstl|onelab|test|testing|nutrition|moisture|calibrat|water analysis)\b/.test(q)) {
    return {
      category: 'RSTL / OneLab Laboratory Testing',
      targetOffice: 'DOST-MIMAROPA Regional Standards and Testing Laboratory (RSTL) / OneLab',
      serviceFeeNote: 'Standard lab testing fees apply per parameter (subsidies available via PSTO GIA / YFC endorsements).',
      actionLabel: 'Browse RSTL & testing labs',
      actionRoute: '/directory'
    };
  }
  if (/\b(patent|ipophil|trademark|copyright|intellectual property|utility model)\b/.test(q)) {
    return {
      category: 'IP & Patenting Redirection',
      targetOffice: 'DOST-TAPI (Technology Application and Promotion Institute) / ITSO Partner',
      serviceFeeNote: 'Handled via referral pathway outside MatchPath SETUP forms; DOST-TAPI offers IP filing assistance for Filipino innovators.',
      actionLabel: 'View DOST offices & partners',
      actionRoute: '/directory'
    };
  }
  if (/\b(research|thesis|r&d|rdlead|baliksiyensya|academic|grant-in-aid|gia)\b/.test(q)) {
    return {
      category: 'Research & R&D Redirection',
      targetOffice: 'DOST Regional R&D Unit / PCIEERD / PCAARRD / SUC Partner',
      serviceFeeNote: 'Academic & R&D inquiries are redirected outside the MSME SETUP pipeline to DOST R&D councils and state universities.',
      actionLabel: 'Browse research institutions',
      actionRoute: '/directory'
    };
  }
  if (/\b(packag|label|pouch|fda|lto|bfad|itdi)\b/.test(q)) {
    return {
      category: 'Packaging, Labeling & FDA Readiness',
      targetOffice: 'DOST-MIMAROPA Packaging Unit & DOST-ITDI',
      serviceFeeNote: 'Design consultation is free; packaging execution and nutrition testing can be bundled under SETUP.',
      actionLabel: 'Check Packaging & ITDI contacts',
      actionRoute: '/directory'
    };
  }
  if (/\b(pos|point of sale|training|seminar|cgmp|workshop|mpex|cape|consultancy)\b/.test(q)) {
    return {
      category: 'Technical Training & Productivity Consultancy',
      targetOffice: 'DOST PSTO Training Unit / MPEX / CAPE',
      serviceFeeNote: 'TNA, MPEX/CAPE consultancy, and select cGMP/productivity trainings are provided free or subsidized by DOST.',
      actionLabel: 'Explore MPEX, CAPE & trainings',
      actionRoute: '/directory'
    };
  }
  return {
    category: 'DOST SETUP 4.0 & Provincial Technical Assistance',
    targetOffice: 'DOST Provincial Science and Technology Office (PSTO) → Regional Office',
    serviceFeeNote: 'TNA and advisory are free; SETUP iFund (up to ₱5M) is 0% interest, refundable over 36–60 months via PDCs.',
    actionLabel: 'Open SETUP Application',
    actionRoute: '/msme/setup-application'
  };
}

const KNOWN_PROVINCES = [
  'Oriental Mindoro',
  'Occidental Mindoro',
  'Marinduque',
  'Romblon',
  'Palawan',
  'Metro Manila',
  'Batangas',
  'Laguna',
  'Cavite',
  'Quezon',
  'Rizal'
];

export function extractProvince(address?: string): string {
  const raw = (address ?? '').trim();
  if (!raw) return 'MIMAROPA';
  const hit = KNOWN_PROVINCES.find((p) => raw.toLowerCase().includes(p.toLowerCase()));
  if (hit) return hit;
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const last = parts[parts.length - 1];
    if (/mimaropa|region|philippines/i.test(last) && parts.length >= 3) {
      return parts[parts.length - 2];
    }
    return last;
  }
  return parts[0] || 'MIMAROPA';
}

export type CaseQueueBucket = 'needs-review' | 'waiting-msme' | 'ready-endorsement' | 'completed';
export type CaseDetailTab = 'overview' | 'evidence' | 'rtec' | 'history';

export type CaseActionSummary = {
  bucket: CaseQueueBucket;
  blocker: string;
  blockers: string[];
  primaryActionLabel: string;
  targetTab: CaseDetailTab;
  unverifiedSubmittedCount: number;
  missingRequiredCount: number;
  readyForEndorsement: boolean;
};

export function computeCaseNextAction(app: SetupApplication): CaseActionSummary {
  if (applicationTrack(app) === 'setup-ifund') return summarizeSetupAction(app);
  const counts = checklistProgress(app.documents);
  const missingRequiredCount = counts.totalRequired - counts.submitted;
  const unverifiedSubmittedCount = counts.submitted - counts.verified;
  const done = app.stage === 'monitoring' || app.stage === 'disapproved';
  const referred = app.stage === 'approval';
  const returned = app.stage === 'returned';
  const waiting = returned && (app.returnDetails?.nextActor ?? 'MSME') === 'MSME';
  const readyForEndorsement = !done && !referred && !returned && missingRequiredCount === 0 && unverifiedSubmittedCount === 0;
  const blocker = done || referred
    ? applicationStageLabel(app)
    : returned
      ? 'Waiting on ' + (app.returnDetails?.nextActor ?? 'MSME') + ' · ' + (app.returnDetails?.correctionNeeded ?? 'More information requested')
      : unverifiedSubmittedCount
        ? 'Review ' + unverifiedSubmittedCount + ' submitted requirements'
        : missingRequiredCount
          ? missingRequiredCount + ' required items missing'
          : 'Evidence reviewed · ready for service referral';
  return {
    bucket: done ? 'completed' : waiting ? 'waiting-msme' : readyForEndorsement ? 'ready-endorsement' : 'needs-review',
    blocker,
    blockers: readyForEndorsement || done ? [] : [blocker],
    primaryActionLabel: readyForEndorsement ? 'Review referral' : unverifiedSubmittedCount && !done && !referred ? 'Review evidence' : 'Review service case',
    targetTab: unverifiedSubmittedCount && !done && !referred ? 'evidence' : 'rtec',
    unverifiedSubmittedCount, missingRequiredCount, readyForEndorsement
  };
}

export const summarizeCaseAction = computeCaseNextAction;

function summarizeSetupAction(app: SetupApplication): CaseActionSummary {
  const requiredDocs = (app.documents ?? []).filter((d) => d.required && d.status !== 'not-applicable');
  const unverifiedSubmittedCount = requiredDocs.filter((d) => d.status === 'submitted').length;
  const missingRequiredCount = requiredDocs.filter((d) => d.status === 'missing').length;
  const rtecAvg = Math.round(
    ((app.rtec?.technicalScore ?? 0) + (app.rtec?.financialScore ?? 0) + (app.rtec?.marketScore ?? 0)) / 3
  );

  if (app.stage === 'monitoring' || app.stage === 'disapproved') {
    return {
      bucket: 'completed',
      blocker: app.stage === 'monitoring' ? 'Active implementation & monitoring' : 'Closed / routed elsewhere',
      blockers: [],
      primaryActionLabel: 'Inspect record',
      targetTab: 'overview',
      unverifiedSubmittedCount,
      missingRequiredCount,
      readyForEndorsement: false
    };
  }

  if (app.stage === 'returned') {
    const actor = app.returnDetails?.nextActor ?? 'MSME';
    const detail = app.returnDetails?.correctionNeeded
      ? `Returned to ${actor}: ${app.returnDetails.correctionNeeded}`
      : `Returned — waiting on ${actor} corrections`;
    return {
      bucket: 'waiting-msme',
      blocker: detail,
      blockers: [detail],
      primaryActionLabel: 'Review return notes',
      targetTab: 'rtec',
      unverifiedSubmittedCount,
      missingRequiredCount,
      readyForEndorsement: false
    };
  }

  const blockers: string[] = [];
  if (unverifiedSubmittedCount > 0) {
    blockers.push(`Verify ${unverifiedSubmittedCount} document${unverifiedSubmittedCount === 1 ? '' : 's'}`);
  }
  if (missingRequiredCount > 0) {
    blockers.push(`${missingRequiredCount} required doc${missingRequiredCount === 1 ? '' : 's'} missing`);
  }
  if (!app.hardCopySubmitted && (app.stage === 'rtec' || app.stage === 'documents' || app.stage === 'approval')) {
    blockers.push('Record PSTO hard-copy receipt');
  }
  if (app.stage === 'rtec' && rtecAvg < 75 && blockers.length === 0) {
    blockers.push(rtecAvg === 0 ? 'Complete RTEC 3-pillar scoring' : `RTEC score ${rtecAvg}/100 below 75 benchmark`);
  }

  // Ready for endorsement: all required docs verified + physical dossier logged at PSTO
  const readyForEndorsement =
    (app.stage === 'rtec' || app.stage === 'documents') &&
    unverifiedSubmittedCount === 0 &&
    missingRequiredCount === 0 &&
    Boolean(app.hardCopySubmitted);

  if (readyForEndorsement) {
    return {
      bucket: 'ready-endorsement',
      blocker: rtecAvg >= 75 ? 'Cleared — ready for RD / NPMO endorsement' : 'Evidence cleared — finalize RTEC score & endorse',
      blockers: [],
      primaryActionLabel: 'Submit for endorsement',
      targetTab: 'rtec',
      unverifiedSubmittedCount,
      missingRequiredCount,
      readyForEndorsement: true
    };
  }

  // Waiting on MSME: early/packaging stages with missing docs and nothing waiting on staff verification
  if (
    (app.stage === 'intake' || app.stage === 'tna' || app.stage === 'documents') &&
    unverifiedSubmittedCount === 0 &&
    missingRequiredCount > 0
  ) {
    return {
      bucket: 'waiting-msme',
      blocker: blockers.join(' · '),
      blockers,
      primaryActionLabel: 'Inspect missing evidence',
      targetTab: 'evidence',
      unverifiedSubmittedCount,
      missingRequiredCount,
      readyForEndorsement: false
    };
  }

  // Needs staff review
  let primaryActionLabel: string;
  let targetTab: CaseDetailTab;
  if (unverifiedSubmittedCount > 0) {
    primaryActionLabel = `Verify ${unverifiedSubmittedCount} document${unverifiedSubmittedCount === 1 ? '' : 's'}`;
    targetTab = 'evidence';
  } else if (!app.hardCopySubmitted && app.stage === 'rtec') {
    primaryActionLabel = 'Record PSTO receipt';
    targetTab = 'rtec';
  } else if (app.stage === 'approval' || app.stage === 'moa-pdc') {
    primaryActionLabel = app.stage === 'approval' ? 'Record MOA & PDCs' : 'Confirm monitoring';
    targetTab = 'rtec';
  } else if (app.stage === 'rtec') {
    primaryActionLabel = 'Complete RTEC review';
    targetTab = 'rtec';
  } else {
    primaryActionLabel = 'Screen intake & evidence';
    targetTab = 'evidence';
  }

  return {
    bucket: 'needs-review',
    blocker: blockers.length ? blockers.join(' · ') : `Stage: ${ALL_STAGE_LABELS[app.stage] || app.stage}`,
    blockers,
    primaryActionLabel,
    targetTab,
    unverifiedSubmittedCount,
    missingRequiredCount,
    readyForEndorsement: false
  };
}
