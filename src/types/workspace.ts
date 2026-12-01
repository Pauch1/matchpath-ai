export type ProfileDocumentProof = {
  fileName: string;
  fileUrl: string;
  fileMime: string;
  fileSize: number;
  uploadedAt: string;
};

export type BusinessProfile = {
  ownerUid: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  employeeCount: number;
  yearsOperating: number;
  annualRevenueRange: string;
  description: string;
  technologyUsed: string[];
  filipinoOwned?: boolean;
  registrationType?: 'DTI' | 'SEC' | 'CDA' | 'Unregistered';
  hasLguPermit?: boolean;
  hasFdaLto?: 'yes' | 'in-progress' | 'na';
  priorDostAssistance?: boolean;
  profileDocuments?: Record<string, ProfileDocumentProof>;
  createdAt: unknown;
  updatedAt: unknown;
};

export type AssistanceNeedType =
  | 'equipment'
  | 'lab-testing'
  | 'packaging'
  | 'training-food-safety'
  | 'consultancy'
  | 'patent-ip'
  | 'digital-tools';

export type GuidedAssessment = {
  version: 1;
  assistanceTypes?: AssistanceNeedType[];
  product: string;
  process: string;
  bottleneck: string;
  equipment: string;
  capacity: { amount: number; unit: string; period: string } | null;
  availablePower: string;
  workspace: string;
  environmentalConditions: string[];
  budgetPhp: number | null;
  rawMaterialSupply?: 'stable' | 'seasonal' | 'constrained';
  wasteDisposalReady?: 'compliant' | 'needs-plan' | 'na';
  counterpartEquityReady?: 'yes' | 'partial' | 'no';
  followUps: { id: string; question: string; answer: string; origin: 'question-bank' | 'deepseek' }[];
};

export type AssessmentAnswers = {
  digitalMaturity: number;
  inventoryManagement: string;
  accountingMethod: string;
  onlinePresence: string;
  productionChallenges: string[];
  connectivity: string;
  budgetRange: string;
  goals: string[];
  guided?: GuidedAssessment;
};

export type AssessmentRecord = {
  id?: string;
  ownerUid: string;
  businessName: string;
  industry?: string;
  answers: AssessmentAnswers;
  overallScore: number;
  classification?: TechnicalClassification;
  submittedAt: unknown;
};

export type BudgetFit = 'within' | 'stretch' | 'beyond' | 'unknown';

export type Feasibility = {
  budget: BudgetFit;
  infrastructure: string;
  skills: string;
  maintenance: string;
  warnings: string[];
};

export type SetupRefundEstimate = {
  requestedAmount: number;
  monthlyRefund36: number;
  graceMonths: number;
  termMonths: number;
  approvalTier: 'Regional Director' | 'NPMO / Usec';
  repaymentRisk: 'low' | 'moderate' | 'high';
  riskNote: string;
};

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export type TechnologyRecommendation = {
  id?: string;
  ownerUid: string;
  assessmentId: string;
  techId: string;
  title: string;
  category: string;
  dostProgram?: string;
  description: string;
  benefits: string[];
  reasons: string[];
  priority: 'High' | 'Medium' | 'Low';
  fitScore: number;
  phase: 1 | 2 | 3;
  weeks: number;
  prerequisites: string;
  costMin: number;
  costMax: number;
  estimatedCost: string;
  feasibility: Feasibility;
  setupEstimate?: SetupRefundEstimate;
  reviewStatus: ReviewStatus;
  reviewNote?: string;
  reviewedBy?: string;
  createdAt: unknown;
};

export type SetupStage =
  | 'intake'
  | 'tna'
  | 'documents'
  | 'rtec'
  | 'approval'
  | 'moa-pdc'
  | 'monitoring'
  | 'returned'
  | 'disapproved';

export type ChecklistDocStatus = 'missing' | 'submitted' | 'verified' | 'not-applicable';

export type SetupDocumentItem = {
  key: string;
  label: string;
  stage: 'TNA' | 'Proposal' | 'MOA';
  required: boolean;
  status: ChecklistDocStatus;
  reference?: string;
  fileName?: string;
  fileUrl?: string;
  fileMime?: string;
  fileSize?: number;
  uploadedAt?: string;
  hardCopyReceived?: boolean;
  hardCopyReceivedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  updatedAt?: string;
};

export type ProposalPillar = 'profit' | 'employment' | 'community' | 'operations' | 'market';

