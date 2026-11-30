
<template>
  <ion-page>
    <ion-content :fullscreen="true" class="dashboard-content">

      <div class="app-layout">

        <!-- Sidebar -->
        <aside class="sidebar" :class="{ 'sidebar-open': mobileMenu }">

          <div class="sidebar-brand">
            <div class="brand-icon">TA</div>
            <div>
              <h2>TechAssist AI</h2>
              <span>DOST Management Portal</span>
            </div>
          </div>

          <div class="profile-mini">
            <div class="avatar">{{ initials }}</div>
            <div class="profile-info">
              <strong>{{ profile?.fullName }}</strong>
              <span>{{ roleLabel }}</span>
            </div>
          </div>

          <div class="nav-label">MAIN MENU</div>

          <nav class="navigation">
            <button
              v-for="item in navigation"
              :key="item.label"
              class="nav-item"
              :class="{ active: activePage === item.label }"
              @click="navigate(item)"
            >
              <ion-icon :icon="item.icon" />
              <span>{{ item.label }}</span>
              <span v-if="item.badge" class="nav-badge">
                {{ item.badge }}
              </span>
            </button>
          </nav>

          <div class="sidebar-bottom">
            <button class="nav-item" @click="navigateToProfile">
              <ion-icon :icon="personOutline" />
              <span>My Profile</span>
            </button>

            <button class="nav-item logout" @click="handleLogout">
              <ion-icon :icon="logOutOutline" />
              <span>Sign Out</span>
            </button>

            <div class="sidebar-footer">
              © 2026 DOST TechAssist AI
            </div>
          </div>
        </aside>

        <!-- Main content -->
        <main class="main-content">

          <header class="topbar">
            <div class="topbar-left">
              <button class="mobile-menu-btn" @click="mobileMenu = !mobileMenu">
                <ion-icon :icon="menuOutline" />
              </button>

              <div>
                <h2>{{ activePage }}</h2>
                <p>Welcome to your management workspace.</p>
              </div>
            </div>

            <div class="topbar-right">
              <div class="system-status">
                <span class="status-dot"></span>
                System Online
              </div>

              <button class="notification-btn" aria-label="Notifications">
                <ion-icon :icon="notificationsOutline" />
              </button>

              <div class="topbar-avatar">{{ initials }}</div>
            </div>
          </header>

          <div class="page-container">

            <!-- Dashboard -->
            <template v-if="activePage === 'Dashboard'">

              <div class="welcome-section">
                <div>
                  <div class="section-eyebrow">
                    {{ roleLabel.toUpperCase() }} WORKSPACE
                  </div>

                  <h1>
                    Good day, {{ firstName }}!
                  </h1>

                  <p>
                    Here's an overview of your DOST TechAssist AI workspace.
                  </p>
                </div>
              </div>

              <!-- Statistics -->
              <div class="stats-grid">

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Total MSMEs</span>
                    <div class="stat-icon blue">
                      <ion-icon :icon="businessOutline" />
                    </div>
                  </div>
                  <h2>{{ summary?.businessCount ?? '—' }}</h2>
                  <p>Registered businesses</p>
                </div>

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Pending Reviews</span>
                    <div class="stat-icon orange">
                      <ion-icon :icon="timeOutline" />
                    </div>
                  </div>
                  <h2>{{ summary?.pendingReviews ?? '—' }}</h2>
                  <p>Recommendations awaiting DOST review</p>
                </div>

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Assessments</span>
                    <div class="stat-icon green">
                      <ion-icon :icon="checkmarkCircleOutline" />
                    </div>
                  </div>
                  <h2>{{ summary?.assessmentCount ?? '—' }}</h2>
                  <p>Submitted by MSMEs</p>
                </div>

                <div class="stat-card">
                  <div class="stat-top">
                    <span>Technology Matches</span>
                    <div class="stat-icon purple">
                      <ion-icon :icon="hardwareChipOutline" />
                    </div>
                  </div>
                  <h2>{{ summary?.recommendationCount ?? '—' }}</h2>
                  <p>Recommendations generated</p>
                </div>

              </div>

              <!-- Main dashboard grid -->
              <div class="dashboard-grid">

                <section class="content-card overview-card">
                  <div class="card-heading">
                    <div>
                      <h3>Assessment Overview</h3>
                      <p>Assessment records will appear here.</p>
                    </div>
                    <ion-icon :icon="analyticsOutline" />
                  </div>

                  <div v-if="summary" class="overview-stats">
                    <div><strong>{{ summary.averageScore }}%</strong><span>Average readiness score</span></div>
                    <div><strong>{{ summary.approvedReviews }}</strong><span>Approved recommendations</span></div>
                    <div><strong>{{ summary.pendingReviews }}</strong><span>Awaiting your review</span></div>
                  </div>
                  <div v-else class="empty-state">
                    <ion-icon :icon="barChartOutline" />
                    <h4>No assessment data yet</h4>
                    <p>Assessment statistics will be displayed once MSME records are available.</p>
                  </div>
                </section>

                <section class="content-card activity-card">
                  <div class="card-heading">
                    <div>
                      <h3>Case Tracking</h3>
                      <p>Expert referrals in progress.</p>
                    </div>
                    <ion-icon :icon="pulseOutline" />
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
                  <h3>Quick Actions</h3>
                  <p>Access your frequently used features.</p>
                </div>

                <div class="quick-grid">

                  <button
                    class="quick-card"
                    @click="setPage(role === 'admin' ? 'User Management' : 'MSME Applications')"
                  >
                    <div class="quick-icon blue">
                      <ion-icon :icon="peopleOutline" />
                    </div>
                    <strong>
                      {{ role === 'admin' ? 'Manage Users' : 'MSME Applications' }}
                    </strong>
                    <span>Open management</span>
                  </button>

                  <button
                    class="quick-card"
                    @click="setPage('Assessments')"
                  >
                    <div class="quick-icon orange">
                      <ion-icon :icon="clipboardOutline" />
                    </div>
                    <strong>Assessments</strong>
                    <span>Manage assessments</span>
                  </button>

                  <button
                    class="quick-card"
                    @click="setPage('Technology Recommendations')"
                  >
                    <div class="quick-icon purple">
                      <ion-icon :icon="bulbOutline" />
                    </div>
                    <strong>Technology Matching</strong>
                    <span>Review solutions</span>
                  </button>

                  <button
                    class="quick-card"
                    @click="router.push('/reports')"
                  >
                    <div class="quick-icon green">
                      <ion-icon :icon="documentTextOutline" />
                    </div>
                    <strong>Generate Reports</strong>
                    <span>View reporting</span>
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
                <ion-icon :icon="currentIcon" />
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
        </main>

      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, type Component } from 'vue';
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
  settingsOutline,
  personOutline,
  logOutOutline,
  menuOutline,
  notificationsOutline,
  timeOutline,
  checkmarkCircleOutline,
  analyticsOutline,
  barChartOutline,
  pulseOutline,
  bulbOutline,
  chatbubblesOutline,
  libraryOutline
} from 'ionicons/icons';

