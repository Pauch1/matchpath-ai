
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

          <nav class="navigation" aria-label="Workspace navigation">
            <div v-for="group in navigationGroups" :key="group.title" class="nav-group">
              <div class="nav-label">{{ group.title }}</div>
              <button
                v-for="item in group.items"
                :key="item.label"
                class="nav-item"
                :class="{ active: activePage === item.label }"
                :aria-current="activePage === item.label ? 'page' : undefined"
                @click="navigate(item)"
              >
                <ion-icon :icon="item.icon" aria-hidden="true" />
                <span>{{ item.label }}</span>
                <span v-if="item.badge" class="nav-badge" aria-hidden="true">
                  {{ item.badge }}
                </span>
              </button>
            </div>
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
                  <p>Spot what is blocking each SETUP case and jump straight to the right queue.</p>
                </div>
                <button type="button" class="report-link-btn" @click="router.push('/reports')">
                  View aggregate stats in Reports &amp; Analytics →
                </button>
              </div>

              <workspace-skeleton v-if="summaryLoading" label="Loading workspace statistics" />
              <p v-else-if="summaryError" class="mp-feedback" role="alert">{{ summaryError }}</p>

              <!-- Action-First Casework Queues: Needs my review | Waiting on MSME | Ready for endorsement -->
              <section v-if="!summaryLoading" class="action-buckets" aria-label="Actionable SETUP queues">
                <article
                  v-for="bucket in dashboardBuckets"
                  :key="bucket.key"
                  class="content-card bucket-card"
                  :class="'bucket-tone-' + bucket.tone"
                >
                  <div class="bucket-top">
                    <div>
                      <span class="bucket-kicker">{{ bucket.label }}</span>
                      <strong class="bucket-count mp-metric">{{ bucket.items.length }}</strong>
                    </div>
                    <button
                      type="button"
                      class="bucket-open-link"
                      @click="openQueueBucket(bucket.key)"
                    >
                      Open queue →
                    </button>
                  </div>
                  <p class="bucket-desc">{{ bucket.description }}</p>

                  <ul v-if="bucket.items.length" class="bucket-cases">
                    <li v-for="entry in bucket.items.slice(0, 3)" :key="entry.app.id">
                      <button
                        type="button"
                        class="bucket-case-btn"
                        @click="openQueueCase(bucket.key, entry.app.id)"
                      >
                        <div class="bucket-case-top">
                          <strong>{{ entry.app.businessName }}</strong>
                          <span class="mini-stage">{{ entry.stageLabel }}</span>
                          <span class="mini-stage">{{ entry.trackLabel }}</span>
                        </div>
                        <small>{{ entry.action.blocker }}</small>
                      </button>
                    </li>
                  </ul>
                  <p v-else class="bucket-empty">No cases in this queue right now.</p>
                </article>
              </section>

              <!-- Secondary Action Counters (SETUP Pipeline, Pending Tech Reviews, Open Expert Cases) -->
              <section v-if="summary" class="staff-priority" aria-label="Needs attention">
                <button type="button" @click="openQueueBucket('all')"><strong class="mp-metric">{{ summary.rtecQueueCount ?? staffApps.length }}</strong><span>SETUP apps in pipeline</span><ion-icon :icon="checkmarkDoneOutline" aria-hidden="true" /></button>
                <button type="button" @click="setPage('Technology Recommendations')"><strong class="mp-metric">{{ summary.pendingReviews }}</strong><span>Recommendations awaiting review</span><ion-icon :icon="timeOutline" aria-hidden="true" /></button>
                <button type="button" @click="setPage('Assigned Cases')"><strong class="mp-metric">{{ summary.openCases }}</strong><span>Open cases</span><ion-icon :icon="pulseOutline" aria-hidden="true" /></button>
              </section>

              <!-- Common Technology Gaps & Potential Beneficiaries Analytics + Event-Driven Program Calls -->
              <div v-if="decisionAnalytics" class="analytics-grid">
                <section class="content-card">
                  <div class="card-heading">
                    <div>
                      <h3>Common Technology Gaps &amp; Potential Beneficiaries</h3>
                      <p>Aggregated across submitted MSME profiles, assessments, and SETUP cases.</p>
                    </div>
                    <ion-icon :icon="analyticsOutline" aria-hidden="true" />
                  </div>

                  <div class="beneficiary-kpis">
                    <div><strong>{{ decisionAnalytics.eligibleBeneficiariesCount }}</strong><span>SETUP-eligible MSMEs</span></div>
                    <div><strong>{{ decisionAnalytics.conditionalBeneficiariesCount }}</strong><span>Conditional / starter MSMEs</span></div>
                    <div><strong>{{ decisionAnalytics.totalApplications }}</strong><span>Active SETUP cases</span></div>
                  </div>

                  <div v-if="decisionAnalytics.commonGaps.length" class="gap-bars">
                    <h4>Top technical gap domains</h4>
                    <div v-for="gap in decisionAnalytics.commonGaps.slice(0, 5)" :key="gap.domain" class="bar-item">
                      <div class="bar-label">
                        <span>{{ gap.domain }}</span>
                        <strong class="mp-metric">{{ gap.count }} ({{ gap.percent }}%)</strong>
                      </div>
                      <div class="bar-track" aria-hidden="true">
                        <div class="bar-fill" :style="{ width: Math.max(8, gap.percent) + '%' }" />
                      </div>
                    </div>
                  </div>

                  <div v-if="decisionAnalytics.topSectors.length" class="gap-bars">
                    <h4>MSME priority sectors</h4>
                    <div v-for="sec in decisionAnalytics.topSectors.slice(0, 5)" :key="sec.sector" class="bar-item">
                      <div class="bar-label">
                        <span>{{ sec.sector }}</span>
                        <strong class="mp-metric">{{ sec.count }} ({{ sec.percent }}%)</strong>
                      </div>
                      <div class="bar-track" aria-hidden="true">
                        <div class="bar-fill sector-fill" :style="{ width: Math.max(8, sec.percent) + '%' }" />
                      </div>
                    </div>
                  </div>
                </section>

                <section class="content-card">
                  <div class="card-heading">
                    <div>
                      <h3>Event-Driven Assistance Program Calls</h3>
                      <p>Publishing a call automatically matches and notifies qualified MSMEs.</p>
                    </div>
                    <ion-icon :icon="bulbOutline" aria-hidden="true" />
                  </div>

                  <p v-if="callNotice" role="status" class="call-ok">{{ callNotice }}</p>
                  <p v-if="callError" role="alert" class="mp-feedback">{{ callError }}</p>

                  <ul v-if="programCalls.length" class="call-list">
                    <li v-for="c in programCalls.slice(0, 3)" :key="c.id">
                      <div>
                        <strong>{{ c.title }}</strong>
                        <small>{{ c.programTrack }} · Deadline: {{ c.deadline }} · Min {{ c.minYearsOperating }} yr(s)</small>
                      </div>
                    </li>
                  </ul>

                  <details class="call-drawer">
                    <summary>Publish new assistance call (auto-notify MSMEs)</summary>
                    <form class="call-form" @submit.prevent="submitProgramCall">
                      <label>
                        Call title
                        <input v-model.trim="callDraft.title" required maxlength="120" placeholder="e.g. Q2 2027 SETUP Equipment Window" />
                      </label>
                      <label>
                        Program track
                        <input v-model.trim="callDraft.programTrack" required maxlength="80" placeholder="e.g. SETUP 4.0 iFund / RSTL" />
                      </label>
                      <div class="call-row2">
                        <label>
                          Target sector
                          <select v-model="callDraft.sector">
                            <option value="all">All priority sectors</option>
                            <option v-for="s in sectorChoices" :key="s" :value="s">{{ s }}</option>
                          </select>
                        </label>
                        <label>
                          Target technical gap
                          <select v-model="callDraft.domain">
                            <option value="all">All domains</option>
                            <option v-for="d in domainChoices" :key="d" :value="d">{{ d }}</option>
                          </select>
                        </label>
                      </div>
                      <div class="call-row2">
                        <label>
                          Min years operating
                          <input v-model.number="callDraft.minYearsOperating" type="number" min="0" max="15" />
                        </label>
                        <label>
                          Deadline
                          <input v-model.trim="callDraft.deadline" placeholder="2027-06-30" />
                        </label>
                      </div>
                      <label>
                        Short summary
                        <textarea v-model.trim="callDraft.summary" required rows="2" placeholder="Describe who qualifies and what assistance is open" />
                      </label>

                      <div class="call-action-row">
                        <button
                          type="button"
                          class="preview-btn"
                          :disabled="previewingAudience || publishingCall"
                          @click="runAudiencePreview"
                        >
                          {{ previewingAudience ? 'Checking audience…' : 'Preview matched businesses' }}
                        </button>
                        <button type="submit" class="publish-btn" :disabled="publishingCall">
                          {{ publishingCall ? 'Publishing & matching…' : 'Publish & notify matched businesses' }}
                        </button>
                      </div>

                      <!-- Audience Preview Box (distinguishes targeting match from formal eligibility) -->
                      <div v-if="audiencePreview" class="audience-preview" role="status">
                        <div class="audience-head">
                          <strong>{{ audiencePreview.matchedCount }} matched business{{ audiencePreview.matchedCount === 1 ? '' : 'es' }}</strong>
                          <span class="audience-note">Targeting match only — not a formal eligibility decision</span>
                        </div>
                        <div class="audience-filters">
                          <span v-for="flt in audiencePreview.appliedFilters" :key="flt" class="flt-chip">{{ flt }}</span>
                        </div>
                        <ul v-if="audiencePreview.matchedBusinesses.length" class="audience-list">
                          <li v-for="biz in audiencePreview.matchedBusinesses" :key="biz.ownerUid">
                            <b>{{ biz.businessName }}</b> · {{ biz.sector }} · {{ biz.domain }} ({{ biz.yearsOperating }} yr)
                          </li>
                        </ul>
                        <p v-else class="audience-empty">No active MSME profiles match the selected filters yet.</p>
                      </div>
                    </form>
                  </details>
                </section>
              </div>

            </template>

            <!-- Working modules -->
            <section v-else-if="panel" class="content-card module-panel">
              <component
                :is="panel"
                :initial-bucket="activePage === 'SETUP Approvals' ? queueInitialBucket : undefined"
                :initial-app-id="activePage === 'SETUP Approvals' ? queueInitialAppId : undefined"
                @open-chat="openCaseChat"
                @updated="refreshDashboardData"
              />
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
import { computed, nextTick, onMounted, reactive, ref, watch, type Component } from 'vue';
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
  checkmarkDoneOutline,
  analyticsOutline,
  pulseOutline,
  bulbOutline,
  chatbubblesOutline,
  libraryOutline
} from 'ionicons/icons';

