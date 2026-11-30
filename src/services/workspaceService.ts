import {
  addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query,
  serverTimestamp, setDoc, updateDoc, where, writeBatch
} from 'firebase/firestore';
import { auth, db } from '@/firebase';
import { matchTechnologies, overallReadiness } from '@/services/matchingEngine';
import type {
  AssessmentAnswers, AssessmentRecord, BusinessProfile,
  ExpertCase, TechnologyRecommendation
} from '@/types/workspace';

const currentUid = () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Your session has expired. Please sign in again.');
  return uid;
};

export const asError = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export async function getBusinessProfile(uid = currentUid()): Promise<BusinessProfile | null> {
  const snap = await getDoc(doc(db, 'businessProfiles', uid));
  return snap.exists() ? (snap.data() as BusinessProfile) : null;
}

export async function saveBusinessProfile(
  input: Omit<BusinessProfile, 'ownerUid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const uid = currentUid();
  const ref = doc(db, 'businessProfiles', uid);
  const old = await getDoc(ref);
  await setDoc(
    ref,
    {
      ...input,
      ownerUid: uid,
      createdAt: old.exists() ? old.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

export async function submitAssessment(
  answers: AssessmentAnswers,
  businessName: string,
  industry = ''
): Promise<string> {
  const uid = currentUid();
  const record: Omit<AssessmentRecord, 'id'> = {
    ownerUid: uid,
    businessName,
    industry,
    answers,
    overallScore: overallReadiness(answers),
    submittedAt: serverTimestamp()
  };
  const result = await addDoc(collection(db, 'assessments'), record);
  return result.id;
}

export async function getMyAssessments(): Promise<AssessmentRecord[]> {
  const uid = currentUid();
  const q = query(
    collection(db, 'assessments'),
    where('ownerUid', '==', uid),
    orderBy('submittedAt', 'desc'),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AssessmentRecord);
}

/**
 * Generates ranked matches for one assessment. Previous matches for the SAME
 * assessment are replaced, so pressing the button twice never duplicates cards.
 * Every new recommendation starts as `pending` DOST review.
 */
export async function generateTechnologyMatches(
  assessmentId: string,
  answers: AssessmentAnswers,
  industry = ''
): Promise<TechnologyRecommendation[]> {
  const uid = currentUid();
  const col = collection(db, 'technologyRecommendations');

  const existing = await getDocs(
    query(col, where('ownerUid', '==', uid), where('assessmentId', '==', assessmentId))
  );

  const batch = writeBatch(db);
  existing.docs.forEach((d) => batch.delete(d.ref));

  const created: TechnologyRecommendation[] = [];
  for (const match of matchTechnologies(answers, industry)) {
    const ref = doc(col);
    const data = { ...match, ownerUid: uid, assessmentId, reviewStatus: 'pending' as const };
    batch.set(ref, { ...data, createdAt: serverTimestamp() });
    created.push({ id: ref.id, ...data, createdAt: new Date() });
  }
  await batch.commit();
  return created;
}

export async function getMyRecommendations(): Promise<TechnologyRecommendation[]> {
  const uid = currentUid();
  const q = query(
    collection(db, 'technologyRecommendations'),
    where('ownerUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as TechnologyRecommendation);
}

export async function getExpertCases(): Promise<ExpertCase[]> {
  const uid = currentUid();
  const q = query(
    collection(db, 'expertCases'),
    where('expertUid', '==', uid),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ExpertCase);
}

export async function updateExpertCase(
  caseId: string,
  status: ExpertCase['status'],
  notes: string
): Promise<void> {
  const uid = currentUid();
  await updateDoc(doc(db, 'expertCases', caseId), {
    status,
    notes,
    updatedAt: serverTimestamp(),
    lastUpdatedBy: uid
  });
}

export async function getReportSummary(isStaff: boolean) {
  const uid = currentUid();
  const ownerFilter = isStaff ? [] : [where('ownerUid', '==', uid)];
  const [businesses, assessments, recommendations, cases] = await Promise.all([
    getDocs(query(collection(db, 'businessProfiles'), ...ownerFilter, limit(500))),
    getDocs(query(collection(db, 'assessments'), ...ownerFilter, limit(500))),
    getDocs(query(collection(db, 'technologyRecommendations'), ...ownerFilter, limit(500))),
    isStaff ? getDocs(query(collection(db, 'expertCases'), limit(500))) : Promise.resolve(null)
  ]);

  const scores = assessments.docs.map((d) => Number(d.data().overallScore || 0));
  const averageScore = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 0;

  const recs = recommendations.docs.map((d) => d.data());
  const industries: Record<string, number> = {};
  businesses.docs.forEach((d) => {
    const key = d.data().industry || 'Unspecified';
    industries[key] = (industries[key] || 0) + 1;
  });

  return {
    businessCount: businesses.size,
    assessmentCount: assessments.size,
    recommendationCount: recommendations.size,
    caseCount: cases?.size ?? 0,
    averageScore,
    pendingReviews: recs.filter((r) => (r.reviewStatus ?? 'pending') === 'pending').length,
    approvedReviews: recs.filter((r) => r.reviewStatus === 'approved').length,
    openCases: cases ? cases.docs.filter((d) => d.data().status !== 'resolved').length : 0,
    industries
  };
}
