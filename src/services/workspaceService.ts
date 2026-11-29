import {
  addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query,
  serverTimestamp, updateDoc, where
} from 'firebase/firestore';
import { auth, db } from '@/firebase';
import type {
  AssessmentAnswers, AssessmentRecord, BusinessProfile,
  ExpertCase, TechnologyRecommendation
} from '@/types/workspace';

const currentUid = () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Your session has expired. Please sign in again.');
  return uid;
};

const asError = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export { asError };

export async function getBusinessProfile(): Promise<BusinessProfile | null> {
  const uid = currentUid();
  const snap = await getDoc(doc(db, 'businessProfiles', uid));
  return snap.exists() ? snap.data() as BusinessProfile : null;
}

export async function saveBusinessProfile(
  input: Omit<BusinessProfile, 'ownerUid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const uid = currentUid();
  const ref = doc(db, 'businessProfiles', uid);
  const old = await getDoc(ref);
  const data = {
    ...input,
    ownerUid: uid,
    createdAt: old.exists() ? old.data().createdAt : serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await import('firebase/firestore').then(({ setDoc }) => setDoc(ref, data, { merge: true }));
}

export async function submitAssessment(
  answers: AssessmentAnswers,
  businessName: string
): Promise<string> {
  const uid = currentUid();
  const values = [
    answers.digitalMaturity,
    answers.inventoryManagement === 'software' ? 5 : 2,
    answers.accountingMethod === 'software' ? 5 : 2,
    answers.onlinePresence === 'ecommerce' ? 5 : answers.onlinePresence === 'social' ? 3 : 1,
    answers.connectivity === 'reliable' ? 5 : 2
  ];
  const overallScore = Math.round(values.reduce((a, b) => a + b, 0) / values.length * 20);
  const record: Omit<AssessmentRecord, 'id'> = {
    ownerUid: uid, businessName, answers, overallScore, submittedAt: serverTimestamp()
  };
  const result = await addDoc(collection(db, 'assessments'), record);
  return result.id;
}

export async function getMyAssessments(): Promise<AssessmentRecord[]> {
  const uid = currentUid();
  const q = query(collection(db, 'assessments'), where('ownerUid', '==', uid), orderBy('submittedAt', 'desc'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as AssessmentRecord));
}

export async function generateTechnologyMatches(
  assessmentId: string,
  answers: AssessmentAnswers
): Promise<TechnologyRecommendation[]> {
  const uid = currentUid();
  const options: Omit<TechnologyRecommendation, 'id' | 'ownerUid' | 'assessmentId' | 'createdAt'>[] = [];

  if (answers.inventoryManagement !== 'software') options.push({
    title: 'Digital Inventory Management', category: 'Operations',
    description: 'A simple inventory system for monitoring stock levels, product movement, and reorder points.',
    benefits: ['More accurate stock records', 'Faster inventory checks', 'Fewer stock-outs'],
    reasons: ['Your business currently tracks inventory manually or without dedicated software.'],
    priority: 'High', estimatedCost: 'Low to medium; depends on users and features'
  });
  if (answers.accountingMethod !== 'software') options.push({
    title: 'Digital Bookkeeping and Accounting', category: 'Finance',
    description: 'A digital bookkeeping solution for recording sales, expenses, and basic financial reports.',
    benefits: ['Organized financial records', 'Easier monthly summaries', 'Improved visibility of expenses'],
    reasons: ['Your current accounting process can benefit from digital records.'],
    priority: 'High', estimatedCost: 'Low to medium; check local provider pricing'
  });
  if (answers.onlinePresence === 'none') options.push({
    title: 'Business Website and Online Presence', category: 'Marketing',
    description: 'A mobile-friendly business page with contact details, product information, and inquiry channels.',
    benefits: ['Easier customer discovery', 'Centralized business information', 'A foundation for online sales'],
    reasons: ['Your business reported having no online presence.'],
    priority: 'High', estimatedCost: 'Low to medium; depends on hosting and features'
  });
  if (answers.onlinePresence !== 'ecommerce') options.push({
    title: 'E-commerce Enablement', category: 'Sales',
    description: 'An online product catalogue and order inquiry workflow that can be expanded to checkout later.',
    benefits: ['Additional customer channel', 'Convenient product browsing', 'Potential to reach new markets'],
    reasons: ['Your business is not yet using a full e-commerce channel.'],
    priority: 'Medium', estimatedCost: 'Medium; payment and logistics integrations add cost'
  });
  if (answers.productionChallenges.includes('quality')) options.push({
    title: 'Quality Monitoring Tools', category: 'Production',
    description: 'Digital checklists and production logs to record quality checks and recurring defects.',
    benefits: ['Consistent quality records', 'Easier issue tracking', 'Better process visibility'],
    reasons: ['You identified product or service quality as a challenge.'],
    priority: 'Medium', estimatedCost: 'Low to medium'
  });
  if (answers.productionChallenges.includes('slow')) options.push({
    title: 'Process Automation Assessment', category: 'Productivity',
    description: 'A guided review of repetitive tasks to identify practical automation opportunities.',
    benefits: ['Less repetitive manual work', 'More consistent processes', 'Potential time savings'],
    reasons: ['You identified slow or repetitive processes as a challenge.'],
    priority: 'Medium', estimatedCost: 'Varies after technical assessment'
  });
  if (answers.digitalMaturity <= 2) options.push({
    title: 'Digital Skills and Readiness Training', category: 'Capacity Building',
    description: 'Foundational training on digital records, online safety, productivity tools, and basic data practices.',
    benefits: ['Builds staff confidence', 'Supports technology adoption', 'Reduces implementation friction'],
    reasons: ['Your digital maturity response indicates that foundational support may be useful.'],
    priority: 'High', estimatedCost: 'Depends on training provider and delivery'
  });
  if (options.length === 0) options.push({
    title: 'Cybersecurity and Data Backup Review', category: 'Security',
    description: 'A basic review of account security, access controls, device updates, and data backup practices.',
    benefits: ['Improved account protection', 'Better recovery readiness', 'More reliable business records'],
    reasons: ['Your answers indicate a stronger digital baseline; protecting systems and data is a useful next step.'],
    priority: 'Medium', estimatedCost: 'Low to medium'
  });

  const created: TechnologyRecommendation[] = [];
  for (const option of options) {
    const docRef = await addDoc(collection(db, 'technologyRecommendations'), {
      ...option, ownerUid: uid, assessmentId, createdAt: serverTimestamp()
    });
    created.push({ id: docRef.id, ...option, ownerUid: uid, assessmentId, createdAt: new Date() });
  }
  return created;
}

export async function getMyRecommendations(): Promise<TechnologyRecommendation[]> {
  const uid = currentUid();
  const q = query(collection(db, 'technologyRecommendations'), where('ownerUid', '==', uid), orderBy('createdAt', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as TechnologyRecommendation));
}

export async function getExpertCases(): Promise<ExpertCase[]> {
  const uid = currentUid();
  const q = query(collection(db, 'expertCases'), where('expertUid', '==', uid), orderBy('updatedAt', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as ExpertCase));
}

export async function updateExpertCase(
  caseId: string, status: ExpertCase['status'], notes: string
): Promise<void> {
  const uid = currentUid();
  await updateDoc(doc(db, 'expertCases', caseId), {
    status, notes, updatedAt: serverTimestamp(), lastUpdatedBy: uid
  });
}

export async function getReportSummary(isStaff: boolean) {
  const uid = currentUid();
  const ownerFilter = isStaff ? [] : [where('ownerUid', '==', uid)];
  const [businesses, assessments, recommendations, cases] = await Promise.all([
    getDocs(query(collection(db, 'businessProfiles'), ...ownerFilter, limit(500))),
    getDocs(query(collection(db, 'assessments'), ...ownerFilter, limit(500))),
    getDocs(query(collection(db, 'technologyRecommendations'), ...ownerFilter, limit(500))),
    isStaff
      ? getDocs(query(collection(db, 'expertCases'), limit(500)))
      : Promise.resolve(null)
  ]);
  const assessmentScores = assessments.docs.map(d => Number(d.data().overallScore || 0));
  const averageScore = assessmentScores.length
    ? Math.round(assessmentScores.reduce((a, b) => a + b, 0) / assessmentScores.length)
    : 0;
  return {
    businessCount: businesses.size,
    assessmentCount: assessments.size,
    recommendationCount: recommendations.size,
    caseCount: cases?.size ?? 0,
    averageScore,
    assessments: assessments.docs.map(d => d.data()),
    recommendations: recommendations.docs.map(d => d.data())
  };
}