import { auth } from '@/services/apiClient';
import { getUserProfile, logoutUser } from '@/services/authService';
import { openChatbotDrawer } from '@/services/chatbotDrawerState';
import { applicationStageLabel, applicationTrack, SERVICE_TRACKS, summarizeCaseAction } from '@/services/dostWorkflow';
import { BUSINESS_SECTORS, TECHNICAL_DOMAINS } from '@/services/marketScoping';
import {
  getGrantDecisionAnalytics,
  listProgramCalls,
  listStaffApplications,
  previewProgramCallAudience,
  publishProgramCall
} from '@/services/staffService';
import { asError, getReportSummary } from '@/services/workspaceService';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import BrandLockup from '@/components/BrandLockup.vue';
import MsmeTable from '@/components/staff/MsmeTable.vue';
import AssessmentTable from '@/components/staff/AssessmentTable.vue';
import RecommendationReview from '@/components/staff/RecommendationReview.vue';
import CaseManager from '@/components/staff/CaseManager.vue';
import SetupPipelineManager from '@/components/staff/SetupPipelineManager.vue';
import UserManagement from '@/components/staff/UserManagement.vue';

import type { UserProfile } from '@/types/auth';
import type {
  AssistanceProgramCall,
  BusinessSectorLabel,
  GrantDecisionAnalytics,
  ProgramCallAudiencePreview,
  SetupApplication,
  TechnicalDomainLabel
} from '@/types/workspace';

