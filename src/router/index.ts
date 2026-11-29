
import {
  createRouter,
  createWebHistory
} from '@ionic/vue-router';

import type { RouteRecordRaw } from 'vue-router';

import { auth } from '@/firebase';

import {
  getUserProfile,
  logoutUser
} from '@/services/authService';

import {
  DASHBOARD_ROUTES
} from '@/types/auth';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    redirect: '/home'
  },
  {
    path: '/home',
    component: () => import('@/pages/LandingPage.vue')
  },
  {
    path: '/login',
    component: () => import('@/pages/auth/LoginPage.vue')
  },
  {
    path: '/register',
    component: () => import('@/pages/auth/RegisterPage.vue')
  },
  {
    path: '/forgot-password',
    redirect: '/login'
  },

  {
    path: '/admin/dashboard',
    component: () => import('@/pages/RoleDashboard.vue'),
    meta: {
      requiresAuth: true,
      roles: ['admin']
    }
  },
  {
    path: '/dost/dashboard',
    component: () => import('@/pages/RoleDashboard.vue'),
    meta: {
      requiresAuth: true,
      roles: ['dost']
    }
  },
  {
    path: '/msme/dashboard',
    component: () => import('@/pages/RoleDashboard.vue'),
    meta: {
      requiresAuth: true,
      roles: ['msme']
    }
  },
  {
    path: '/expert/dashboard',
    component: () => import('@/pages/RoleDashboard.vue'),
    meta: {
      requiresAuth: true,
      roles: ['expert']
    }
  }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

let authReady: Promise<void> | null = null;

async function waitForAuth() {
  if (!authReady) {
    authReady = auth.authStateReady();
  }

  await authReady;
}

router.beforeEach(async (to) => {
  await waitForAuth();

  const currentUser = auth.currentUser;

  if (to.meta.requiresAuth) {
    if (!currentUser) {
      return '/login';
    }

    try {
      const profile = await getUserProfile(currentUser.uid);

      if (!profile || profile.status !== 'active') {
        await logoutUser();
        return '/login';
      }

      const allowedRoles = to.meta.roles as string[];

      if (!allowedRoles.includes(profile.role)) {
        return DASHBOARD_ROUTES[profile.role];
      }

    } catch (error) {
      console.error('Route authentication error:', error);
      await logoutUser();
      return '/login';
    }
  }

  if (
    currentUser &&
    (to.path === '/login' || to.path === '/register')
  ) {
    try {
      const profile = await getUserProfile(currentUser.uid);

      if (profile?.status === 'active') {
        return DASHBOARD_ROUTES[profile.role];
      }
    } catch (error) {
      console.error('Profile lookup error:', error);
    }

    await logoutUser();
  }

  return true;
});

export default router;
{
  path: '/admin/dashboard',
  component: () =>
    import('@/pages/dashboards/AdminDostDashboard.vue'),
  meta: {
    requiresAuth: true,
    roles: ['admin']
  }
},
{
  path: '/dost/dashboard',
  component: () =>
    import('@/pages/dashboards/AdminDostDashboard.vue'),
  meta: {
    requiresAuth: true,
    roles: ['dost']
  }
}