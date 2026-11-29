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

export type AssessmentAnswers = {
  digitalMaturity: number;
  inventoryManagement: string;
  accountingMethod: string;
  onlinePresence: string;
  productionChallenges: string[];
  connectivity: string;
  budgetRange: string;
  goals: string[];
};

export type AssessmentRecord = {
  id?: string;
  ownerUid: string;
  businessName: string;
  answers: AssessmentAnswers;
  overallScore: number;
  submittedAt: unknown;
};

export type TechnologyRecommendation = {
  id?: string;
  ownerUid: string;
  assessmentId: string;
  title: string;
  category: string;
  description: string;
  benefits: string[];
  reasons: string[];
  priority: 'High' | 'Medium' | 'Low';
  estimatedCost: string;
  createdAt: unknown;
};

export type ExpertCase = {
  id?: string;
  businessName: string;
  ownerUid: string;
  expertUid: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in-progress' | 'resolved';
  notes: string;
  createdAt: unknown;
  updatedAt: unknown;
};