type QueueBucketFilter = 'all' | 'needs-review' | 'waiting-msme' | 'ready-endorsement';

const router = useRouter();

const profile = ref<UserProfile | null>(null);
const activePage = ref('Dashboard');
const queueInitialBucket = ref<QueueBucketFilter>('all');
const queueInitialAppId = ref('');
const mobileMenu = ref(false);
const mobileMenuButton = ref<HTMLButtonElement | null>(null);
const summaryLoading = ref(true);
const summaryError = ref('');
const summary = ref<Awaited<ReturnType<typeof getReportSummary>> | null>(null);
const staffApps = ref<SetupApplication[]>([]);
const decisionAnalytics = ref<GrantDecisionAnalytics | null>(null);
const programCalls = ref<AssistanceProgramCall[]>([]);
const audiencePreview = ref<ProgramCallAudiencePreview | null>(null);
const previewingAudience = ref(false);
const publishingCall = ref(false);
const callNotice = ref('');
const callError = ref('');

const sectorChoices = BUSINESS_SECTORS.filter((s) => s !== 'Needs classification');
const domainChoices = TECHNICAL_DOMAINS.filter((d) => d !== 'Needs classification');

const callDraft = reactive<{
  title: string;
  programTrack: string;
  sector: BusinessSectorLabel | 'all';
  domain: TechnicalDomainLabel | 'all';
  minYearsOperating: number;
  deadline: string;
  summary: string;
}>({
  title: '',
  programTrack: 'SETUP 4.0 iFund',
  sector: 'all',
  domain: 'all',
  minYearsOperating: 0,
  deadline: '2027-06-30',
  summary: ''
});

