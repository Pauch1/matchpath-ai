import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';

import { auth } from '@/services/apiClient';
import { getUserProfile, logoutUser } from '@/services/authService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { UserRole } from '@/types/auth';

const ALL: UserRole[] = ['admin', 'dost', 'msme', 'expert'];
const STAFF: UserRole[] = ['admin', 'dost'];

const guarded = (path: string, component: () => Promise<unknown>, roles: UserRole[]) =>
  ({ path, component, meta: { requiresAuth: true, roles } }) as RouteRecordRaw;

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/home' },
  { path: '/home', component: () => import('@/pages/LandingPage.vue') },
  { path: '/login', component: () => import('@/pages/auth/LoginPage.vue') },
  { path: '/register', component: () => import('@/pages/auth/RegisterPage.vue') },
  { path: '/forgot-password', redirect: '/login' },

  // Staff workspace (the same component adapts its menu to the role)
  guarded('/admin/dashboard', () => import('@/pages/dashboards/AdminDostDashboard.vue'), ['admin']),
  guarded('/dost/dashboard', () => import('@/pages/dashboards/AdminDostDashboard.vue'), ['dost']),

  // MSME owner
  guarded('/msme/dashboard', () => import('@/pages/msme/MsmeDashboard.vue'), ['msme']),
  guarded('/msme/business-profile', () => import('@/pages/msme/BusinessProfilePage.vue'), ['msme']),
  guarded('/msme/assessment', () => import('@/pages/msme/AssesmentPage.vue'), ['msme']),
  guarded('/msme/technology-matching', () => import('@/pages/msme/TechnologyMatchPage.vue'), ['msme']),
  guarded('/msme/setup-application', () => import('@/pages/msme/SetupApplicationPage.vue'), ['msme']),

  // Technical expert
  guarded('/expert/dashboard', () => import('@/pages/expert/ExpertPortalPage.vue'), ['expert']),

  // Shared by all signed-in roles
  guarded('/assistant', () => import('@/pages/shared/AssistantPage.vue'), ALL),
  guarded('/directory', () => import('@/pages/shared/DirectoryPage.vue'), ALL),
  guarded('/reports', () => import('@/pages/reports/ReportsAnalyticsPage.vue'), [...STAFF, 'msme']),

  { path: '/:pathMatch(.*)*', redirect: '/home' }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

let authReady: Promise<void> | null = null;
const waitForAuth = () => (authReady ??= auth.authStateReady());

router.beforeEach(async (to) => {
  await waitForAuth();
  const currentUser = auth.currentUser;

  if (to.meta.requiresAuth) {
    if (!currentUser) return '/login';

    try {
      const profile = await getUserProfile(currentUser.uid);
      if (!profile || profile.status !== 'active') {
        await logoutUser();
        return '/login';
      }
      const allowed = to.meta.roles as UserRole[];
      if (!allowed.includes(profile.role)) return DASHBOARD_ROUTES[profile.role];
    } catch (error) {
      console.error('Route authentication error:', error);
      await logoutUser();
      return '/login';
    }
  }

  if (currentUser && (to.path === '/login' || to.path === '/register')) {
    try {
      const profile = await getUserProfile(currentUser.uid);
      if (profile?.status === 'active') return DASHBOARD_ROUTES[profile.role];
    } catch (error) {
      console.error('Profile lookup error:', error);
    }
    await logoutUser();
  }

  return true;
});

export default router;