export type ProposalQuestion = {
  id: string;
  pillar: ProposalPillar;
  question: string;
  hint: string;
  answer: string;
};

export type SetupProposal = {
  questions: ProposalQuestion[];
  projectTitle?: string;
  objectives?: string;
  executiveSummary: string;
  technicalAspect: string;
  scheduleOfActivities?: string;
  marketingAspect: string;
  managementAspect: string;
  financialImpact: string;
  proponentCounterpart?: string;
  lineItemBudget?: string;
  repaymentScheme?: string;
  employmentImpact: string;
  communityImpact: string;
  wasteDisposalPlan: string;
  generatedMode?: 'deepseek' | 'rules-fallback';
  updatedAt?: string;
};

export type RtecScorecard = {
  technicalScore: number;
  financialScore: number;
  marketScore: number;
  technicalNotes: string;
  financialNotes: string;
  marketNotes: string;
  recommendation: 'pending' | 'endorse' | 'revise' | 'disapprove';
  evaluatedBy?: string;
  evaluatedAt?: string;
};

export type SetupEvidenceFinding = {
  documentKey: string;
  proofUrl: string;
  result: 'matches-type' | 'needs-review' | 'unreadable';
  matchedPage?: number;
};

export type ReferralPathway =
  | 'Technology upgrading'
  | 'Training'
  | 'Technical consultation'
  | 'Laboratory testing'
  | 'IP assistance'
  | 'Packaging'
  | 'oneStore.ph';

export type AutomaticReferral = {
  status: 'screening' | 'needs-classification' | 'waiting-for-agency' | 'waiting-for-account' | 'assigned' | 'closed';
  pathway?: string;
  reason?: string;
  agency?: string;
  recipientName?: string;
};

export type AiScreeningBrief = {
  referralPathway?: ReferralPathway | null;
  referralReason?: string;
  evidenceFindings?: SetupEvidenceFinding[];
  mode: 'deepseek' | 'rules-fallback';
  generatedAt: string;
  overallScore: number;
  suggestedAction: 'endorse' | 'revise' | 'alternative-program' | 'disapprove';
  technicalScore: number;
  financialScore: number;
  marketScore: number;
  technicalNotes: string;
  financialNotes: string;
  marketNotes: string;
  missingRequirements: string[];
  riskFlags: string[];
  suggestedConditions: string[];
  summary: string;
};

export type StageHistoryEntry = {
  stage: SetupStage;
  actorUid: string;
  actorName: string;
  note: string;
  at: string;
};

export type OfficeLevel = 'PSTO' | 'Regional Office' | 'National / NPMO';

export type ReturnInstruction = {
  correctionNeeded: string;
  nextActor: 'MSME' | 'DOST PSTO' | 'Technical Expert';
  returnedAt: string;
  returnedBy: string;
};

export type ServiceTrack = 'setup-ifund' | 'patent-ip' | 'lab-testing' | 'training' | 'packaging' | 'consultancy' | 'onestore-digital';

export type SetupApplication = {
  serviceTrack?: ServiceTrack;
  id: string;
  ownerUid: string;
  businessName: string;
  province?: string;
  industry: string;
  assessmentId: string;
  requestedAmount: number;
  approvedAmount?: number;
  approvalTier: 'Regional Director' | 'NPMO / Usec';
  officeLevel?: OfficeLevel;
  setupPhase?: number;
  stage: SetupStage;
  programTrack: string;
  classification?: TechnicalClassification;
  canvassingShortlist?: ScopedSupplierMatch[];
  documents: SetupDocumentItem[];
  proposal?: SetupProposal;
  hardCopySubmitted?: boolean;
  hardCopySubmittedAt?: string;
  returnDetails?: ReturnInstruction;
  rtec: RtecScorecard;
  aiScreening?: AiScreeningBrief;
  screening?: { revision: number; status: 'queued' | 'complete' | 'failed' };
  moaNumber?: string;
  pdcCount?: number;
  graceMonths: number;
  refundMonths: number;
  stageHistory: StageHistoryEntry[];
  createdAt: string;
  updatedAt: string;
};

export type PathwayStep = {
  phase: 1 | 2 | 3;
  phaseLabel: string;
  title: string;
  detail: string;
  startWeek: number;
  endWeek: number;
};