watch(
  () => [callDraft.sector, callDraft.domain, callDraft.minYearsOperating],
  () => {
    audiencePreview.value = null;
  }
);

const evaluatedApps = computed(() =>
  staffApps.value.map((app) => ({
    app,
    stageLabel: applicationStageLabel(app),
    trackLabel: SERVICE_TRACKS[applicationTrack(app)].label,
    action: summarizeCaseAction(app)
  }))
);

const dashboardBuckets = computed(() => [
  {
    key: 'needs-review' as const,
    label: 'Needs my review',
    tone: 'amber',
    description: 'Submitted proofs, pending PSTO receipt, or active RTEC evaluation.',
    items: evaluatedApps.value.filter((item) => item.action.bucket === 'needs-review')
  },
  {
    key: 'waiting-msme' as const,
    label: 'Waiting on MSME',
    tone: 'slate',
    description: 'Missing required documents or returned for proponent corrections.',
    items: evaluatedApps.value.filter((item) => item.action.bucket === 'waiting-msme')
  },
  {
    key: 'ready-endorsement' as const,
    label: 'Ready for endorsement',
    tone: 'green',
    description: 'All required proofs verified and physical PSTO dossier recorded.',
    items: evaluatedApps.value.filter((item) => item.action.bucket === 'ready-endorsement')
  }
]);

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
type NavGroup = { title: string; items: NavItem[] };

const actionableSetupCount = computed(
  () =>
    evaluatedApps.value.filter(
      (i) => i.action.bucket === 'needs-review' || i.action.bucket === 'ready-endorsement'
    ).length
);

const navigationGroups = computed<NavGroup[]>(() => {
  const isAdmin = role.value === 'admin';
  const groups: NavGroup[] = [
    {
      title: 'Casework',
      items: [
        { label: 'Dashboard', icon: gridOutline },
        {
          label: 'SETUP Approvals',
          icon: checkmarkDoneOutline,
          badge: actionableSetupCount.value || undefined
        },
        {
          label: 'Technology Recommendations',
          icon: hardwareChipOutline,
          badge: summary.value?.pendingReviews || undefined
        },
        {
          label: 'Assigned Cases',
          icon: peopleOutline,
          badge: summary.value?.openCases || undefined
        },
        { label: 'Assessments', icon: clipboardOutline }
      ]
    },
    {
      title: 'Programs',
      items: [
        { label: isAdmin ? 'MSME Management' : 'MSME Applications', icon: businessOutline },
        { label: 'Directory', icon: libraryOutline, route: '/directory' },
        { label: 'Chatbot', icon: chatbubblesOutline }
      ]
    },
    {
      title: 'Reports',
      items: [
        { label: isAdmin ? 'Reports & Analytics' : 'Reports', icon: isAdmin ? analyticsOutline : documentTextOutline, route: '/reports' }
      ]
    }
  ];

  if (isAdmin) {
    groups.push({
      title: 'Administration',
      items: [{ label: 'User Management', icon: peopleOutline }]
    });
  }
  return groups;
});

const navigation = computed(() => navigationGroups.value.flatMap((g) => g.items));

