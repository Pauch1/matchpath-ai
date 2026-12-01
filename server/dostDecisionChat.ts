import { estimateSetupRefund } from '../src/services/dostWorkflow.ts';
import {
  classifyMsmeConcern,
  evaluateCaseReadiness,
  formatLeadPrice,
  matchHistoricalCases,
  scopeMarketLeads
} from '../src/services/marketScoping.ts';
import type {
  AssessmentRecord,
  BusinessProfile,
  CaseDecisionAnalytics,
  DecisionChatCitation,
  DecisionChatMessage,
  DecisionChatResponse,
  DirectoryEntry,
  KnowledgeDoc,
  SetupApplication,
  TechnologyRecommendation
} from '../src/types/workspace';

const PROVIDER_URL = 'https://api.deepseek.com/chat/completions';

type Fetch = typeof globalThis.fetch;

export type DecisionChatConfig = {
  application: SetupApplication | null;
  profile: BusinessProfile | null;
  assessment: AssessmentRecord | null;
  recommendations: readonly TechnologyRecommendation[];
  directory: readonly DirectoryEntry[];
  knowledgeBase: readonly KnowledgeDoc[];
  messages: readonly DecisionChatMessage[];
  apiKey?: string;
  model?: string;
  fetcher?: Fetch;
};

export function buildDemoOfficerQuestions(
  application: SetupApplication | null,
  analytics: CaseDecisionAnalytics | null
): string[] {
  const domain = analytics?.classification.primaryDomain ?? 'Processing and preservation';
  const sector = analytics?.classification.businessSector ?? application?.industry ?? 'Food processing';

  const qDryer =
    domain === 'Metals and fabrication'
      ? `For this ${sector.toLowerCase()} business, which shortlisted fabrication unit fits their power and work area, and what technical specs should we confirm before comparing quotes?`
      : 'For this dried-mango processor with humid conditions and unreliable power, which shortlisted dryer remains plausible, and what power and throughput evidence should we request before comparing quotes?';

  const qSupplier =
    domain === 'Metals and fabrication'
      ? 'For this signage business, which pinned suppliers can deliver and service the correct machine in the applicant’s province? Show the evidence for material fit, freight, and warranty, and identify what still needs confirmation.'
      : 'Which pinned suppliers can deliver and service the recommended equipment in the applicant’s province? Show the evidence for technical fit, freight, and warranty, and identify what still needs confirmation.';

  const qReadiness =
    'What documents or technical checks are still missing before RTEC review, and which DOST office, expert, or lab should help next? Cite the case records and the program guidance.';

  return [qDryer, qSupplier, qReadiness];
}

function buildCitations(
  application: SetupApplication | null,
  directory: readonly DirectoryEntry[],
  knowledgeBase: readonly KnowledgeDoc[],
  analytics: CaseDecisionAnalytics | null
): DecisionChatCitation[] {
  const citations: DecisionChatCitation[] = [];

  if (application) {
    citations.push({
      label: `SETUP Case: ${application.businessName} (Phase ${application.setupPhase ?? 1} · ${application.stage})`,
      kind: 'record'
    });
    for (const doc of application.documents) {
      if (doc.fileUrl) {
        citations.push({
          label: `Proof: ${doc.label} (${doc.fileName || doc.status})`,
          kind: 'proof',
          url: doc.fileUrl
        });
      }
    }
  }

  const domain = (analytics?.classification.primaryDomain ?? '').toLowerCase();
  const matchedDir = directory.filter((entry) => {
    const blob = `${entry.name} ${entry.department ?? ''} ${entry.expertise.join(' ')}`.toLowerCase();
    if (domain.includes('processing') || domain.includes('lab') || domain.includes('packaging')) {
      return /(rstl|food|dryer|packaging|mpex|setup)/i.test(blob);
    }
    if (domain.includes('metal') || domain.includes('wood')) {
      return /(laser|cnc|industrial|mpex|setup)/i.test(blob);
    }
    return /(setup|mpex|rstl)/i.test(blob);
  });

  for (const entry of matchedDir.slice(0, 3)) {
    citations.push({
      label: `DOST Directory: ${entry.name} (${entry.province || entry.location})`,
      kind: 'reference'
    });
  }

  for (const kb of knowledgeBase.slice(0, 2)) {
    citations.push({
      label: `DOST Guidance: ${kb.title}`,
      kind: 'reference'
    });
  }

  if (analytics?.classification) {
    const matchedHistory = matchHistoricalCases({ classification: analytics.classification });
    if (matchedHistory[0]) {
      citations.push({
        label: `Historical Reference: ${matchedHistory[0].title} (${matchedHistory[0].province})`,
        kind: 'reference'
      });
    }
  }

  return citations;
}