import { auth } from '@/firebase';
import { getUserProfile, logoutUser } from '@/services/authService';
import { getReportSummary } from '@/services/workspaceService';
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

function setPage(page: string) {
  activePage.value = page;
  mobileMenu.value = false;
}

function navigate(item: NavItem) {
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
  }
});
</script>

<style scoped>
.dashboard-content {
  --background: #f4f7fb;
}

.app-layout {
  min-height: 100%;
  display: flex;
  color: #263b50;
}

/* Sidebar */

.sidebar {
  width: 260px;
  min-width: 260px;
  background: #102a43;
  color: white;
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
  padding: 0 8px 27px;
  border-bottom: 1px solid rgba(255,255,255,.12);
}

.brand-icon {
  height: 43px;
  width: 43px;
  background: white;
  color: #102a43;
  border-radius: 11px;
  display: grid;
  place-items: center;
  font-size: 15px;
  font-weight: 900;
}

.sidebar-brand h2 {
  font-size: 15px;
  margin: 0 0 4px;
  font-weight: 800;
}

.sidebar-brand span {
  font-size: 9px;
  color: #a9bed1;
}

.profile-mini {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 22px 8px;
  border-bottom: 1px solid rgba(255,255,255,.12);
}

.avatar,
.topbar-avatar {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #d8ebff;
  color: #164e78;
  font-weight: 800;
  font-size: 12px;
}

