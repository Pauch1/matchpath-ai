
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail
} from 'firebase/auth';

import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';

import { auth, db } from '@/firebase';

import type {
  UserProfile,
  UserRole
} from '@/types/auth';

export async function registerUser(data: {
  fullName: string;
  organization: string;
  email: string;
  password: string;
}) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    data.email.trim(),
    data.password
  );

  const uid = credential.user.uid;

  const profile: UserProfile = {
    uid,
    fullName: data.fullName.trim(),
    organization: data.organization.trim(),
    email: credential.user.email ?? data.email.trim(),
    role: 'msme',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, 'users', uid), profile);
    return profile;
  } catch (error) {
    // Avoid leaving an authenticated account without a profile.
    await signOut(auth);
    throw error;
  }
}

export async function loginUser(
  email: string,
  password: string
) {
  const credential = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password
  );

  try {
    const profile = await getUserProfile(credential.user.uid);

    if (!profile) {
      throw new Error('Your account profile was not found.');
    }

    if (profile.status !== 'active') {
      throw new Error(
        'Your account is not active. Please contact the system administrator.'
      );
    }

    return profile;
  } catch (error) {
    await signOut(auth);
    throw error;
  }
}

export async function getUserProfile(
  uid: string
): Promise<UserProfile | null> {
  const snapshot = await getDoc(doc(db, 'users', uid));

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  const validRoles: UserRole[] = [
    'admin',
    'dost',
    'msme',
    'expert'
  ];

  if (
    data.uid !== uid ||
    !validRoles.includes(data.role) ||
    typeof data.status !== 'string'
  ) {
    throw new Error('Your account profile is invalid.');
  }

  return data as UserProfile;
}

export async function logoutUser() {
  await signOut(auth);
}

export async function resetPassword(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const user = auth.currentUser;
  return user ? getUserProfile(user.uid) : null;
}
