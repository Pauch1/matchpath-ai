import {
  addDoc, collection, doc, getDocs, limit, query, serverTimestamp, updateDoc, where
} from 'firebase/firestore';
import { auth, db } from '@/firebase';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';
import type {
  AssessmentRecord, BusinessProfile, ExpertCase, ReviewStatus, TechnologyRecommendation
} from '@/types/workspace';

const uid = () => {
  const u = auth.currentUser?.uid;
  if (!u) throw new Error('Your session has expired. Please sign in again.');
  return u;
};

const millis = (v: unknown) =>
  typeof (v as { toMillis?: () => number })?.toMillis === 'function'
    ? (v as { toMillis: () => number }).toMillis()
    : 0;

// Sorting is done client-side so staff queries need no composite indexes.
export async function listBusinesses() {
  const snap = await getDocs(query(collection(db, 'businessProfiles'), limit(500)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as BusinessProfile & { id: string })
    .sort((a, b) => millis(b.updatedAt) - millis(a.updatedAt));
}

export async function listAssessments() {
  const snap = await getDocs(query(collection(db, 'assessments'), limit(500)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as AssessmentRecord)
    .sort((a, b) => millis(b.submittedAt) - millis(a.submittedAt));
}

export async function listRecommendations() {
  const snap = await getDocs(query(collection(db, 'technologyRecommendations'), limit(500)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as TechnologyRecommendation)
    .sort((a, b) => millis(b.createdAt) - millis(a.createdAt));
}

/** Human-in-the-loop review required by the proposal. */
export async function reviewRecommendation(id: string, status: ReviewStatus, note: string) {
  await updateDoc(doc(db, 'technologyRecommendations', id), {
    reviewStatus: status,
    reviewNote: note.trim(),
    reviewedBy: uid(),
    reviewedAt: serverTimestamp()
  });
}

export async function listCases() {
  const snap = await getDocs(query(collection(db, 'expertCases'), limit(500)));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }) as ExpertCase)
    .sort((a, b) => millis(b.updatedAt) - millis(a.updatedAt));
}

export async function listUsersByRole(role?: UserRole) {
  const base = collection(db, 'users');
  const snap = await getDocs(role ? query(base, where('role', '==', role), limit(200)) : query(base, limit(500)));
  return snap.docs.map((d) => d.data() as UserProfile);
}

export async function createCase(input: {
  businessName: string;
  ownerUid: string;
  expertUid: string;
  assessmentId?: string;
  title: string;
  description: string;
  category: string;
}) {
  await addDoc(collection(db, 'expertCases'), {
    ...input,
    status: 'pending',
    notes: '',
    createdBy: uid(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export async function updateUserAccess(target: string, role: UserRole, status: AccountStatus) {
  if (target === uid()) throw new Error('You cannot change your own role or status.');
  await updateDoc(doc(db, 'users', target), { role, status, updatedAt: serverTimestamp() });
}