.profile-info {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.profile-info strong {
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-info span {
  color: #a9bed1;
  font-size: 10px;
}

.nav-label {
  color: #8da7bd;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 1.4px;
  margin: 25px 10px 12px;
}

.navigation {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.nav-item {
  border: none;
  background: transparent;
  color: #c7d6e4;
  min-height: 44px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 8px;
  padding: 0 12px;
  text-align: left;
  font-size: 11px;
  width: 100%;
  cursor: pointer;
  transition: .2s;
}

.nav-item ion-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.nav-item:hover {
  background: rgba(255,255,255,.08);
  color: white;
}

.nav-item.active {
  background: #1769aa;
  color: white;
  font-weight: 700;
}

.nav-badge {
  margin-left: auto;
  font-size: 9px;
  background: #e99b36;
  color: white;
  padding: 3px 7px;
  border-radius: 10px;
}

.sidebar-bottom {
  margin-top: auto;
  padding-top: 20px;
  border-top: 1px solid rgba(255,255,255,.12);
}

.logout {
  color: #ffb5ae;
}

.sidebar-footer {
  font-size: 9px;
  color: #8199ad;
  padding: 20px 8px 0;
}

/* Main content */

.main-content {
  flex: 1;
  min-width: 0;
}

.topbar {
  min-height: 83px;
  padding: 15px 35px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: white;
  border-bottom: 1px solid #e8edf3;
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

.topbar-left h2 {
  color: #102a43;
  font-size: 17px;
  margin: 0 0 5px;
  font-weight: 800;
}

.topbar-left p {
  color: #8a9bad;
  font-size: 10px;
  margin: 0;
}

.system-status {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 10px;
  color: #536b80;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #21a675;
}

.notification-btn,
.mobile-menu-btn {
  width: 36px;
  height: 36px;
  background: #f3f6fa;
  color: #536b80;
  border: none;
  border-radius: 8px;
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
  max-width: 1600px;
  margin: auto;
}

.welcome-section {
  display: flex;
  justify-content: space-between;
  margin-bottom: 26px;
}

.section-eyebrow {
  color: #1769aa;
  font-size: 9px;
  letter-spacing: 1.4px;
  font-weight: 800;
  margin-bottom: 10px;
}

.welcome-section h1 {
  color: #102a43;
  font-size: 27px;
  font-weight: 850;
  margin: 0 0 9px;
}

.welcome-section p {
  color: #8292a3;
  font-size: 12px;
  margin: 0;
}

/* Statistics */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 17px;
}

.stat-card {
  padding: 20px;
  border: 1px solid #e8edf3;
  background: white;
  border-radius: 12px;
  min-width: 0;
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}

.stat-top > span {
  color: #718096;
  font-size: 10px;
  font-weight: 600;
}

.stat-icon,
.quick-icon {
  width: 37px;
  height: 37px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  font-size: 18px;
  flex-shrink: 0;
}

.blue {
  background: #e7f1fc;
  color: #1769aa;
}

.orange {
  background: #fff2df;
  color: #d88a22;
}

.green {
  background: #e3f6ed;
  color: #21966a;
}

.purple {
  background: #f0eaff;
  color: #7954c8;
}

.stat-card h2 {
  font-size: 27px;
  font-weight: 850;
  color: #102a43;
  margin: 20px 0 6px;
}

.stat-card p {
  color: #9aa9b8;
  font-size: 10px;
  margin: 0;
}

/* Dashboard content cards */

.dashboard-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 18px;
  margin-top: 22px;
}

.content-card {
  background: white;
  border: 1px solid #e8edf3;
  border-radius: 12px;
  padding: 22px;
}

.card-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-heading h3,
.section-heading h3 {
  color: #102a43;
  font-size: 14px;
  font-weight: 800;
  margin: 0 0 6px;
}

.card-heading p,
.section-heading p {
  color: #95a3b1;
  font-size: 10px;
  margin: 0;
}

.card-heading > ion-icon {
  font-size: 22px;
  color: #1769aa;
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
  color: #9aa9b8;
  font-size: 10px;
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
  background: white;
  border: 1px solid #e8edf3;
  border-radius: 11px;
  padding: 19px;
  text-align: left;
  cursor: pointer;
  transition: .2s;
}

.quick-card:hover {
  border-color: #1769aa;
  transform: translateY(-2px);
}

.quick-card strong {
  font-size: 11px;
  color: #243b53;
}

.quick-card > span {
  color: #95a3b1;
  font-size: 10px;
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
  border-radius: 15px;
  background: #e7f1fc;
  color: #1769aa;
  display: grid;
  place-items: center;
  font-size: 30px;
}

.module-placeholder h2 {
  color: #102a43;
  font-size: 22px;
  margin: 22px 0 8px;
}

.module-placeholder p {
  color: #8292a3;
  font-size: 12px;
  margin-bottom: 20px;
}

.module-placeholder ion-button {
  --background: #1769aa;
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
    transition: left .25s;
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

  .topbar-left h2 {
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

.overview-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 14px; margin-top: 8px; }
.overview-stats div { background: #f5f8fb; border-radius: 12px; padding: 16px; }
.overview-stats strong { display: block; font-size: 28px; color: #102a43; }
.overview-stats span { color: #718096; font-size: 13px; }
.module-panel { padding: 22px; }
.module-panel h3 { margin: 0 0 14px; color: #102a43; }
.profile-lines { display: grid; }
.profile-lines div { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid #edf1f5; }
.profile-lines span { color: #718096; }
.profile-lines strong { color: #102a43; }
</style>
