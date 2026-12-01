
<template>
  <ion-page>
    <ion-content :fullscreen="true" class="dashboard-content">

      <div class="app-layout" @keydown.esc="closeMobileMenu">

        <!-- Sidebar -->
        <button v-if="mobileMenu" type="button" class="sidebar-scrim" aria-label="Close workspace navigation" @click="closeMobileMenu" />
        <aside id="staff-navigation" class="sidebar" :class="{ 'sidebar-open': mobileMenu }">

          <div class="sidebar-brand"><brand-lockup /></div>

          <div class="profile-mini">
            <div class="avatar">{{ initials }}</div>
            <div class="profile-info">
              <strong>{{ profile?.fullName }}</strong>
              <span>{{ roleLabel }}</span>
            </div>
          </div>

          <div class="nav-label">Workspace</div>

          <nav class="navigation" aria-label="Workspace navigation">
            <button
              v-for="item in navigation"
              :key="item.label"
              class="nav-item"
              :class="{ active: activePage === item.label }"
              :aria-current="activePage === item.label ? 'page' : undefined"
              @click="navigate(item)"
            >
              <ion-icon :icon="item.icon" aria-hidden="true" />
              <span>{{ item.label }}</span>
              <span v-if="item.badge" class="nav-badge">
                {{ item.badge }}
              </span>
            </button>
          </nav>

          <div class="sidebar-bottom">
            <button class="nav-item" @click="navigateToProfile">
              <ion-icon :icon="personOutline" aria-hidden="true" />
              <span>My Profile</span>
            </button>

            <button class="nav-item logout" @click="handleLogout">
              <ion-icon :icon="logOutOutline" aria-hidden="true" />
              <span>Sign out</span>
            </button>

            <div class="sidebar-footer">
              MatchPath AI
            </div>
          </div>
        </aside>

        <!-- Main content -->
        <div class="main-content">

          <header class="topbar">
            <div class="topbar-left">
              <button ref="mobileMenuButton" class="mobile-menu-btn" aria-label="Toggle workspace navigation" aria-controls="staff-navigation" :aria-expanded="mobileMenu" @click="toggleMobileMenu">
                <ion-icon :icon="menuOutline" aria-hidden="true" />
              </button>

              <div>
                <component :is="activePage === 'Dashboard' ? 'h2' : 'h1'">{{ activePage }}</component>

              </div>
            </div>

            <div class="topbar-right">


              <div class="topbar-avatar">{{ initials }}</div>
            </div>
          </header>

          <div class="page-container">

            <!-- Dashboard -->
            <template v-if="activePage === 'Dashboard'">

              <div class="welcome-section">
                <div>
                  <h1>
                    Good day, {{ firstName }}!
                  </h1>

                  <p>Review recommendations and track cases that need attention.</p>
                </div>
              </div>

              <workspace-skeleton v-if="summaryLoading" label="Loading workspace statistics" />
              <p v-else-if="summaryError" class="mp-feedback" role="alert">{{ summaryError }}</p>
              <section v-if="summary" class="staff-priority" aria-label="Needs attention">
                <button type="button" @click="setPage('Technology Recommendations')"><strong class="mp-metric">{{ summary.pendingReviews }}</strong><span>Recommendations awaiting review</span><ion-icon :icon="timeOutline" aria-hidden="true" /></button>
                <button type="button" @click="setPage('Assigned Cases')"><strong class="mp-metric">{{ summary.openCases }}</strong><span>Open cases</span><ion-icon :icon="pulseOutline" aria-hidden="true" /></button>
              </section>

              <!-- Statistics -->
              <div v-if="summary" class="stats-grid">

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Total MSMEs</span>
                    <div class="stat-icon">
                      <ion-icon :icon="businessOutline" aria-hidden="true" />
                    </div>
                  </div>
                  <h2>{{ summary?.businessCount ?? '—' }}</h2>
                  <p>Registered businesses</p>
                </div>

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Assessments</span>
                    <div class="stat-icon">
                      <ion-icon :icon="checkmarkCircleOutline" aria-hidden="true" />
                    </div>
                  </div>
                  <h2>{{ summary?.assessmentCount ?? '—' }}</h2>
                  <p>Submitted by MSMEs</p>
                </div>

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Technology Matches</span>
                    <div class="stat-icon">
                      <ion-icon :icon="hardwareChipOutline" aria-hidden="true" />
                    </div>
                  </div>
                  <h2>{{ summary?.recommendationCount ?? '—' }}</h2>
                  <p>Recommendations generated</p>
                </div>

              </div>

              <!-- Main dashboard grid -->
              <div v-if="summary" class="dashboard-grid">

                <section class="content-card overview-card">
                  <div class="card-heading">
                    <div>
                      <h3>Assessment Overview</h3>
                      <p>Readiness and recommendation totals</p>
                    </div>
                    <ion-icon :icon="analyticsOutline" aria-hidden="true" />
                  </div>

                  <div v-if="summary" class="overview-stats">
                    <div><strong>{{ summary.averageScore }}%</strong><span>Average readiness score</span></div>
                    <div><strong>{{ summary.approvedReviews }}</strong><span>Approved recommendations</span></div>
                    <div><strong>{{ summary.pendingReviews }}</strong><span>Awaiting your review</span></div>
                  </div>

                </section>

                <section class="content-card activity-card">
                  <div class="card-heading">
                    <div>
                      <h3>Case Tracking</h3>
                      <p>Expert referrals in progress.</p>
                    </div>
                    <ion-icon :icon="pulseOutline" aria-hidden="true" />
                  </div>

                  <div class="overview-stats">
                    <div><strong>{{ summary?.openCases ?? '—' }}</strong><span>Open cases</span></div>
                    <div><strong>{{ summary?.caseCount ?? '—' }}</strong><span>Total cases</span></div>
                  </div>
                </section>

              </div>

              <!-- Quick actions -->
              <section class="quick-section">
                <div class="section-heading">
                  <h3>Workspace tools</h3>
                </div>

                <div class="quick-grid">

                  <button
                    class="quick-card"
                    @click="setPage(role === 'admin' ? 'User Management' : 'MSME Applications')"
                  >
                    <div class="quick-icon">
                      <ion-icon :icon="peopleOutline" aria-hidden="true" />
                    </div>
                    <strong>
                      {{ role === 'admin' ? 'Manage Users' : 'MSME Applications' }}
                    </strong>

                  </button>

                  <button
                    class="quick-card"
                    @click="setPage('Assessments')"
                  >
                    <div class="quick-icon">
                      <ion-icon :icon="clipboardOutline" aria-hidden="true" />
                    </div>
                    <strong>Assessments</strong>

                  </button>

                  <button
                    class="quick-card"
                    @click="setPage('Technology Recommendations')"
                  >
                    <div class="quick-icon">
                      <ion-icon :icon="bulbOutline" aria-hidden="true" />
                    </div>
                    <strong>Technology Matching</strong>

                  </button>

                  <button
                    class="quick-card"
                    @click="router.push('/reports')"
                  >
                    <div class="quick-icon">
                      <ion-icon :icon="documentTextOutline" aria-hidden="true" />
                    </div>
                    <strong>Reports</strong>

                  </button>

                </div>
              </section>

            </template>

            <!-- Working modules -->
            <section v-else-if="panel" class="content-card module-panel">
              <component :is="panel" />
            </section>

            <section v-else-if="activePage === 'My Profile'" class="content-card module-panel">
              <h3>My Profile</h3>
              <div class="profile-lines">
                <div><span>Name</span><strong>{{ profile?.fullName }}</strong></div>
                <div><span>Email</span><strong>{{ profile?.email }}</strong></div>
                <div><span>Organization</span><strong>{{ profile?.organization }}</strong></div>
                <div><span>Role</span><strong>{{ roleLabel }}</strong></div>
                <div><span>Status</span><strong>{{ profile?.status }}</strong></div>
              </div>
            </section>

            <section v-else class="content-card module-placeholder">
              <div class="placeholder-icon">
                <ion-icon :icon="currentIcon" aria-hidden="true" />
              </div>

              <h2>{{ activePage }}</h2>

              <p>
                The {{ activePage }} module is scheduled for the
                next development phase.
              </p>

              <ion-button @click="setPage('Dashboard')">
                Back to Dashboard
              </ion-button>
            </section>

          </div>
        </div>

      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, type Component } from 'vue';
