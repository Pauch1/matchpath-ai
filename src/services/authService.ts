import {
  apiRequest,
  auth,
  clearSession,
  getCachedProfile,
  getSessionToken,
  setSession
} from '@/services/apiClient';
import type { UserProfile, UserRole } from '@/types/auth';

const VALID_ROLES = new Set<UserRole>(['admin', 'dost', 'msme', 'expert']);

function assertValidProfile(profile: UserProfile | null | undefined): UserProfile {
  if (!profile || !VALID_ROLES.has(profile.role) || typeof profile.status !== 'string') {
    throw new Error('Your account profile is invalid.');
  }
  return profile;
}

export async function registerUser(data: {
  fullName: string;
  organization: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  const result = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: data.fullName.trim(),
      organization: data.organization.trim(),
      email: data.email.trim(),
      password: data.password
    }
  });
  const profile = assertValidProfile(result.profile);
  setSession(result.token, profile);
  return profile;
}

export async function loginUser(email: string, password: string): Promise<UserProfile> {
  const result = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/login', {
    method: 'POST',
    body: {
      email: email.trim(),
      password
    }
  });
  const profile = assertValidProfile(result.profile);
  if (profile.status !== 'active') {
    clearSession();
    throw new Error('Your account is not active. Please contact the system administrator.');
  }
  setSession(result.token, profile);
  return profile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const cached = getCachedProfile();
  if (cached && cached.uid === uid) return cached;
  const token = getSessionToken();
  if (!token) return null;

  try {
    const result = await apiRequest<{ profile: UserProfile }>('/api/auth/me');
    if (result.profile && result.profile.uid === uid) {
      setSession(token, assertValidProfile(result.profile));
      return result.profile;
    }
    return null;
  } catch {
    return null;
  }
}

export async function logoutUser(): Promise<void> {
  try {
    if (getSessionToken()) {
      await apiRequest('/api/auth/logout', { method: 'POST', body: {} });
    }
  } catch {
    // Always clear the local session even if the server request fails.
  } finally {
    clearSession();
  }
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  return uid ? getUserProfile(uid) : null;
}

export async function resetPassword(email: string): Promise<void> {
  await apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email: email.trim() }
  });
}
