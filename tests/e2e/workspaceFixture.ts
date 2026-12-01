import type { Page } from '@playwright/test';

type Role = 'msme' | 'dost' | 'admin' | 'expert';
type Scenario = 'normal' | 'empty' | 'error';

export async function useWorkspaceFixture(
  page: Page,
  role: Role,
  scenario: Scenario = 'normal',
  waitForData = false,
  trainingOnly = false
): Promise<void> {
  const roleAccount = { uid: 'fixture-user', fullName: 'Test Member', organization: 'Demo Organization', email: 'member@example.test', role, status: 'active' };
  const business = { id: 'business-1', businessName: 'Morning Harvest', ownerName: 'Test Member', industry: 'Food Processing', employeeCount: 9, address: 'Calapan', email: 'farm@example.test', annualRevenueRange: 'Below ₱300,000' };
  const assessment = { id: 'assessment-1', businessName: business.businessName, industry: business.industry, overallScore: 65, answers: { digitalMaturity: 2, budgetRange: 'medium', connectivity: 'reliable', productionChallenges: ['quality'], guided: { version: 1, product: 'Dried mango',
    process: 'Slice, dry and pack in batches', bottleneck: 'Drying consistency', equipment: 'Sun-drying racks',
    capacity: {amount: 12, unit: 'kg', period: 'Batch'}, budgetPhp: 42000, availablePower: 'Standard outlet available',
    workspace: 'Shared workspace', environmentalConditions: ['High humidity'], followUps: [] } } };
  const match = { id: 'match-1', assessmentId: assessment.id, title: 'Cabinet dryer', category: 'Food processing', priority: 'High', estimatedCost: '₱20,000–₱45,000', fitScore: 88, reviewStatus: 'pending', reasons: ['Consistent drying'], benefits: ['Less product waste'], description: 'Control the drying temperature.', feasibility: { budget: 'within', infrastructure: 'Check power and space', skills: 'Train operators', maintenance: 'Clean trays after use', warnings: ['Verify the electrical supply'] } };
  const expertCase = { id: 'case-1', title: 'Drying process consultation', businessName: business.businessName, category: 'Food processing', status: 'pending', notes: '', description: 'Check current drying practices.', expertUid: roleAccount.uid };
  const classification = {
    status: 'classified',
    businessSector: 'Food processing',
    primaryDomain: 'Processing and preservation',
    secondaryDomains: ['Packaging and labeling'],
    observedGap: 'Drying consistency',
    interventionType: 'Equipment or process upgrade',
    candidatePrograms: [
      { program: 'DOST SETUP 4.0 / TNA', reason: 'Aligned with priority sector upgrading.', source: 'DOST-MIMAROPA SETUP 4.0 Guidelines' },
      { program: 'DOST-MIMAROPA RSTL / OneLab', reason: 'Moisture and shelf-life lab testing.', source: 'DOST-MIMAROPA RSTL & OneLab' }
    ],
    referralTier: 'Regional',
    referralReason: 'Multi-domain food drying and lab testing review.',
    evidence: ['Business activity aligns with Food processing.', 'Workflow mentions drying consistency.'],
    explanation: 'Business activity is Food processing; primary technical domain is Processing and preservation.'
  };
  const scopedDryer = {
    id: 'binzap-fdt-10',
    kind: 'equipment',
    supplier: 'BINZAP / Birman Industrial Equipment',
    model: 'FDT-10',
    category: 'Food drying',
    domains: ['Processing and preservation'],
    keywords: ['dry', 'mango'],
    base: 'Quezon City, NCR',
    pricePhp: { min: null, max: null, basis: 'quote_required' },
    specs: '10 trays; 220 V / 60 Hz; 1 kW.',
    delivery: 'Pickup, courier and cargo options published. MIMAROPA freight unconfirmed.',
    warrantyAndSupport: 'Written warranty and island field service unpublished.',
    documentedProvincialCoverage: true,
    publishedWarranty: false,
    sources: ['https://www.binzap.com/dehydrator'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads',
    matchScore: 86,
    technicalFitScore: 66,
    coverageScore: 20,
    fitReasons: ['Matches primary technical domain (Processing and preservation).'],
    unknowns: ['Current price requires a written supplier quotation.', 'MIMAROPA / island freight must be confirmed in writing.']
  };
  const rstlService = {
    id: 'dost-mimaropa-rstl',
    kind: 'service',
    supplier: 'DOST-MIMAROPA RSTL / OneLab',
    model: 'Food microbiology and physico-chemical testing',
    category: 'Laboratory testing referral',
    domains: ['Lab testing and quality'],
    keywords: ['moisture', 'lab'],
    base: 'Puerto Princesa, Palawan',
    pricePhp: { min: null, max: null, basis: 'current_fee_to_confirm' },
    specs: 'Historical fees: ₱400 moisture, ₱550 aerobic plate count per sample.',
    delivery: 'Sample drop-off or OneLab referral.',
    warrantyAndSupport: 'Equipment warranty does not apply.',
    documentedProvincialCoverage: true,
    publishedWarranty: false,
    sources: ['https://region4b.dost.gov.ph/rstl/'],
    checkedAt: '2026-12-01',
    sourceMode: 'verified-starter-leads',
    matchScore: 72,
    technicalFitScore: 52,
    coverageScore: 20,
    fitReasons: ['Regional MIMAROPA lab referral.'],
    unknowns: ['Current laboratory test fee schedule must be confirmed with RSTL/OneLab.']
  };
  const fixtureScreening = {
    mode: 'rules-fallback', generatedAt: '2026-11-30T11:00:00Z', overallScore: 79, suggestedAction: 'revise',
    technicalScore: 82, financialScore: 76, marketScore: 79, technicalNotes: 'Verify outlet.', financialNotes: '',
    marketNotes: '', missingRequirements: ['Supplier quotations'], riskFlags: [], suggestedConditions: [],
    summary: 'Pre-screening complete.'
  };
  const setupApplication = {
    aiScreening: fixtureScreening,
    screening: { revision: 1, status: 'complete' },
    id: 'app-1',
    ownerUid: 'fixture-user',
    businessName: business.businessName,
    industry: business.industry,
    assessmentId: assessment.id,
    ...(trainingOnly ? { serviceTrack: 'training' } : {}),
    requestedAmount: trainingOnly ? 0 : 85000,
    approvalTier: 'Regional Director',
    stage: trainingOnly ? 'intake' : 'rtec',
    programTrack: trainingOnly ? 'PSTO Training' : 'SETUP 4.0 iFund',
    classification,
    canvassingShortlist: [scopedDryer],
    documents: [
      { key: 'letter-of-intent', label: 'Letter of Intent addressed to DOST Regional Director / PSTD', stage: 'TNA', required: true, status: 'verified', reference: 'LOI-01' },
      { key: 'tna-form-01', label: 'Accomplished DOST TNA Form 01 & Attachment A (Enterprise Profile)', stage: 'TNA', required: true, status: 'submitted', reference: 'TNA-01' },
      { key: 'supplier-quotes-3', label: 'Three (3) Competitive Supplier Quotations & Technical Specs', stage: 'Proposal', required: true, status: 'missing' }
    ],
    rtec: { technicalScore: 0, financialScore: 0, marketScore: 0, technicalNotes: '', financialNotes: '', marketNotes: '', recommendation: 'pending' },
    graceMonths: 12,
    refundMonths: 36,
    stageHistory: [{ stage: 'rtec', actorUid: 'user-dost', actorName: 'DOST Officer', note: 'Queued for RTEC evaluation.', at: '2026-11-30T10:00:00Z' }],
    createdAt: '2026-11-30T09:00:00Z',
    updatedAt: '2026-11-30T10:00:00Z'
  };
  const caseAnalytics = {
    applicationId: setupApplication.id,
    businessName: setupApplication.businessName,
    stage: setupApplication.stage,
    classification,
    technicalFeasibility: {
      status: 'needs-verification',
      score: 75,
      summary: 'Viable pending on-site utility verification.',
      checks: [{ label: 'Electrical power check', status: 'pass', detail: 'Recorded power: Standard outlet available.' }]
    },
    supplierCoverage: {
      status: 'needs-verification',
      score: 45,
      summary: '1 equipment lead pinned; confirm written quote, freight, and warranty terms.',
      checks: [{ label: 'Canvassing shortlist (3 equipment leads)', status: 'warn', detail: '1 of 3 recommended equipment leads pinned.' }]
    },
    documentReadiness: {
      status: 'needs-verification',
      score: 58,
      summary: '1/3 verified · 1 missing · hard copy pending.',
      checks: [{ label: 'Formal 3 supplier quotations (checklist)', status: 'missing', detail: 'Formal written quotations not yet uploaded.' }]
    },
    updatedAt: setupApplication.updatedAt
  };
  const marketScopeResponse = {
    classification,
    equipmentShortlist: scenario === 'empty' ? [] : [scopedDryer],
    materialsShortlist: [],
    serviceReferrals: scenario === 'empty' ? [] : [rstlService],
    historicalCases: scenario === 'empty'
      ? []
      : [
          {
            id: 'hist-mimaropa-dried-fruit',
            title: 'Provincial Dried Fruit & Root-Crop Processor (Cabinet Dryer + Sealer)',
            province: 'Romblon / Oriental Mindoro',
            businessSector: 'Food processing',
            primaryDomain: 'Processing and preservation',
            setupPhase: 'SETUP Phase 1',
            intervention: 'Mechanical Cabinet Dryer + Commercial Vacuum Sealer + RSTL testing',
            observedOutcome: 'Eliminated rainy-season spoilage and stabilized moisture below 15%.',
            keyLesson: 'Verify 220V circuit capacity during on-site TNA.',
            programTrack: 'SETUP 4.0 iFund + RSTL / OneLab',
            sourceNote: 'DOST-MIMAROPA Food Processing Reference Case'
          }
        ],
    impactEstimate: scenario === 'empty'
      ? undefined
      : {
          requestedAmount: 85000,
          refundMonths: 36,
          monthlyRefund: 2361,
          graceMonths: 12,
          monthlyBenefitAssumption: 3500,
          indicativePaybackMonths: 25,
          threeYearNetCashflow: 41000,
          estimatedOutputLiftRange: 'Indicative 20%–40% spoilage reduction & faster batch drying turnaround',
          repaymentRisk: 'low',
          caveat: 'Indicative estimate only — confirm in 5-year FS before RTEC.'
        },
    researchBrief: scenario === 'empty'
      ? undefined
      : {
          headline: 'How mechanical cabinet food dryer supports Dried mango & your DOST SETUP proposal',
          howItHelpsBusiness: ['Controls drying temperature and airflow to prevent rain spoilage.'],
          proposalPoints: ['Quantify spoilage reduction and 0% interest SETUP payback after 1-year grace period.'],
          webResearchLinks: [{ label: 'Web search: mechanical cabinet food dryer suppliers & PHP pricing', url: 'https://www.google.com/search?q=cabinet+dryer+Philippines', note: 'Compare live supplier models.' }]
        },
    sourceMode: 'verified-starter-leads',
    checkedAt: '2026-12-01',
    totalEvaluated: 9,
    searchQuerySummary: 'mechanical cabinet food dryer · MIMAROPA · Standard outlet available'
  };
  const decisionAnalytics = {
    generatedAt: '2026-12-01T12:00:00Z',
    totalApplications: scenario === 'empty' ? 0 : 1,
    eligibleBeneficiariesCount: scenario === 'empty' ? 0 : 1,
    conditionalBeneficiariesCount: 0,
    cases: scenario === 'empty' ? [] : [caseAnalytics],
    commonGaps: scenario === 'empty' ? [] : [{ domain: 'Processing and preservation', count: 1, percent: 100 }],
    topSectors: scenario === 'empty' ? [] : [{ sector: 'Food processing', count: 1, percent: 100 }],
    sectorCounts: scenario === 'empty' ? {} : { 'Food processing': 1 },
    domainCounts: scenario === 'empty' ? {} : { 'Processing and preservation': 1 },
    referralTierCounts: scenario === 'empty' ? {} : { Regional: 1 },
    stageCounts: scenario === 'empty' ? {} : { rtec: 1 }
  };
  const notificationsPayload = {
    notifications: scenario === 'empty'
      ? []
      : [
          {
            id: 'notif-1',
            ownerUid: 'fixture-user',
            kind: 'program-match',
            title: 'Matched program: DOST-MIMAROPA SETUP 4.0 Q1 Batch Window',
            message: 'Your Food processing profile matches the open SETUP 4.0 batch window.',
            programTrack: 'SETUP 4.0 iFund',
            actionRoute: '/msme/setup-application',
            actionLabel: 'Review SETUP application',
            read: false,
            createdAt: '2026-12-01T08:00:00Z'
          }
        ],
    programCalls: scenario === 'empty'
      ? []
      : [
          {
            id: 'call-1',
            title: 'DOST-MIMAROPA SETUP 4.0 Q1 Batch Window',
            programTrack: 'SETUP 4.0 iFund',
            targetSectors: ['Food processing'],
            targetDomains: ['Processing and preservation'],
            minYearsOperating: 3,
            deadline: '2027-02-28',
            summary: 'Open intake for priority-sector MSMEs seeking equipment upgrading.',
            publishedBy: 'Jose Reyes (PSTO-Romblon)',
            publishedAt: '2026-12-01T08:00:00Z'
          }
        ]
  };
  const summary = {
    businessCount: 1,
    assessmentCount: 1,
    recommendationCount: 1,
    pendingReviews: 1,
    approvedReviews: 0,
    caseCount: 1,
    openCases: 1,
    applicationCount: 1,
    rtecQueueCount: 1,
    moaApprovedCount: 0,
    averageScore: 65,
    industries: { 'Food Processing': 1 },
    setupPipeline: {
      totalRequestedPhp: 95000,
      totalApprovedPhp: 0,
      hardCopyReceivedCount: 0,
      returnedCount: 0,
      verifiedDocsCount: 0,
      totalRequiredDocsCount: 3,
      byStage: { rtec: 1 },
      byProvince: { Romblon: 1 }
    }
  };

  function service(result: unknown) {
    if (scenario === 'error') return 'async () => { throw new Error("The fixture workspace is unavailable."); }';
    const wait = waitForData ? 'await new Promise((resolve) => { window.addEventListener("matchpath-fixture-ready", resolve, { once: true }); });' : '';
    return 'async () => { ' + wait + ' return ' + JSON.stringify(result) + '; }';
  }

  const data = <T,>(value: T) => scenario === 'empty' ? [] : [value];
  const modules = {
    apiClient:
      'export const auth = { currentUser: { uid: "fixture-user", email: "member@example.test", getIdToken: async () => "fixture-id-token" }, authStateReady: async () => {} }; export class ApiError extends Error {}; export const apiRequest = async () => ({}); export const setSession = () => {}; export const clearSession = () => {}; export const getCachedProfile = () => null; export const getSessionToken = () => "fixture-id-token";',
    authService: [
      'const profile = ' + JSON.stringify(roleAccount),
      'export const getCurrentProfile = async () => profile',
      'export const getUserProfile = async () => profile',
      'export const logoutUser = async () => {}',
      'export const loginUser = async () => profile',
      'export const resetPassword = async () => {}',
      'export const registerUser = async () => profile'
    ].join(';\n'),
    workspaceService: [
      'export const asError = (error) => error.message',
      'export const getBusinessProfile = ' + service(scenario === 'empty' ? null : business),
      'export const getMyAssessments = ' + (scenario === 'normal'
        ? 'async () => [{ ...' + JSON.stringify(assessment) + ', answers: window.fixtureSubmittedAssessment ?? ' + JSON.stringify(assessment.answers) + ' }]'
        : service(data(assessment))),
      'export const getMyRecommendations = ' + service(data(match)),
      'export const getReportSummary = ' + service(summary),
      'export const getExpertCases = async () => (' + JSON.stringify(data(expertCase)) + ').map((entry) => ({ ...entry, updatedAt: new Date("2026-11-30T03:00:00Z") }))',
      'export const getMyCases = ' + service(data({ ...expertCase, updatedAt: '2026-11-30T03:00:00Z' })),
      'export const updateExpertCase = async () => {}',
      'export const getExpertCaseContext = async (caseId) => ({ caseId, businessProfile: ' + JSON.stringify(business) + ', latestAssessment: ' + JSON.stringify(assessment) + ', setupApplication: { id: "app-1", stage: "rtec", province: "Romblon", requestedAmount: 95000, programTrack: "SETUP 4.0 iFund", classification: ' + JSON.stringify(classification) + ', canvassingShortlist: ' + JSON.stringify(setupApplication.canvassingShortlist) + ', uploadedDocuments: ' + JSON.stringify(setupApplication.documents.filter((d) => d.status !== 'missing')) + ', proposalSummary: "Mechanical cabinet drying upgrade." } })',
      'export const submitAssessment = async (answers) => { window.fixtureSubmittedAssessment = answers; return "assessment-1"; }',
      'export const saveBusinessProfile = async () => {}',
      'export const uploadProfileDocumentProof = async (docKey, file) => ({ ...' + JSON.stringify(business) + ', profileDocuments: { [docKey]: { fileName: file.fileName, fileUrl: "/api/uploads/profile-sample.pdf", fileMime: file.mimeType, fileSize: 1200, uploadedAt: "2026-12-01T12:00:00Z" } } })',
      'export const generateTechnologyMatches = ' + service(data(match)),
      'export const getMyApplications = ' + service(data(setupApplication)),
      'export const createSetupApplication = ' + service(setupApplication),
      'export const updateApplicationDocument = async (_id, docKey, status, ref) => ({ ...' + JSON.stringify(setupApplication) + ', documents: ' + JSON.stringify(setupApplication.documents) + '.map((d) => d.key === docKey ? { ...d, status, reference: ref } : d) })',
      'export const uploadApplicationDocumentProof = async (_id, docKey, file) => ({ ...' + JSON.stringify(setupApplication) + ', documents: ' + JSON.stringify(setupApplication.documents) + '.map((d) => d.key === docKey ? { ...d, status: "submitted", fileName: file.fileName, fileUrl: "/api/uploads/sample.pdf" } : d) })',
      'export const fetchProposalQuestions = async () => ({ mode: "rules-fallback", questions: [{ id: "q-profit", pillar: "profit", question: "How will this grow profit?", hint: "", answer: "" }] })',
      'export const draftApplicationProposal = async (_id, questions) => ({ proposal: { questions, executiveSummary: "Drafted proposal summary.", technicalAspect: "Tech", marketingAspect: "Market", managementAspect: "Mgmt", financialImpact: "Profit +25%", employmentImpact: "2 new jobs", communityImpact: "Local suppliers", wasteDisposalPlan: "Segregated", generatedMode: "rules-fallback" }, application: ' + JSON.stringify(setupApplication) + ' })',
      'export const saveApplicationProposal = async (_id, proposal) => ({ ...' + JSON.stringify(setupApplication) + ', proposal })',
      'export const attachProposalPdfToChecklist = async () => ({ fileName: "DOST-SETUP-Form-001-Morning-Harvest.pdf", application: ' + JSON.stringify(setupApplication) + ' })',
      'export const fetchMarketScope = ' + service(marketScopeResponse),
      'export const saveApplicationShortlist = async (_id, suppliers) => ({ ...' + JSON.stringify(setupApplication) + ', canvassingShortlist: suppliers })',
      'export const getMyNotifications = ' + service(notificationsPayload),
      'export const markNotificationRead = async (id) => ({ ...' + JSON.stringify(notificationsPayload.notifications[0] ?? { id: 'notif-1', read: true }) + ', id, read: true })'
    ].join(';\n'),
    staffService: [
      'export const listBusinesses = ' + service(scenario === 'empty' ? [] : [business, { ...business, id: 'business-2', businessName: 'Workshop Two', employeeCount: 15 }]),
      'export const listAssessments = ' + service(data(assessment)),
      'export const listRecommendations = ' + service(data(match)),
      'export const listCases = ' + service(data(expertCase)),
      'export const listUsersByRole = ' + service(data(roleAccount)),
      'export const reviewRecommendation = async () => {}',
      'export const updateUserAccess = async () => {}',
      'export const resetUserPassword = async () => {}',
      'export const createCase = async () => {}',
      'export const listApplicationReferrals = async () => ({ referrals: [], recipients: [{ uid: "receiver-1", fullName: "Training Coordinator", organization: "PSTO" }] })',
      'export const sendApplicationReferral = async (applicationId, input) => ({ id: "referral-1", applicationId, expertUid: input.recipientUid, category: input.pathway, status: "pending" })',
      'export const listStaffApplications = ' + service(data(setupApplication)),
      'export const verifyApplicationDocument = async (_id, docKey, status, ref, hardCopyReceived) => ({ ...' + JSON.stringify(setupApplication) + ', documents: ' + JSON.stringify(setupApplication.documents) + '.map((d) => d.key === docKey ? { ...d, status, reference: ref, ...(typeof hardCopyReceived === "boolean" ? { hardCopyReceived, hardCopyReceivedAt: hardCopyReceived ? "2026-12-01T12:00:00Z" : undefined } : {}), ...(status === "verified" ? { verifiedAt: "2026-12-01T12:00:00Z", verifiedBy: "Test Member" } : {}) } : d) })',
      'export const runApplicationAiScreening = async () => { const brief = { mode: "rules-fallback", generatedAt: "2026-11-30T11:00:00Z", overallScore: 79, suggestedAction: "revise", technicalScore: 82, financialScore: 76, marketScore: 79, technicalNotes: "Verify 220V outlet.", financialNotes: "36-mo refund feasible.", marketNotes: "Good demand.", missingRequirements: ["Three (3) Competitive Supplier Quotations & Technical Specs"], riskFlags: ["Confirm working capital"], suggestedConditions: ["Submit 3 supplier quotes"], summary: "Pre-screening score 79/100; 1 missing requirement." }; return { brief, application: { ...' + JSON.stringify(setupApplication) + ', aiScreening: brief } }; }',
      'export const advanceApplicationStage = async (_id, patch) => ({ ...' + JSON.stringify(setupApplication) + ', ...patch, rtec: { ...' + JSON.stringify(setupApplication.rtec) + ', ...(patch.rtec || {}) } })',
      'export const overrideApplicationClassification = async (_id, patch) => ({ ...' + JSON.stringify(setupApplication) + ', classification: { ...' + JSON.stringify(classification) + ', ...patch, status: "staff-overridden", staffOverride: { overriddenBy: "Test Member", reason: patch.reason, at: "2026-12-01T12:00:00Z" } } })',
      'export const getGrantDecisionAnalytics = ' + service(decisionAnalytics),
      'export const sendDostDecisionChat = async () => ({ reply: "Verify 220V circuit load for BINZAP FDT-10 and coordinate with DOST-MIMAROPA RSTL for moisture testing. Advisory only — DOST officers decide.", mode: "rules-fallback", suggestedQuestions: ["For this dried-mango processor with humid conditions and unreliable power, which shortlisted dryer remains plausible?"], citations: [{ label: "SETUP Case: Morning Harvest (rtec)", kind: "record" }, { label: "DOST Directory: RSTL", kind: "reference" }], caseAnalytics: ' + JSON.stringify(caseAnalytics) + ' })',
      'export const listProgramCalls = ' + service(notificationsPayload.programCalls),
      'export const previewProgramCallAudience = async (input) => ({ matchedCount: 1, appliedFilters: [input.targetSectors.length ? "Sector: " + input.targetSectors.join(", ") : "Sector: All priority sectors", input.targetDomains.length ? "Domain: " + input.targetDomains.join(", ") : "Domain: All technical domains", "Min years operating: " + (input.minYearsOperating || 0) + "+"], matchedBusinesses: [{ ownerUid: "user-1", businessName: "Morning Harvest", sector: "Food processing", domain: "Processing and preservation", yearsOperating: 4 }] })',
      'export const publishProgramCall = async (input) => ({ call: { id: "call-new", ...input, publishedBy: "Test Member", publishedAt: "2026-12-01T12:00:00Z" }, matchedCount: 1 })',
      'export const getVerifiedSupplierRatings = async () => ({ "binzap-fdt-10": { leadId: "binzap-fdt-10", rating: 4, verifiedBy: "Dr. Elena Cruz", roleLabel: "MinSU Food Lab", note: "220V 1kW suitable for provincial lines.", verifiedAt: "2026-12-01T08:00:00Z" } })',
      'export const saveVerifiedSupplierRating = async (leadId, input) => ({ leadId, rating: input.rating, verifiedBy: "Test Member", roleLabel: "DOST Personnel", note: input.note, verifiedAt: "2026-12-01T12:00:00Z" })'
    ].join(';\n'),
    knowledgeService: [
      'export const listDirectory = ' + service(data({ id: 'directory-1', name: 'Processing Lab', organization: 'Demo State University', location: 'Mindoro', type: 'institution', verified: true, expertise: ['Drying', 'Product quality'], contact: 'lab@example.test' })),
      'export const listKnowledge = ' + service([]),
      'export const askAssistant = ' + service({ mode: 'deepseek', grounded: true, answer: 'Verify the dryer capacity before purchase. [1]', sources: [{ title: 'Food processing guide', source: 'Demo reference', excerpt: 'Measure the batch volume before selecting equipment.' }] }),
      'export const addKnowledge = async () => {}',
      'export const addDirectoryEntry = async () => {}'
    ].join(';\n')
  };
  await page.route(/\/src\/services\/(apiClient|authService|workspaceService|staffService|knowledgeService)\.ts(?:\?|$)/, async (route) => {
    const file = new URL(route.request().url()).pathname.split('/').at(-1)?.replace('.ts', '') as keyof typeof modules;
    await route.fulfill({ contentType: 'application/javascript', body: modules[file] });
  });
}
