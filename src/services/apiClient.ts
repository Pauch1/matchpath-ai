import type { UserProfile } from '@/types/auth';

const TOKEN_STORAGE_KEY = 'matchpath_session_token';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type AuthUserHandle = {
  uid: string;
  email: string;
  getIdToken: () => Promise<string>;
};

let cachedProfile: UserProfile | null = null;
let readyPromise: Promise<void> | null = null;

export function getSessionToken(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function getCachedProfile(): UserProfile | null {
  return cachedProfile;
}

export function setSession(token: string, profile: UserProfile): void {
  cachedProfile = profile;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Storage may be unavailable in restricted contexts; in-memory cache still holds profile.
  }
}

export function clearSession(): void {
  cachedProfile = null;
  readyPromise = Promise.resolve();
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors.
  }
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {}
): Promise<T> {
  const token = getSessionToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      redirect: 'error',
      signal: options.signal ?? AbortSignal.timeout(22_000)
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'auth/network-request-failed', 'Network error. Check that the local server is running.');
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    const code = typeof payload.code === 'string' ? payload.code : `http/${response.status}`;
    const message =
      typeof payload.error === 'string' && payload.error.trim()
        ? payload.error
        : 'Something went wrong. Please try again.';

    if (response.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/register')) {
      clearSession();
    }
    throw new ApiError(response.status, code, message);
  }

  return payload as T;
}

export const auth = {
  get currentUser(): AuthUserHandle | null {
    if (!cachedProfile) return null;
    const profile = cachedProfile;
    return {
      uid: profile.uid,
      email: profile.email,
      getIdToken: async () => getSessionToken() ?? ''
    };
  },

  authStateReady(): Promise<void> {
    if (readyPromise) return readyPromise;
    readyPromise = (async () => {
      const token = getSessionToken();
      if (!token) {
        cachedProfile = null;
        return;
      }
      if (cachedProfile) return;
      try {
        const data = await apiRequest<{ profile: UserProfile }>('/api/auth/me');
        cachedProfile = data.profile ?? null;
      } catch {
        clearSession();
      }
    })();
    return readyPromise;
  }
};