export type ExpertCase = {
  id?: string;
  businessName: string;
  ownerUid: string;
  expertUid: string;
  applicationId?: string;
  sharedProofUrls?: string[];
  routingSource?: 'automatic';
  routingAgency?: string;
  assessmentId?: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in-progress' | 'resolved';
  notes: string;
  createdBy?: string;
  createdAt: unknown;
  updatedAt: unknown;
};

export type DirectoryType = 'expert' | 'institution' | 'program';

export type DirectoryEntry = {
  id?: string;
  type: DirectoryType;
  name: string;
  organization: string;
  province?: string;
  officeLevel?: 'PSTO' | 'Regional' | 'National' | 'SUC / Partner';
  department?: string;
  expertise: string[];
  location: string;
  contact: string;
  verified: boolean;
  createdAt?: unknown;
};

export type KnowledgeDoc = {
  id?: string;
  title: string;
  source: string;
  content: string;
  createdAt?: unknown;
};

export type InquiryRouting = {
  category: string;
  targetOffice: string;
  serviceFeeNote: string;
  actionLabel: string;
  actionRoute: string;
};

export type AssistantAnswer = {
  mode: 'deepseek' | 'references';
  answer: string;
  grounded: boolean;
  routing?: InquiryRouting;
  sources: { title: string; source: string; excerpt: string }[];
};

export type BusinessSectorLabel =
  | 'Food processing'
  | 'Beverage manufacturing'
  | 'Crop and livestock production'
  | 'Fisheries and aquaculture'
  | 'Wood products and furniture'
  | 'Fabricated metals and machinery'
  | 'Gifts and crafts'
  | 'ICT and electronics'
  | 'Health and pharmaceuticals'
  | 'Other regional priority'
  | 'Needs classification';

export type TechnicalDomainLabel =
  | 'Processing and preservation'
  | 'Packaging and labeling'
  | 'Woodworking'
  | 'Metals and fabrication'
  | 'Digital operations'
  | 'Lab testing and quality'
  | 'Intellectual property'
  | 'Utilities and resource efficiency'
  | 'Needs classification';

export type InterventionType =
  | 'Equipment or process upgrade'
  | 'Skills or productivity support'
  | 'Laboratory testing'
  | 'Packaging support'
  | 'Specialist assessment';

export type ReferralTier = 'PSTO' | 'Cross-Province' | 'Regional' | 'National';

export type CandidateProgramRoute = {
  program: string;
  reason: string;
  source: string;
};

export type TechnicalClassification = {
  status: 'classified' | 'needs-classification' | 'staff-overridden';
  businessSector: BusinessSectorLabel;
  primaryDomain: TechnicalDomainLabel;
  secondaryDomains: TechnicalDomainLabel[];
  observedGap: string;
  interventionType: InterventionType;
  candidatePrograms: CandidateProgramRoute[];
  referralTier: ReferralTier;
  referralReason: string;
  evidence: string[];
  explanation: string;
  staffOverride?: {
    overriddenBy: string;
    reason: string;
    at: string;
  };
};

export type SourcingLeadPrice = {
  min: number | null;
  max: number | null;
  basis: string;
};

export type VerifiedSupplierRating = {
  leadId: string;
  rating: number;
  verifiedBy: string;
  roleLabel: string;
  note: string;
  verifiedAt: string;
};

export type SourcingLead = {
  id: string;
  kind: 'equipment' | 'material' | 'service';
  supplier: string;
  model: string;
  category: string;
  domains: TechnicalDomainLabel[];
  keywords: string[];
  base: string;
  pricePhp: SourcingLeadPrice;
  specs: string;
  delivery: string;
  warrantyAndSupport: string;
  documentedProvincialCoverage: boolean;
  publishedWarranty: boolean;
  sources: string[];
  checkedAt: string;
  sourceMode?: 'live-search' | 'verified-starter-leads';
  verifiedRating?: VerifiedSupplierRating | null;
};

export type HistoricalDostCase = {
  id: string;
  title: string;
  province: string;
  businessSector: BusinessSectorLabel;
  primaryDomain: TechnicalDomainLabel;
  setupPhase: string;
  intervention: string;
  observedOutcome: string;
  keyLesson: string;
  programTrack: string;
  sourceNote: string;
};

export type BusinessImpactEstimate = {
  requestedAmount: number;
  refundMonths: 36 | 60;
  monthlyRefund: number;
  graceMonths: number;
  monthlyBenefitAssumption: number;
  indicativePaybackMonths: number | null;
  threeYearNetCashflow: number;
  estimatedOutputLiftRange: string;
  repaymentRisk: 'low' | 'moderate' | 'high';
  caveat: string;
};

