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
  createdAt: unknown;
  updatedAt: unknown;
};

export type GuidedAssessment = {
  version: 1;
  product: string;
  process: string;
  bottleneck: string;
  equipment: string;
  capacity: { amount: number; unit: string; period: string } | null;
  availablePower: string;
  workspace: string;
  environmentalConditions: string[];
  budgetPhp: number | null;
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

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export type TechnologyRecommendation = {
  id?: string;
  ownerUid: string;
  assessmentId: string;
  techId: string;
  title: string;
  category: string;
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
  reviewStatus: ReviewStatus;
  reviewNote?: string;
  reviewedBy?: string;
  createdAt: unknown;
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

export type AssistantAnswer = {
  mode: 'deepseek' | 'references';
  answer: string;
  grounded: boolean;
  sources: { title: string; source: string; excerpt: string }[];
};