import { useRouter } from 'vue-router';

import {
  IonPage,
  IonContent,
  IonIcon,
  IonButton
} from '@ionic/vue';

import {
  gridOutline,
  peopleOutline,
  businessOutline,
  clipboardOutline,
  hardwareChipOutline,
  documentTextOutline,
  personOutline,
  logOutOutline,
  menuOutline,
  timeOutline,
  checkmarkCircleOutline,
  analyticsOutline,
  pulseOutline,
  bulbOutline,
  chatbubblesOutline,
  libraryOutline
} from 'ionicons/icons';

import { auth } from '@/services/apiClient';
import { getUserProfile, logoutUser } from '@/services/authService';
import { getReportSummary } from '@/services/workspaceService';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import BrandLockup from '@/components/BrandLockup.vue';
import MsmeTable from '@/components/staff/MsmeTable.vue';
import AssessmentTable from '@/components/staff/AssessmentTable.vue';
import RecommendationReview from '@/components/staff/RecommendationReview.vue';
import CaseManager from '@/components/staff/CaseManager.vue';
import UserManagement from '@/components/staff/UserManagement.vue';

import type { UserProfile } from '@/types/auth';

const router = useRouter();

const profile = ref<UserProfile | null>(null);
const activePage = ref('Dashboard');
const mobileMenu = ref(false);
const mobileMenuButton = ref<HTMLButtonElement | null>(null);
const summaryLoading = ref(true);
const summaryError = ref('');
const summary = ref<Awaited<ReturnType<typeof getReportSummary>> | null>(null);

