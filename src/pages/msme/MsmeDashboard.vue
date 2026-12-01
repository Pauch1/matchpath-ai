<template>
  <ion-page>
    <workspace-header title="MSME workspace" :show-msme-nav="true"><template #actions><sign-out-button /></template></workspace-header>
    <ion-content class="ion-padding">
      <div class="page">
        <header class="mp-intro">
          <h1>Welcome, {{ firstName }}</h1>
          <p v-if="profile">
            {{ profile.businessName }} · {{ profile.industry || 'Industry not set' }}
            <template v-if="profile.employeeCount"> · {{ profile.employeeCount }} staff</template>
            · DOST-MIMAROPA / {{ pstoLabel }} support
          </p>
          <p v-else>
            {{ account?.organization || 'Your MSME workspace' }} · Complete 3 quick steps (~5 min) for DOST-reviewed technology matches.
          </p>
        </header>

        <workspace-skeleton v-if="loading" label="Loading your workspace" />
        <div v-else-if="error" class="mp-error-box">
          <p role="alert" class="mp-feedback">{{ error }}</p>
          <ion-button fill="outline" @click="loadWorkspace">Try again</ion-button>
        </div>

        <template v-else>
          <section class="next-action" aria-label="Recommended next action">
            <div class="hero-copy">
              <h2>{{ heroState.title }}</h2>
              <p>{{ heroState.description }}</p>
            </div>
            <div class="hero-actions">
              <ion-button :router-link="heroState.path">{{ heroState.action }}</ion-button>
              <ion-button
                v-if="recommendations.length"
                fill="outline"
                router-link="/msme/assessment"
                class="hero-secondary"
              >
                Start new assessment
              </ion-button>
            </div>
          </section>

          <section v-if="notifications.length" aria-labelledby="alerts-heading" class="alerts-section">
            <div class="section-head">
              <h2 id="alerts-heading">Assistance program matches &amp; alerts</h2>
              <span class="section-note">
                {{ unreadCount ? `${unreadCount} unread` : 'All caught up' }}
              </span>
            </div>
            <div class="alert-list">
              <article
                v-for="item in notifications.slice(0, 4)"
                :key="item.id"
                class="mp-detail alert-card"
                :class="{ unread: !item.read }"
              >
                <div class="alert-top">
                  <div>
                    <strong>{{ item.title }}</strong>
                    <span v-if="item.programTrack" class="mp-pill">{{ item.programTrack }}</span>
                  </div>
                  <button
                    v-if="!item.read"
                    type="button"
                    class="mark-read-btn"
                    @click="dismissNotification(item.id)"
                  >
                    Mark read
                  </button>
                </div>
                <p class="alert-msg">{{ item.message }}</p>
                <router-link :to="item.actionRoute" class="hub-link">{{ item.actionLabel }}</router-link>
              </article>
            </div>
          </section>

          <section aria-labelledby="journey-heading" class="journey">
            <div class="section-head">
              <h2 id="journey-heading">Your progress</h2>
              <span class="section-note">{{ completedStepCount }} of 3 complete</span>
            </div>
            <ol class="stage-list">
              <li
                v-for="(step, idx) in steps"
                :key="step.path"
                :aria-current="nextStep.path === step.path && !step.done ? 'step' : undefined"
              >
                <router-link :to="step.path" class="stage-card">
                  <div class="stage-top">
                    <span class="stage-num" aria-hidden="true">{{ idx + 1 }}</span>
                    <span class="stage-status" :class="step.pillTone">{{ step.statusLabel }}</span>
                  </div>
                  <strong>{{ step.name }}</strong>
                  <span class="stage-summary">{{ step.summary }}</span>
                </router-link>
              </li>
            </ol>
          </section>

          <section v-if="recommendations.length || cases.length" aria-labelledby="review-heading" class="hub-section">
            <div class="section-head">
              <h2 id="review-heading">DOST review and referrals</h2>
              <span v-if="totalWeeks" class="section-note">{{ totalWeeks }}-week indicative pathway</span>
            </div>
            <div class="hub-grid">
              <article v-if="recommendations.length" class="mp-detail hub-card">
                <h3>Technology review status</h3>
                <div class="hub-counts">
                  <span class="mp-pill ok">{{ approvedCount }} Approved</span>
                  <span class="mp-pill warn">{{ pendingCount }} Pending DOST review</span>
                  <span v-if="rejectedCount" class="mp-pill danger">{{ rejectedCount }} Not recommended</span>
                </div>
                <p v-if="latestNote" class="hub-note"><b>Latest DOST note:</b> {{ latestNote }}</p>
                <p v-else class="hub-note">
                  Authorized DOST personnel verify costs, utilities, and suitability before interventions move forward.
                </p>
                <router-link to="/msme/technology-matching" class="hub-link">Compare matches and pathway</router-link>
              </article>

              <article class="mp-detail hub-card">
                <h3>Expert referrals</h3>
                <template v-if="cases.length">
                  <ul class="case-list">
                    <li v-for="c in cases.slice(0, 2)" :key="c.id">
                      <div>
                        <strong>{{ c.title }}</strong>
                        <small>{{ c.category }}</small>
                      </div>
                      <span class="mp-pill" :class="c.status === 'resolved' ? 'ok' : c.status === 'in-progress' ? '' : 'warn'">
                        {{ c.status }}
                      </span>
                    </li>
                  </ul>
                  <p v-if="cases[0]?.notes" class="hub-note"><b>Expert update:</b> {{ cases[0].notes }}</p>
                </template>
                <p v-else class="hub-note">
                  No expert referral is assigned yet. Browse verified experts or wait for {{ pstoLabel }} review.
                </p>
                <router-link to="/directory" class="hub-link">Browse experts and programs</router-link>
              </article>
            </div>
          </section>

          <section aria-labelledby="resources-heading" class="resources-section">
            <div class="section-head">
              <h2 id="resources-heading">Support &amp; records</h2>
            </div>
            <div class="resources">
              <router-link to="/msme/setup-application" class="resource-row">
                <ion-icon :icon="checkmarkDoneOutline" aria-hidden="true" />
                <div>
                  <strong>{{ latestApp && applicationTrack(latestApp) !== 'setup-ifund' ? `DOST ${SERVICE_TRACKS[applicationTrack(latestApp)].label} request & checklist` : 'DOST SETUP application & checklist' }}</strong>
                  <span>{{ latestApp ? `${SERVICE_TRACKS[applicationTrack(latestApp)].label} · ${applicationStageLabel(latestApp)}` : 'Track TNA, documents, referrals, or SETUP approval' }}</span>
                </div>
              </router-link>
              <router-link to="/reports" class="resource-row">
                <ion-icon :icon="documentTextOutline" aria-hidden="true" />
                <div>
                  <strong>Assessment summary</strong>
                  <span class="mp-metric">{{ latestAssessment ? latestAssessment.overallScore + '% readiness · Printable report' : 'View your records & printable report' }}</span>
                </div>
              </router-link>
              <button type="button" class="resource-row resource-btn" @click="openChatbotDrawer()">
                <ion-icon :icon="chatbubblesOutline" aria-hidden="true" />
                <div>
                  <strong>Chatbot</strong>
                  <span>Open floating MatchPath AI side chat about technologies and DOST programs</span>
                </div>
              </button>
              <router-link to="/directory" class="resource-row">
                <ion-icon :icon="libraryOutline" aria-hidden="true" />
                <div>
                  <strong>Expert directory</strong>
                  <span>Find experts, labs, and SETUP support</span>
                </div>
              </router-link>
            </div>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonPage, onIonViewWillEnter } from '@ionic/vue';