const PANELS: Record<string, Component> = {
  'User Management': UserManagement,
  'MSME Management': MsmeTable,
  'MSME Applications': MsmeTable,
  'SETUP Approvals': SetupPipelineManager,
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
  if (page === 'Dashboard') {
    void refreshDashboardData();
  }
}

function openQueueBucket(bucket: QueueBucketFilter) {
  queueInitialBucket.value = bucket;
  queueInitialAppId.value = '';
  setPage('SETUP Approvals');
}

function openQueueCase(bucket: QueueBucketFilter, applicationId: string) {
  queueInitialBucket.value = bucket;
  queueInitialAppId.value = applicationId;
  setPage('SETUP Approvals');
}

function openCaseChat(applicationId: string) {
  closeMobileMenu();
  openChatbotDrawer(applicationId);
}

async function runAudiencePreview() {
  if (previewingAudience.value) return;
  previewingAudience.value = true;
  callError.value = '';
  try {
    audiencePreview.value = await previewProgramCallAudience({
      targetSectors: callDraft.sector === 'all' ? [] : [callDraft.sector],
      targetDomains: callDraft.domain === 'all' ? [] : [callDraft.domain],
      minYearsOperating: Number(callDraft.minYearsOperating) || 0
    });
  } catch (error) {
    callError.value = asError(error);
  } finally {
    previewingAudience.value = false;
  }
}

async function submitProgramCall() {
  if (publishingCall.value || !callDraft.title || !callDraft.summary) return;
  publishingCall.value = true;
  callError.value = '';
  callNotice.value = '';
  try {
    const result = await publishProgramCall({
      title: callDraft.title,
      programTrack: callDraft.programTrack || 'DOST Assistance',
      targetSectors: callDraft.sector === 'all' ? [] : [callDraft.sector],
      targetDomains: callDraft.domain === 'all' ? [] : [callDraft.domain],
      minYearsOperating: Number(callDraft.minYearsOperating) || 0,
      deadline: callDraft.deadline || 'Open rolling intake',
      summary: callDraft.summary
    });
    programCalls.value = [result.call, ...programCalls.value];
    callNotice.value = `Published "${result.call.title}" — notified ${result.matchedCount} matched business(es).`;
    callDraft.title = '';
    callDraft.summary = '';
    audiencePreview.value = null;
  } catch (error) {
    callError.value = asError(error);
  } finally {
    publishingCall.value = false;
  }
}