const role = computed(() => profile.value?.role || 'dost');

const roleLabel = computed(() => {
  const labels: Record<string, string> = {
    admin: 'Administrator',
    dost: 'DOST Personnel',
    msme: 'MSME Owner',
    expert: 'Technical Expert'
  };

  return labels[role.value] || 'User';
});

const firstName = computed(() => {
  return profile.value?.fullName?.split(' ')[0] || 'User';
});

const initials = computed(() => {
  return (profile.value?.fullName || 'User')
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
});

type NavItem = { label: string; icon: string; route?: string; badge?: string | number };

const shared: NavItem[] = [
  { label: 'Technical Assistant', icon: chatbubblesOutline, route: '/assistant' },
  { label: 'Directory', icon: libraryOutline, route: '/directory' }
];

const adminNavigation: NavItem[] = [
  { label: 'Dashboard', icon: gridOutline },
  { label: 'User Management', icon: peopleOutline },
  { label: 'MSME Management', icon: businessOutline },
  { label: 'Assessments', icon: clipboardOutline },
  { label: 'Technology Recommendations', icon: hardwareChipOutline },
  { label: 'Assigned Cases', icon: peopleOutline },
  ...shared,
  { label: 'Reports & Analytics', icon: analyticsOutline, route: '/reports' }
];

const dostNavigation: NavItem[] = [
  { label: 'Dashboard', icon: gridOutline },
  { label: 'MSME Applications', icon: businessOutline },
  { label: 'Assessments', icon: clipboardOutline },
  { label: 'Technology Recommendations', icon: hardwareChipOutline },
  { label: 'Assigned Cases', icon: peopleOutline },
  ...shared,
  { label: 'Reports', icon: documentTextOutline, route: '/reports' }
];

const navigation = computed(() => (role.value === 'admin' ? adminNavigation : dostNavigation));

const PANELS: Record<string, Component> = {
  'User Management': UserManagement,
  'MSME Management': MsmeTable,
  'MSME Applications': MsmeTable,
  Assessments: AssessmentTable,
  'Technology Recommendations': RecommendationReview,
  'Assigned Cases': CaseManager
};
const panel = computed(() => PANELS[activePage.value]);

const currentIcon = computed(() => {
  return navigation.value.find(
    item => item.label === activePage.value
  )?.icon || documentTextOutline;
});

async function toggleMobileMenu() {
  if (mobileMenu.value) return closeMobileMenu();
  mobileMenu.value = true;
  await nextTick();
  document.querySelector<HTMLButtonElement>('#staff-navigation .nav-item')?.focus();
}

function closeMobileMenu() {
  if (!mobileMenu.value) return;
  mobileMenu.value = false;
  mobileMenuButton.value?.focus();
}

function setPage(page: string) {
  activePage.value = page;
  closeMobileMenu();
}