export type ProgramCallAudiencePreview = {
  matchedCount: number;
  appliedFilters: string[];
  matchedBusinesses: {
    ownerUid: string;
    businessName: string;
    sector: BusinessSectorLabel;
    domain: TechnicalDomainLabel;
    yearsOperating: number;
  }[];
};

export type AssistanceProgramCall = {
  id: string;
  title: string;
  programTrack: string;
  targetSectors: BusinessSectorLabel[];
  targetDomains: TechnicalDomainLabel[];
  minYearsOperating: number;
  deadline: string;
  summary: string;
  publishedBy: string;
  publishedAt: string;
};

export type MsmeNotification = {
  id: string;
  ownerUid: string;
  kind: 'program-match' | 'stage-update' | 'review-update';
  title: string;
  message: string;
  programTrack?: string;
  actionRoute: string;
  actionLabel: string;
  read: boolean;
  createdAt: string;
};

export type ScopedSupplierMatch = SourcingLead & {
  matchScore: number;
  technicalFitScore: number;
  coverageScore: number;
  fitReasons: string[];
  unknowns: string[];
  plainLanguageHelp?: string;
};

export type ExpertCaseContext = {
  caseId: string;
  businessProfile: BusinessProfile | null;
  latestAssessment: AssessmentRecord | null;
  setupApplication: {
    id: string;
    stage: SetupStage;
    province?: string;
    requestedAmount: number;
    approvedAmount?: number;
    programTrack: string;
    classification?: TechnicalClassification;
    canvassingShortlist: ScopedSupplierMatch[];
    uploadedDocuments: SetupDocumentItem[];
    proposalSummary?: string;
    returnDetails?: ReturnInstruction;
  } | null;
};

export type MarketScopeFilters = {
  query?: string;
  domain?: TechnicalDomainLabel | 'all';
  pricingFilter?: 'all' | 'published-only' | 'quote-ok';
  coverageFilter?: 'all' | 'documented-delivery' | 'published-warranty';
  kindFilter?: 'all' | 'equipment' | 'material';
  maxBudget?: number | null;
};

export type MarketResearchBrief = {
  headline: string;
  howItHelpsBusiness: string[];
  proposalPoints: string[];
  webResearchLinks: { label: string; url: string; note: string }[];
};

export type MarketScopeResult = {
  classification: TechnicalClassification;
  equipmentShortlist: ScopedSupplierMatch[];
  materialsShortlist: ScopedSupplierMatch[];
  serviceReferrals: ScopedSupplierMatch[];
  historicalCases: HistoricalDostCase[];
  impactEstimate?: BusinessImpactEstimate;
  researchBrief?: MarketResearchBrief;
  sourceMode: 'live-search' | 'verified-starter-leads';
  checkedAt: string;
  totalEvaluated: number;
  searchQuerySummary: string;
};

export type ReadinessCheckItem = {
  label: string;
  status: 'pass' | 'warn' | 'missing';
  detail: string;
};

export type ReadinessDimension = {
  status: 'ready' | 'needs-verification' | 'flagged';
  score: number;
  summary: string;
  checks: ReadinessCheckItem[];
};

export type CaseDecisionAnalytics = {
  applicationId: string;
  businessName: string;
  stage: SetupStage;
  classification: TechnicalClassification;
  technicalFeasibility: ReadinessDimension;
  supplierCoverage: ReadinessDimension;
  documentReadiness: ReadinessDimension;
  updatedAt: string;
};

export type GrantDecisionAnalytics = {
  generatedAt: string;
  totalApplications: number;
  eligibleBeneficiariesCount: number;
  conditionalBeneficiariesCount: number;
  cases: CaseDecisionAnalytics[];
  commonGaps: { domain: string; count: number; percent: number }[];
  topSectors: { sector: string; count: number; percent: number }[];
  sectorCounts: Record<string, number>;
  domainCounts: Record<string, number>;
  referralTierCounts: Record<string, number>;
  stageCounts: Record<string, number>;
};

export type DecisionChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  at?: string;
};

export type DecisionChatCitation = {
  label: string;
  kind: 'proof' | 'reference' | 'record';
  url?: string;
};

export type DecisionChatResponse = {
  reply: string;
  mode: 'deepseek' | 'rules-fallback';
  suggestedQuestions: string[];
  citations: DecisionChatCitation[];
  caseAnalytics: CaseDecisionAnalytics | null;
};