function navigate(item: NavItem) {
  closeMobileMenu();
  if (item.label === 'Chatbot') {
    openChatbotDrawer();
    return;
  }
  if (item.route) {
    router.push(item.route);
    return;
  }
  if (item.label === 'SETUP Approvals') {
    queueInitialBucket.value = 'all';
    queueInitialAppId.value = '';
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

async function refreshDashboardData() {
  try {
    const [reportSummary, analytics, calls, applications] = await Promise.all([
      getReportSummary(true),
      getGrantDecisionAnalytics().catch(() => null),
      listProgramCalls().catch(() => []),
      listStaffApplications().catch(() => [])
    ]);
    summary.value = reportSummary;
    decisionAnalytics.value = analytics;
    programCalls.value = calls;
    staffApps.value = applications;
  } catch (error) {
    console.error('Could not load dashboard statistics:', error);
    summaryError.value = 'Dashboard totals could not be loaded. Open a workspace tool to continue.';
  } finally {
    summaryLoading.value = false;
  }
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

  await refreshDashboardData();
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

.analytics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 16px;
  margin-top: 20px;
}

.beneficiary-kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.beneficiary-kpis > div {
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 3px;
}

.beneficiary-kpis strong {
  font-size: 1.35rem;
  color: var(--mp-ink);
  font-variant-numeric: tabular-nums;
}

.beneficiary-kpis span {
  font-size: 0.78rem;
  color: var(--mp-muted);
}

.gap-bars {
  margin-top: 14px;
  display: grid;
  gap: 8px;
}

.gap-bars h4 {
  margin: 0;
  font-size: var(--mp-text-sm);
  color: var(--mp-ink);
}

.bar-item {
  display: grid;
  gap: 4px;
}

.bar-label {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.82rem;
  color: var(--mp-ink);
}

.bar-track {
  height: 8px;
  border-radius: 999px;
  background: var(--mp-surface-subtle);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--mp-accent);
  transition: width 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.sector-fill {
  background: #0d5bb5;
}

.call-list {
  list-style: none;
  margin: 12px 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

.call-list li {
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
}

.call-list strong {
  display: block;
  font-size: var(--mp-text-sm);
  color: var(--mp-ink);
}

.call-list small {
  font-size: 0.8rem;
  color: var(--mp-muted);
}

.call-ok {
  margin: 10px 0 0;
  padding: 9px 12px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-ok-bg);
  color: var(--mp-ok-ink);
  font-size: var(--mp-text-sm);
  font-weight: 600;
}

.call-drawer {
  margin-top: 10px;
}

.call-drawer summary {
  cursor: pointer;
  font-size: var(--mp-text-sm);
  font-weight: 700;
  color: var(--mp-accent);
}

.call-form {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.call-form label {
  display: grid;
  gap: 4px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--mp-ink);
}

.call-form input,
.call-form select,
.call-form textarea {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: var(--mp-text-sm);
}

.call-row2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.publish-btn {
  min-height: 42px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--mp-radius-md);
  background: var(--mp-accent);
  color: #ffffff;
  font: inherit;
  font-size: var(--mp-text-sm);
  font-weight: 700;
  cursor: pointer;
}

.publish-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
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

.nav-group + .nav-group {
  margin-top: 10px;
}

.report-link-btn {
  align-self: flex-start;
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-surface);
  color: var(--mp-accent);
  border-radius: var(--mp-radius-md);
  padding: 9px 14px;
  font: inherit;
  font-size: var(--mp-text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.report-link-btn:hover {
  border-color: var(--mp-accent);
  background: var(--mp-accent-soft);
}

.action-buckets {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 18px;
}

@media (max-width: 1020px) {
  .action-buckets {
    grid-template-columns: 1fr;
  }
}

.bucket-card {
  display: grid;
  gap: 10px;
  align-content: start;
  border-top: 3px solid var(--mp-accent);
}

.bucket-card.bucket-tone-amber {
  border-top-color: var(--mp-warn-ink);
}

.bucket-card.bucket-tone-green {
  border-top-color: var(--mp-ok-ink);
}

.bucket-card.bucket-tone-slate {
  border-top-color: var(--mp-muted);
}

.bucket-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.bucket-kicker {
  display: block;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--mp-muted);
}

.bucket-count {
  display: block;
  margin-top: 2px;
  font-size: 1.75rem;
  line-height: 1.1;
  color: var(--mp-ink);
}

.bucket-open-link {
  border: 0;
  background: transparent;
  padding: 4px 0;
  color: var(--mp-accent);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
}

.bucket-open-link:hover {
  text-decoration: underline;
}

.bucket-desc {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--mp-muted);
}

.bucket-cases {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

.bucket-case-btn {
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface-subtle);
  font: inherit;
  cursor: pointer;
  display: grid;
  gap: 3px;
  transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.bucket-case-btn:hover {
  border-color: var(--mp-accent);
  background: var(--mp-glass-tint);
}

.bucket-case-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.bucket-case-top strong {
  font-size: 0.86rem;
  color: var(--mp-ink);
}

.mini-stage {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--mp-accent);
  white-space: nowrap;
}

.bucket-case-btn small {
  font-size: 0.78rem;
  line-height: 1.4;
  color: var(--mp-muted);
}

.bucket-empty {
  margin: 0;
  font-size: 0.82rem;
  color: var(--mp-muted);
  font-style: italic;
}

.call-action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preview-btn {
  min-height: 40px;
  padding: 0 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-accent);
  background: var(--mp-surface);
  color: var(--mp-accent);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
}

.preview-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.audience-preview {
  padding: 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  display: grid;
  gap: 8px;
}

.audience-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.audience-head strong {
  font-size: 0.9rem;
  color: var(--mp-ink);
}

.audience-note {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--mp-warn-ink);
}

.audience-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.flt-chip {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mp-surface);
  border: 1px solid var(--mp-border);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--mp-ink);
}

.audience-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
  font-size: 0.82rem;
  color: var(--mp-ink);
}

.audience-empty {
  margin: 0;
  font-size: 0.82rem;
  color: var(--mp-muted);
}
</style>