function navigate(item: NavItem) {
  closeMobileMenu();
  if (item.route) {
    router.push(item.route);
    return;
  }
  setPage(item.label);
}

function navigateToProfile() {
  setPage('My Profile');
}

async function handleLogout() {
  await logoutUser();
  await router.replace('/login');
}

onMounted(async () => {
  try {
    if (!auth.currentUser) {
      await router.replace('/login');
      return;
    }

    profile.value = await getUserProfile(auth.currentUser.uid);

    if (
      !profile.value ||
      !['admin', 'dost'].includes(profile.value.role) ||
      profile.value.status !== 'active'
    ) {
      await logoutUser();
      await router.replace('/login');
      return;
    }

  } catch (error) {
    console.error('Dashboard loading error:', error);
    await logoutUser();
    await router.replace('/login');
    return;
  }

  try {
    summary.value = await getReportSummary(true);
  } catch (error) {
    console.error('Could not load dashboard statistics:', error);
    summaryError.value = 'Dashboard totals could not be loaded. Open a workspace tool to continue.';
  } finally {
    summaryLoading.value = false;
  }
});
</script>

<style scoped>
.dashboard-content {
  --background: transparent;
}

.app-layout {
  min-height: 100%;
  display: flex;
  color: var(--mp-ink);
}

/* Sidebar */

.sidebar {
  width: 260px;
  min-width: 260px;
  background: var(--mp-night-canvas);
  color: var(--mp-night-text);
  border-right: 1px solid var(--mp-night-border);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding: 25px 17px;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 10;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 24px;
  border-bottom: 1px solid var(--mp-night-border);
}


.profile-mini {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 20px 8px;
  border-bottom: 1px solid var(--mp-night-border);
}

.avatar,
.topbar-avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
  font-weight: 700;
  font-size: var(--mp-text-sm);
}

