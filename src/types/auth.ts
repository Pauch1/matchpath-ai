
export type UserRole =
  | 'admin'
  | 'dost'
  | 'msme'
  | 'expert';

export type AccountStatus =
  | 'active'
  | 'pending'
  | 'disabled';

export interface UserProfile {
  uid: string;
  fullName: string;
  organization: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export const DASHBOARD_ROUTES: Record<UserRole, string> = {
  admin: '/admin/dashboard',
  dost: '/dost/dashboard',
  msme: '/msme/dashboard',
  expert: '/expert/dashboard'
};