import { chatbubblesOutline, checkmarkDoneOutline, documentTextOutline, libraryOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';

import SignOutButton from '@/components/SignOutButton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getCurrentProfile } from '@/services/authService';
import { openChatbotDrawer } from '@/services/chatbotDrawerState';
import {
  SERVICE_TRACKS,
  applicationStageLabel,
  applicationTrack,
  extractProvince
} from '@/services/dostWorkflow';
import { buildPathway } from '@/services/matchingEngine';
import {
  asError,
  getBusinessProfile,
  getMyApplications,
  getMyAssessments,
  getMyCases,
  getMyNotifications,
  getMyRecommendations,
  markNotificationRead
} from '@/services/workspaceService';
import type { UserProfile } from '@/types/auth';
import type {
  AssessmentRecord,
  BusinessProfile,
  ExpertCase,
  MsmeNotification,
  SetupApplication,
  TechnologyRecommendation
} from '@/types/workspace';

const account = ref<UserProfile | null>(null);
const profile = ref<BusinessProfile | null>(null);
const assessments = ref<AssessmentRecord[]>([]);
const recommendations = ref<TechnologyRecommendation[]>([]);
const cases = ref<ExpertCase[]>([]);
const applications = ref<SetupApplication[]>([]);
const notifications = ref<MsmeNotification[]>([]);
const error = ref('');
const loading = ref(true);

const unreadCount = computed(() => notifications.value.filter((n) => !n.read).length);

const latestApp = computed(() => applications.value[0] ?? null);
const pstoLabel = computed(() => {
  const province = extractProvince(profile.value?.address);
  return province && province !== 'MIMAROPA' ? `PSTO-${province}` : 'DOST-MIMAROPA PSTO';
});

const firstName = computed(() => account.value?.fullName?.split(' ')[0] || 'there');
const latestAssessment = computed(() => assessments.value[0] ?? null);
const latestRecommendations = computed(() => {
  const latestId = latestAssessment.value?.id;
  return latestId
    ? recommendations.value.filter((item) => item.assessmentId === latestId)
    : recommendations.value;
});
const approvedCount = computed(() => latestRecommendations.value.filter((r) => r.reviewStatus === 'approved').length);
const pendingCount = computed(
  () => latestRecommendations.value.filter((r) => (r.reviewStatus ?? 'pending') === 'pending').length
);
const rejectedCount = computed(() => latestRecommendations.value.filter((r) => r.reviewStatus === 'rejected').length);
const latestNote = computed(() => latestRecommendations.value.find((r) => r.reviewNote?.trim())?.reviewNote?.trim() || '');
const totalWeeks = computed(() => {
  const pathway = buildPathway(
    latestRecommendations.value
      .filter((r) => r.phase && r.weeks)
      .map((r) => ({ ...r, reviewStatus: r.reviewStatus ?? 'pending' }))
  );
  return pathway.at(-1)?.endWeek ?? 0;
});

const steps = computed(() => [
  {
    name: 'Business profile',
    title: 'Tell us about your business',
    description: 'Add your industry, number of employees, and current equipment.',
    action: 'Set up business profile',
    path: '/msme/business-profile',
    done: Boolean(profile.value),
    statusLabel: profile.value ? 'Complete' : 'Next step',
    pillTone: profile.value ? 'ok' : '',
    summary: profile.value
      ? `${profile.value.businessName} · ${profile.value.industry || 'Add industry'}`
      : 'Industry, employee count, and current technology'
  },
  {
    name: 'Assessment',
    title: 'Assess your business needs',
    description: 'Describe your bottlenecks, peso budget, power supply, and site conditions.',
    action: 'Start assessment',
    path: '/msme/assessment',
    done: assessments.value.length > 0,
    statusLabel: assessments.value.length > 0 ? 'Complete' : profile.value ? 'Next step' : 'Requires profile',
    pillTone: assessments.value.length > 0 ? 'ok' : profile.value ? '' : 'warn',
    summary: latestAssessment.value
      ? `Latest readiness: ${latestAssessment.value.overallScore}%`
      : profile.value
        ? 'Bottleneck, budget, power, and readiness check'
        : 'Save your business profile first'
  },
  {
    name: 'Technology matches',
    title: 'Review your technology matches',
    description: 'Compare ranked options, feasibility checks, and DOST review status.',
    action: 'View technology matches',
    path: '/msme/technology-matching',
    done: recommendations.value.length > 0,
    statusLabel:
      approvedCount.value > 0
        ? `${approvedCount.value} DOST approved`
        : recommendations.value.length > 0
          ? 'Pending DOST review'
          : assessments.value.length > 0
            ? 'Next step'
            : 'Requires assessment',
    pillTone:
      approvedCount.value > 0
        ? 'ok'
        : recommendations.value.length > 0
          ? 'warn'
          : assessments.value.length > 0
            ? ''
            : 'warn',
    summary: recommendations.value.length
      ? `${latestRecommendations.value.length} matched · ${pendingCount.value} awaiting DOST review`
      : assessments.value.length > 0
        ? 'Generate ranked matches from your assessment'
        : 'Submit an assessment first'
  }
]);

const completedStepCount = computed(() => steps.value.filter((step) => step.done).length);
const nextStep = computed(() => steps.value.find((step) => !step.done) ?? steps.value[2]);

const heroState = computed(() => {
  if (!recommendations.value.length) return nextStep.value;
  if (approvedCount.value > 0) {
    return {
      title: `${approvedCount.value} recommendation${approvedCount.value > 1 ? 's' : ''} approved by DOST`,
      description: 'Review your approved technologies, feasibility checks, and next-step development pathway.',
      action: 'View technology matches',
      path: '/msme/technology-matching'
    };
  }
  return {
    title: `${pendingCount.value || latestRecommendations.value.length} match${latestRecommendations.value.length === 1 ? '' : 'es'} awaiting DOST review`,
    description: `Compare feasibility checks and prepare details while ${pstoLabel.value} reviews your recommendations.`,
    action: 'View technology matches',
    path: '/msme/technology-matching'
  };
});

async function dismissNotification(id: string): Promise<void> {
  try {
    const updated = await markNotificationRead(id);
    notifications.value = notifications.value.map((n) => (n.id === updated.id ? updated : n));
  } catch {
    // Non-fatal
  }
}

async function loadWorkspace(): Promise<void> {
  if (!account.value && !profile.value && !assessments.value.length && !recommendations.value.length) {
    loading.value = true;
  }
  error.value = '';
  try {
    const [acctRes, profileRes, assessmentsRes, recsRes, casesRes, appsRes, notifRes] = await Promise.allSettled([
      getCurrentProfile(),
      getBusinessProfile(),
      getMyAssessments(),
      getMyRecommendations(),
      getMyCases(),
      getMyApplications(),
      getMyNotifications()
    ]);

    if (acctRes.status === 'fulfilled') account.value = acctRes.value;
    if (profileRes.status === 'fulfilled') profile.value = profileRes.value;
    if (assessmentsRes.status === 'fulfilled') assessments.value = assessmentsRes.value;
    if (recsRes.status === 'fulfilled') recommendations.value = recsRes.value;
    if (casesRes.status === 'fulfilled') cases.value = casesRes.value;
    if (appsRes.status === 'fulfilled') applications.value = appsRes.value;
    if (notifRes.status === 'fulfilled') notifications.value = notifRes.value.notifications ?? [];

    const coreFailure = [acctRes, profileRes, assessmentsRes, recsRes].find((r) => r.status === 'rejected');
    if (coreFailure && coreFailure.status === 'rejected') {
      error.value = asError(coreFailure.reason);
    }
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

onIonViewWillEnter(loadWorkspace);
</script>

<style scoped>
.page { max-width: 1040px; margin: auto; display: grid; gap: 28px; }
.next-action {
  display: flex;
  gap: 20px;
  justify-content: space-between;
  align-items: center;
  padding: clamp(20px, 4vw, 32px);
  background: var(--mp-night-canvas);
  border: 1px solid var(--mp-night-border);
  box-shadow: var(--mp-dark-glass-shadow);
  border-radius: var(--mp-radius-xl);
  color: var(--mp-night-text);
}
.hero-copy { max-width: 58ch; }
.next-action h2 { color: var(--mp-night-text); margin: 0 0 6px; font-size: clamp(1.25rem, 3vw, 1.625rem); letter-spacing: -0.025em; }
.next-action p { color: var(--mp-night-muted); margin: 0; font-size: var(--mp-text-body); line-height: 1.55; }
.hero-actions { display: flex; flex-wrap: wrap; gap: 10px; flex: none; }
.next-action ion-button { --background: var(--mp-accent-bright); --color: var(--mp-night); --background-hover: var(--mp-night-text); flex: none; }
.next-action .hero-secondary {
  --background: transparent;
  --color: var(--mp-night-text);
  --border-color: var(--mp-night-border);
  --background-hover: var(--mp-night-panel);
}

.section-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.section-head h2 { margin: 0; font-size: var(--mp-text-heading); letter-spacing: -0.02em; }
.section-note { color: var(--mp-muted); font-size: var(--mp-text-sm); font-weight: 600; font-variant-numeric: tabular-nums; }
.alert-list { display: grid; gap: 10px; }
.alert-card { display: grid; gap: 6px; padding: 14px 16px; }
.alert-card.unread { border-left: 3px solid var(--mp-accent); background: var(--mp-glass-tint); }
.alert-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.alert-top > div { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.alert-msg { margin: 0; font-size: var(--mp-text-sm); color: var(--mp-muted); line-height: 1.5; }
.mark-read-btn { border: 1px solid var(--mp-border); background: var(--mp-surface); color: var(--mp-ink); border-radius: var(--mp-radius-sm); padding: 4px 10px; font-size: 0.8rem; font-weight: 600; cursor: pointer; }

.stage-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; list-style: none; padding: 0; margin: 0; }
.stage-list li { display: flex; min-width: 0; }
.stage-card {
  display: grid;
  gap: 8px;
  align-content: start;
  width: 100%;
  padding: 18px;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-lg);
  background: rgba(255, 255, 255, 0.94);
  color: var(--mp-ink);
  text-decoration: none;
  transition: border-color 180ms var(--mp-ease), background-color 180ms var(--mp-ease);
}
.stage-card:hover { border-color: var(--mp-accent); }
.stage-list li[aria-current] .stage-card {
  border-color: var(--mp-accent);
  box-shadow: inset 0 3px 0 0 var(--mp-accent), var(--mp-glass-shadow);
  background: var(--mp-glass-tint);
}
.stage-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.stage-num {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-surface-subtle);
  color: var(--mp-ink);
  font-size: var(--mp-text-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.stage-list li[aria-current] .stage-num { background: var(--mp-accent); color: #ffffff; }
.stage-status { font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-muted); }
.stage-status.ok { color: var(--mp-ok-ink); }
.stage-status.warn { color: var(--mp-warn-ink); }
.stage-card strong { color: var(--mp-ink); font-size: var(--mp-text-body); line-height: 1.35; }
.stage-summary { color: var(--mp-muted); font-size: var(--mp-text-sm); line-height: 1.5; }

.hub-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 14px; }
.hub-card { display: grid; gap: 12px; align-content: start; }
.hub-card h3 { margin: 0; font-size: var(--mp-text-heading); }
.hub-counts { display: flex; flex-wrap: wrap; gap: 8px; }
.hub-note { margin: 0; color: var(--mp-muted); font-size: var(--mp-text-body); line-height: 1.55; }
.hub-link { justify-self: start; color: var(--mp-accent); font-weight: 600; font-size: var(--mp-text-body); min-height: 44px; display: inline-flex; align-items: center; }
.case-list { list-style: none; padding: 0; margin: 0; display: grid; }
.case-list li { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid var(--mp-border); }
.case-list li:last-child { border-bottom: 1px solid var(--mp-border); }
.case-list strong { display: block; font-size: var(--mp-text-body); color: var(--mp-ink); }
.case-list small { color: var(--mp-muted); font-size: var(--mp-text-sm); }

.resources {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-lg);
  background: rgba(255, 255, 255, 0.94);
  overflow: hidden;
}
.resource-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 18px;
  background: transparent;
  text-decoration: none;
  min-height: 56px;
  transition: background-color 180ms var(--mp-ease);
}
.resource-btn {
  width: 100%;
  border: 0;
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.resource-row + .resource-row { border-top: 1px solid var(--mp-border); }
.resource-row:hover { background: var(--mp-glass-tint); }
.resource-row ion-icon { font-size: 20px; color: var(--mp-accent); flex: none; }
.resource-row strong { display: block; color: var(--mp-ink); font-size: var(--mp-text-body); margin-bottom: 2px; }
.resource-row span { color: var(--mp-muted); font-size: var(--mp-text-sm); line-height: 1.4; }

@supports (backdrop-filter: blur(1px)) {
  .stage-card, .resources {
    background: var(--mp-glass);
    border-color: var(--mp-glass-border);
    box-shadow: var(--mp-glass-shadow);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
  .stage-list li[aria-current] .stage-card {
    background: var(--mp-glass-tint);
  }
}

@media (max-width: 760px) {
  .stage-list { grid-template-columns: 1fr; }
  .next-action { align-items: flex-start; flex-direction: column; }
}
@media (prefers-reduced-motion: reduce) {
  .stage-card, .resource-row { transition: none; }
}
</style>