.profile-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.profile-info strong {
  font-size: var(--mp-text-sm);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-info span {
  color: var(--mp-night-muted);
  font-size: var(--mp-text-sm);
}

.nav-label {
  color: var(--mp-night-muted);
  font-size: var(--mp-text-sm);
  font-weight: 600;
  margin: 22px 10px 10px;
}

.navigation {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-item {
  border: 1px solid transparent;
  background: transparent;
  color: var(--mp-night-muted);
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: var(--mp-radius-md);
  padding: 0 12px;
  text-align: left;
  font-size: var(--mp-text-sm);
  width: 100%;
  cursor: pointer;
  transition: background-color 180ms var(--mp-ease), color 180ms var(--mp-ease), border-color 180ms var(--mp-ease);
}

.nav-item ion-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.nav-item:hover {
  background: var(--mp-night-panel);
  color: var(--mp-night-text);
}

.nav-item.active {
  background: rgba(126, 200, 255, 0.14);
  border-color: rgba(126, 200, 255, 0.28);
  color: var(--mp-accent-bright);
  font-weight: 600;
}

.nav-badge {
  margin-left: auto;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  background: var(--mp-warn-ink);
  color: #ffffff;
  padding: 2px 8px;
  border-radius: var(--mp-radius-sm);
  font-variant-numeric: tabular-nums;
}

.sidebar-bottom {
  margin-top: auto;
  padding-top: 18px;
  border-top: 1px solid var(--mp-night-border);
}

.logout {
  color: #f8b4b4;
}

.sidebar-footer {
  font-size: var(--mp-text-sm);
  color: var(--mp-night-muted);
  padding: 18px 8px 0;
}

/* Main content */

.main-content {
  flex: 1;
  min-width: 0;
}

.topbar {
  min-height: 76px;
  padding: 14px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(243, 248, 255, 0.8);
  border-bottom: 1px solid var(--mp-border);
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  position: sticky;
  top: 0;
  z-index: 5;
}

.topbar-left,
.topbar-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.topbar-left :is(h1, h2) {
  color: var(--mp-ink);
  font-size: var(--mp-text-heading);
  margin: 0;
  font-weight: 700;
}

.topbar-left p {
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  margin: 0;
}

.system-status {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: var(--mp-text-sm);
  color: var(--mp-muted);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--mp-accent);
}

.notification-btn,
.mobile-menu-btn {
  width: 44px;
  height: 44px;
  background: var(--mp-glass-strong);
  color: var(--mp-ink);
  border: 1px solid var(--mp-glass-border);
  border-radius: var(--mp-radius-md);
  font-size: 19px;
  display: grid;
  place-items: center;
  cursor: pointer;
}

.mobile-menu-btn {
  display: none;
}

.page-container {
  padding: 32px 35px;
  max-width: 1400px;
  margin: auto;
}

.welcome-section {
  display: flex;
  justify-content: space-between;
  margin-bottom: 24px;
}

.welcome-section h1 {
  color: var(--mp-ink);
  font-size: clamp(1.75rem, 3.6vw, 2.25rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  margin: 0 0 8px;
}

.welcome-section p {
  color: var(--mp-muted);
  font-size: var(--mp-text-body);
  margin: 0;
}

/* Statistics */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.stat-card {
  padding: 20px;
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  border-radius: var(--mp-radius-lg);
  min-width: 0;
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.stat-top > span {
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  font-weight: 600;
}

.stat-icon,
.quick-icon {
  width: 37px;
  height: 37px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
  display: grid;
  place-items: center;
  font-size: 18px;
  flex-shrink: 0;
}

.stat-card h2 {
  font-size: clamp(1.5rem, 3vw, 1.875rem);
  font-weight: 700;
  color: var(--mp-ink);
  margin: 18px 0 6px;
}

.stat-card p {
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  margin: 0;
}

/* Dashboard content cards */

.dashboard-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 16px;
  margin-top: 20px;
}

.content-card {
  background: var(--mp-surface);
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-lg);
  padding: 22px;
}

.card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-heading h3,
.section-heading h3 {
  color: var(--mp-ink);
  font-size: var(--mp-text-heading);
  font-weight: 700;
  margin: 0 0 4px;
}

.card-heading p,
.section-heading p {
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  margin: 0;
}

.card-heading > ion-icon {
  font-size: 22px;
  color: var(--mp-accent);
}

.empty-state {
  min-height: 230px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 25px;
}

.empty-state > ion-icon {
  color: #a7bacb;
  font-size: 38px;
}

.empty-state h4 {
  color: #536b80;
  font-size: 12px;
  margin: 15px 0 7px;
}

.empty-state p {
  color: var(--mp-muted);
  font-size: 13px;
  max-width: 260px;
  line-height: 1.6;
}

.empty-state.compact {
  min-height: 230px;
}

/* Quick actions */

.quick-section {
  margin-top: 28px;
}

.section-heading {
  margin-bottom: 15px;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 15px;
}

.quick-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  background: var(--mp-surface);
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-lg);
  padding: 18px;
  text-align: left;
  cursor: pointer;
  transition: border-color 180ms var(--mp-ease), background-color 180ms var(--mp-ease);
}

.quick-card:hover {
  border-color: var(--mp-accent);
  background: var(--mp-bg);
}

.quick-card strong {
  font-size: var(--mp-text-body);
  color: var(--mp-ink);
}

.quick-card > span {
  color: var(--mp-muted);
  font-size: 13px;
}

/* Placeholder */