function buildRulesDecisionReply(input: {
  question: string;
  application: SetupApplication | null;
  profile: BusinessProfile | null;
  assessment: AssessmentRecord | null;
  recommendations: readonly TechnologyRecommendation[];
  directory: readonly DirectoryEntry[];
  analytics: CaseDecisionAnalytics | null;
}): string {
  const { question, application, profile, assessment, recommendations, directory, analytics } = input;
  const q = question.toLowerCase();

  if (!application || !analytics) {
    return [
      'No specific SETUP application is selected yet. Select an MSME case on the left so I can evaluate its classification, 3-dimension readiness, pinned canvassing leads, and uploaded proofs.',
      'Advisory notice: MatchPath AI provides cited decision support only; official endorsements and approvals remain with DOST personnel.'
    ].join('\n\n');
  }

  const cls = analytics.classification;
  const g = assessment?.answers?.guided;
  const pinned = (application.canvassingShortlist ?? []).filter((s) => s.kind === 'equipment');
  const scoped = scopeMarketLeads({ profile, assessment, classification: cls });
  const activeLeads = pinned.length ? pinned : scoped.equipmentShortlist.slice(0, 3);
  const missingDocs = application.documents.filter((d) => d.required && d.status === 'missing');
  const submittedDocs = application.documents.filter((d) => d.status === 'submitted');
  const verifiedDocs = application.documents.filter((d) => d.status === 'verified');
  const refund = estimateSetupRefund(
    application.requestedAmount,
    profile?.annualRevenueRange,
    g?.counterpartEquityReady,
    application.refundMonths === 60 ? 60 : 36
  );

  const recommendedExperts = directory
    .filter((d) => {
      const blob = `${d.name} ${d.department ?? ''} ${d.expertise.join(' ')}`.toLowerCase();
      if (cls.primaryDomain === 'Metals and fabrication' || cls.primaryDomain === 'Woodworking') {
        return /(industrial|laser|cnc|mpex|setup)/i.test(blob);
      }
      return /(rstl|food|minsu|packaging|mpex|setup)/i.test(blob);
    })
    .slice(0, 3)
    .map((d) => `${d.name} (${d.officeLevel || 'DOST'} · ${d.province || d.location})`);

  // Intent 1: Dryer / Technical fit / Electrical load / Power / Throughput
  if (/(dryer|power|humid|throughput|plausible|technical|load|voltage|spec|site tna)/i.test(q)) {
    const lines: string[] = [
      `**Technical Fit Assessment — ${application.businessName}**`,
      `• **Classification:** ${cls.businessSector} (Sector) · ${cls.primaryDomain} (Domain) · Observed gap: ${cls.observedGap}`,
      `• **Site Constraints Recorded:** Power = ${g?.availablePower || 'Not yet recorded'}; Workspace = ${g?.workspace || 'Not yet recorded'}; Conditions = ${(g?.environmentalConditions ?? []).join(', ') || 'None recorded'}; Capacity = ${g?.capacity ? `${g.capacity.amount} ${g.capacity.unit}/${g.capacity.period}` : 'Unconfirmed'}.`,
      '**Shortlisted Equipment Plausibility:**',
      ...activeLeads.map(
        (lead) =>
          `• **${lead.supplier} — ${lead.model}** (${formatLeadPrice(lead.pricePhp)} · Checked ${lead.checkedAt}): ${lead.specs} ${lead.unknowns.length ? `Still to confirm: ${lead.unknowns[0]}` : ''}`
      ),
      '**Evidence to Request Before Comparing Formal Quotes:**',
      '1. Dedicated 220V/60Hz circuit rating & voltage stability measurement (critical before committing to a 6 kW heater vs. a 1 kW unit).',
      '2. Actual wet-load batch weight and target final moisture (<15% for dried fruit) verified via on-site TNA Form 4.',
      '3. Enclosed elevated installation layout protecting electrical controls from rain/humidity plus waste disposal plan.',
      `**Recommended DOST Program & Expert Referral (${cls.referralTier}):** ${cls.candidatePrograms.map((p) => p.program).join('; ')}. Suggested contacts: ${recommendedExperts.join('; ') || 'Local PSTO SETUP Unit'}.`,
      '*Advisory only — official technical endorsement remains with DOST personnel.*'
    ];
    return lines.join('\n');
  }

  // Intent 2: Supplier comparison / Freight / Delivery / Warranty / Signage
  if (/(supplier|quote|deliver|freight|warranty|after-sales|canvass|pinned|signage|machine)/i.test(q)) {
    const lines: string[] = [
      `**Supplier Canvassing & Coverage Comparison — ${application.businessName}**`,
      `• **Canvassing vs. Formal Quotes:** ${pinned.length} equipment lead(s) pinned for canvassing (separate from formal uploaded quotations in checklist item \`supplier-quotes-3\`, currently **${application.documents.find((d) => d.key === 'supplier-quotes-3')?.status ?? 'missing'}**).`,
      '**Supplier Evidence & Unconfirmed Terms:**',
      ...activeLeads.map(
        (lead) =>
          `• **${lead.supplier} (${lead.model})** · Base: ${lead.base} · Price: ${formatLeadPrice(lead.pricePhp)} · Delivery: ${lead.delivery} · Warranty/Support: ${lead.warrantyAndSupport} · Unknowns: ${lead.unknowns.join(' ') || 'None flagged.'}`
      ),
      scoped.serviceReferrals.length
        ? `• **Service Referral (Excluded from 3-Equipment Quote Count):** ${scoped.serviceReferrals[0].supplier} — ${scoped.serviceReferrals[0].model} (${scoped.serviceReferrals[0].specs})`
        : '',
      '**Action Before RTEC Endorsement:** Require written supplier quotations confirming landed MIMAROPA freight/RoRo charges, commissioning responsibility, spare-parts turnaround, and written warranty duration (remembering equipment repairs belong to the supplier, not DOST).',
      '*Advisory only — DOST personnel verify all formal supplier quotations.*'
    ].filter(Boolean);
    return lines.join('\n');
  }

  // Intent 3: Review readiness / Missing docs / RTEC / Next DOST office/expert/lab
  if (/(missing|doc|rtec|readiness|ready|office|expert|lab|endorse|approve|checklist|next)/i.test(q)) {
    const lines: string[] = [
      `**RTEC Review Readiness & Next DOST Referral — ${application.businessName}**`,
      `• **3-Dimension Readiness:** Technical Feasibility **${analytics.technicalFeasibility.score}%** (${analytics.technicalFeasibility.status}) · Supplier Coverage **${analytics.supplierCoverage.score}%** (${analytics.supplierCoverage.status}) · Document Readiness **${analytics.documentReadiness.score}%** (${analytics.documentReadiness.status}).`,
      `• **Documentary Status:** ${verifiedDocs.length} verified, ${submittedDocs.length} submitted (awaiting staff verification), **${missingDocs.length} missing**. Physical hard copy at PSTO: **${application.hardCopySubmitted ? 'Received' : 'Pending (required before Regional Office endorsement)'}**.`,
      missingDocs.length
        ? `• **Missing Required Documents:** ${missingDocs.map((d) => `${d.label} (${d.stage})`).join('; ')}.`
        : '• **Missing Required Documents:** None — all required checklist items are submitted or verified.',
      submittedDocs.length
        ? `• **Submitted / Needs Staff Verification:** ${submittedDocs.map((d) => `${d.label}${d.fileName ? ` [${d.fileName}]` : ''}`).join('; ')}.`
        : '',
      `• **SETUP Project Proposal:** ${application.proposal?.executiveSummary ? 'Drafted and available for RTEC inspection.' : 'Not yet drafted — prompt MSME to complete the 5-aspect proposal.'}`,
      `• **Recommended DOST Office, Expert & Lab (${cls.referralTier} referral tier · ${application.approvalTier} signature tier):** ${recommendedExperts.join('; ') || 'Local PSTO SETUP Unit'}.`,
      `• **Candidate DOST Programs:** ${cls.candidatePrograms.map((p) => `${p.program} (${p.reason})`).join(' | ')}.`,
      '*Advisory only — human DOST / RTEC officers record the official stage and endorsement decision.*'
    ].filter(Boolean);
    return lines.join('\n');
  }

  // Intent 4: Repayment / Financial / Budget / iFund
  if (/(repay|refund|ifund|budget|financial|pdc|default|risk|phase|cost)/i.test(q)) {
    return [
      `**Financial & iFund Refund Screening — ${application.businessName}**`,
      `• **Requested SETUP Assistance:** ₱${application.requestedAmount.toLocaleString('en-PH')} (Phase ${application.setupPhase ?? 1} · ${application.approvalTier} signature tier).`,
      `• **0% Interest Refund Schedule:** Est. ₱${refund.monthlyRefund36.toLocaleString('en-PH')}/month × ${refund.termMonths} PDCs after a ${refund.graceMonths}-month grace period.`,
      `• **Repayment Risk Indicator:** **${refund.repaymentRisk.toUpperCase()}** — ${refund.riskNote}`,
      `• **Evidence to Verify:** 3-year historical FS, 5-year projected FS, BIR Form 2303, and MSME counterpart working capital (${g?.counterpartEquityReady || 'not recorded'}).`,
      '*Advisory only — Finance RTEC evaluator records official financial scoring.*'
    ].join('\n');
  }

  // Default comprehensive case brief aligned to the 3 AIC-R4B-003 outputs
  const topRec = recommendations[0];
  return [
    `**Case Decision Support Brief — ${application.businessName}**`,
    `1. **Suitable Intervention & Classification:** Sector = **${cls.businessSector}**; Domain = **${cls.primaryDomain}**; Intervention = **${cls.interventionType}** addressing "${cls.observedGap}".${topRec ? ` Top matched technology: ${topRec.title} (${topRec.estimatedCost}).` : ''}`,
    `2. **Relevant DOST Expert, Office & Lab (${cls.referralTier} referral):** ${recommendedExperts.join('; ') || 'Local PSTO SETUP Unit'} — ${cls.referralReason}`,
    `3. **Candidate DOST Programs:** ${cls.candidatePrograms.map((p) => `${p.program} (${p.source})`).join('; ')}.`,
    `4. **Live 3-Dimension Readiness:** Technical **${analytics.technicalFeasibility.score}%** · Suppliers **${analytics.supplierCoverage.score}%** (${pinned.length} pinned) · Documents **${analytics.documentReadiness.score}%** (${missingDocs.length} missing, hard copy ${application.hardCopySubmitted ? 'received' : 'pending'}).`,
    '*Advisory only — DOST officers verify case evidence and record official decisions.*'
  ].join('\n');
}

/**
 * Multi-turn interactive decision-support chatbot for DOST & Admin personnel.
 * Grounded strictly in server-retrieved minimum case facts, proof metadata,
 * verified directory entries, and DOST KB references.
 */
export async function runDostDecisionChat(config: DecisionChatConfig): Promise<DecisionChatResponse> {
  const {
    application,
    profile,
    assessment,
    recommendations,
    directory,
    knowledgeBase,
    messages,
    apiKey,
    model = 'deepseek-flash',
    fetcher = globalThis.fetch
  } = config;

  const caseAnalytics = application
    ? evaluateCaseReadiness({ application, profile, assessment })
    : null;
  const suggestedQuestions = buildDemoOfficerQuestions(application, caseAnalytics);
  const citations = buildCitations(application, directory, knowledgeBase, caseAnalytics);

  const lastUserMessage =
    [...messages].reverse().find((m) => m.role === 'user')?.content.trim() ||
    'Summarize case readiness, recommended intervention, expert/lab referral, and evidence gaps.';

  const fallbackReply = buildRulesDecisionReply({
    question: lastUserMessage,
    application,
    profile,
    assessment,
    recommendations,
    directory,
    analytics: caseAnalytics
  });

  if (!apiKey || !application || !caseAnalytics) {
    return {
      reply: fallbackReply,
      mode: 'rules-fallback',
      suggestedQuestions,
      citations,
      caseAnalytics
    };
  }

  // Minimum relevant case context (no owner phone/email/credentials sent to model)
  const classification = application.classification ?? classifyMsmeConcern({ profile, assessment });
  const historicalCases = matchHistoricalCases({ classification });
  const caseContext = {
    caseRecord: {
      businessName: application.businessName,
      setupPhase: application.setupPhase ?? 1,
      stage: application.stage,
      requestedAmountPhp: application.requestedAmount,
      refundMonths: application.refundMonths,
      approvalTier: application.approvalTier,
      hardCopySubmitted: Boolean(application.hardCopySubmitted)
    },
    classification,
    tnaFacts: {
      product: assessment?.answers.guided?.product ?? '',
      process: assessment?.answers.guided?.process ?? '',
      bottleneck: assessment?.answers.guided?.bottleneck ?? '',
      availablePower: assessment?.answers.guided?.availablePower ?? '',
      workspace: assessment?.answers.guided?.workspace ?? '',
      environmentalConditions: assessment?.answers.guided?.environmentalConditions ?? [],
      rawMaterialSupply: assessment?.answers.guided?.rawMaterialSupply ?? 'unrecorded',
      wasteDisposalReady: assessment?.answers.guided?.wasteDisposalReady ?? 'unrecorded',
      counterpartEquityReady: assessment?.answers.guided?.counterpartEquityReady ?? 'unrecorded'
    },
    readinessDimensions: {
      technicalFeasibility: caseAnalytics.technicalFeasibility,
      supplierCoverage: caseAnalytics.supplierCoverage,
      documentReadiness: caseAnalytics.documentReadiness
    },
    canvassingShortlist: (application.canvassingShortlist ?? []).map((s) => ({
      supplier: s.supplier,
      model: s.model,
      kind: s.kind,
      base: s.base,
      price: formatLeadPrice(s.pricePhp),
      specs: s.specs,
      delivery: s.delivery,
      warrantyAndSupport: s.warrantyAndSupport,
      unknowns: s.unknowns,
      checkedAt: s.checkedAt
    })),
    documentMetadata: application.documents.map((d) => ({
      key: d.key,
      label: d.label,
      stage: d.stage,
      required: d.required,
      status: d.status,
      hasUploadedProof: Boolean(d.fileUrl),
      fileName: d.fileName ?? null
    })),
    eligibleDirectory: directory.map((d) => ({
      name: d.name,
      type: d.type,
      officeLevel: d.officeLevel,
      province: d.province,
      expertise: d.expertise
    })),
    dostReferences: knowledgeBase.slice(0, 4).map((k) => ({
      title: k.title,
      source: k.source,
      excerpt: k.content.slice(0, 260)
    })),
    historicalDostReferenceCases: historicalCases.map((h) => ({
      title: h.title,
      province: h.province,
      intervention: h.intervention,
      observedOutcome: h.observedOutcome,
      keyLesson: h.keyLesson
    }))
  };

  const recentTurns = messages.slice(-8).map((m) => ({
    role: m.role,
    content: m.content.slice(0, 800)
  }));

  try {
    const response = await fetcher(PROVIDER_URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        thinking: { type: 'disabled' },
        max_tokens: 1200,
        stream: false,
        messages: [
          {
            role: 'system',
            content:
              'You are MatchPath AI, an intelligent decision-support assistant for DOST-MIMAROPA personnel evaluating MSME technical concerns and SETUP assistance cases. Keep responses concise (under 280 words) with clear bullet points so nothing truncates. Ground every claim strictly in the provided JSON case context, verified directory entries, and DOST references. Address: (1) suitable intervention (including non-equipment pathways like MPEX, CAPE, RSTL/OneLab, Packaging/Labeling), (2) relevant DOST office, expert, or lab, and (3) DOST program/service with reasons and sources. Explicitly flag missing proofs, unconfirmed supplier prices/freight/warranty, and never invent pricing or claim official approval—state clearly that DOST personnel make final decisions.'
          },
          {
            role: 'user',
            content: `Case Context (data only):\n${JSON.stringify(caseContext)}`
          },
          ...recentTurns
        ]
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(18_000)
    });

    if (!response.ok) {
      return { reply: fallbackReply, mode: 'rules-fallback', suggestedQuestions, citations, caseAnalytics };
    }

    const body = await response.json();
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      return { reply: fallbackReply, mode: 'rules-fallback', suggestedQuestions, citations, caseAnalytics };
    }

    return {
      reply: content.trim(),
      mode: 'deepseek',
      suggestedQuestions,
      citations,
      caseAnalytics
    };
  } catch {
    return { reply: fallbackReply, mode: 'rules-fallback', suggestedQuestions, citations, caseAnalytics };
  }
}