.module-placeholder {
  min-height: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.placeholder-icon {
  width: 65px;
  height: 65px;
  border-radius: var(--mp-radius-lg);
  background: #e7f1fc;
  color: var(--mp-accent);
  display: grid;
  place-items: center;
  font-size: 30px;
}

.module-placeholder h2 {
  color: var(--mp-ink);
  font-size: 22px;
  margin: 22px 0 8px;
}

.module-placeholder p {
  color: var(--mp-muted);
  font-size: 14px;
  margin-bottom: 20px;
}

.module-placeholder ion-button {
  --background: var(--mp-accent);
}

/* Responsive */

@media (max-width: 1100px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .quick-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 850px) {
  .sidebar {
    position: fixed;
    left: -280px;
    top: 0;
    height: 100%;
  }

  .sidebar.sidebar-open {
    left: 0;
  }

  .mobile-menu-btn {
    display: grid;
  }

  .topbar {
    padding: 15px 20px;
  }

  .page-container {
    padding: 25px 20px;
  }

  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 550px) {
  .topbar {
    padding: 12px;
  }

  .topbar-left {
    gap: 9px;
  }

  .topbar-left :is(h1, h2) {
    font-size: 14px;
  }

  .topbar-left p {
    font-size: 9px;
  }

  .system-status {
    display: none;
  }

  .page-container {
    padding: 22px 13px;
  }

  .welcome-section h1 {
    font-size: 22px;
  }

  .stats-grid {
    gap: 10px;
  }

  .stat-card {
    padding: 14px;
  }

  .stat-top > span {
    font-size: 9px;
  }

  .stat-card h2 {
    font-size: 23px;
  }

  .quick-grid {
    gap: 10px;
  }

  .quick-card {
    padding: 14px;
  }
}

.overview-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 16px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--mp-border);
}
.overview-stats div {
  background: transparent;
  border-left: 1px solid var(--mp-border);
  padding: 2px 0 2px 14px;
}
.overview-stats div:first-child {
  border-left: 0;
  padding-left: 0;
}
.overview-stats strong { display: block; font-size: clamp(1.375rem, 2.5vw, 1.75rem); color: var(--mp-ink); font-variant-numeric: tabular-nums; }
.overview-stats span { color: var(--mp-muted); font-size: var(--mp-text-sm); }
.module-panel { padding: 22px; }
.module-panel h3 { margin: 0 0 14px; color: var(--mp-ink); }
.profile-lines { display: grid; }
.profile-lines div { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--mp-border); }
.profile-lines span { color: var(--mp-muted); }
.profile-lines strong { color: var(--mp-ink); }
.sidebar { overflow-y: auto; overscroll-behavior: contain; padding-top: max(22px, var(--ion-safe-area-top, 0px)); padding-bottom: max(18px, var(--ion-safe-area-bottom, 0px)); }
.sidebar-scrim { display: none; }
.staff-priority { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
.staff-priority button { position: relative; display: grid; gap: 6px; background: var(--mp-night-canvas); border: 1px solid var(--mp-night-border); box-shadow: var(--mp-dark-glass-shadow); color: var(--mp-night-text); text-align: left; cursor: pointer; border-radius: var(--mp-radius-lg); padding: 18px 42px 18px 18px; transition: border-color 180ms var(--mp-ease), background-color 180ms var(--mp-ease); }
.staff-priority button:hover { border-color: var(--mp-accent-bright); background: var(--mp-night-panel); }
.staff-priority strong { font-size: clamp(1.5rem, 3vw, 1.75rem); color: var(--mp-accent-bright); }
.staff-priority span { line-height: 1.4; font-size: var(--mp-text-body); }
.staff-priority ion-icon { position: absolute; top: 20px; right: 16px; color: var(--mp-accent-bright); font-size: 20px; }
.main-content, .content-card { min-width: 0; }
.stat-card h2, .overview-stats strong { font-variant-numeric: tabular-nums; }
.nav-item { min-height: 44px; font-size: var(--mp-text-sm); }
.nav-item.active { color: var(--mp-accent-bright); }
.mobile-menu-btn { min-width: 44px; min-height: 44px; }
@media (min-width: 1101px) { .stats-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 850px) {
  .sidebar { visibility: hidden; transform: translateX(-100%); left: 0; transition: transform 180ms var(--mp-ease), visibility 180ms; max-width: calc(100% - 32px); }
  .sidebar.sidebar-open { visibility: visible; transform: translateX(0); }
  .sidebar-scrim { display: block; position: fixed; inset: 0; z-index: 9; background: rgba(7, 22, 51, 0.58); backdrop-filter: blur(4px); }
}
@media (max-width: 480px) {
  .staff-priority { grid-template-columns: minmax(0, 1fr); }
  .overview-stats div { border-left: 0; padding-left: 0; padding-top: 10px; border-top: 1px solid var(--mp-border); }
  .overview-stats div:first-child { border-top: 0; padding-top: 0; }
  .module-panel { padding: 13px; }
}
@supports (backdrop-filter: blur(1px)) {
  .stat-card, .content-card, .quick-card {
    background: var(--mp-glass);
    border-color: var(--mp-glass-border);
    box-shadow: var(--mp-glass-shadow);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
}
@media (prefers-reduced-motion: reduce) { .sidebar, .nav-item, .quick-card, .staff-priority button { transition: none; } }
.topbar-left :is(h1, h2) { font-size: clamp(16px, 3.5vw, 20px); }
.quick-card { min-height: 94px; }
</style>
