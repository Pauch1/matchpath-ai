<template>
  <ion-page class="report-page">
    <workspace-header title="Reports" :back-href="backHref" :show-msme-nav="isMsme">
      <template #actions><ion-button :disabled="loading" @click="load">Refresh</ion-button></template>
    </workspace-header>

    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro">
          <h1>{{ isStaff ? 'Program overview' : 'Assessment summary' }}</h1>
          <p>{{ isStaff ? 'Aggregated totals across all MSMEs.' : 'Your business profile, assessment records, DOST review status, and printable case report.' }}</p>
        </header>

        <div v-if="error" class="mp-error-box">
          <p class="mp-feedback" role="alert">{{ error }}</p>
          <ion-button fill="outline" @click="load">Try again</ion-button>
        </div>

        <workspace-skeleton v-if="loading && !summary" label="Loading report" />

        <template v-if="summary">
          <ion-grid>
            <ion-row>
              <ion-col size="6" size-md="3" v-for="m in metrics" :key="m.label">
                <ion-card>
                  <ion-card-content>
                    <p>{{ m.label }}</p>
                    <strong class="report-value mp-metric">{{ m.value }}</strong>
                  </ion-card-content>
                </ion-card>
              </ion-col>
            </ion-row>
          </ion-grid>

          <ion-card>
            <ion-card-header><ion-card-title>Assessment readiness</ion-card-title></ion-card-header>
            <ion-card-content>
              <strong class="report-value mp-metric">{{ summary.averageScore }}%</strong>
              <p>Average readiness score of accessible assessment records.</p>
            </ion-card-content>
          </ion-card>

          <ion-card v-if="isStaff && summary.setupPipeline">
            <ion-card-header>
              <ion-card-title>DOST SETUP pipeline &amp; iFund analytics</ion-card-title>
              <ion-card-subtitle>Live aggregate totals moved from the officer action queue</ion-card-subtitle>
            </ion-card-header>
            <ion-card-content>
              <div class="setup-kpi-grid">
                <div>
                  <span>SETUP applications</span>
                  <strong class="mp-metric">{{ summary.applicationCount ?? 0 }}</strong>
                  <small>{{ summary.rtecQueueCount ?? 0 }} active · {{ summary.moaApprovedCount ?? 0 }} MOA / monitoring</small>
                </div>
                <div>
                  <span>Total requested iFund</span>
                  <strong class="mp-metric">₱{{ summary.setupPipeline.totalRequestedPhp.toLocaleString('en-PH') }}</strong>
                  <small>Across all submitted SETUP records</small>
                </div>
                <div>
                  <span>DOST approved / recommended</span>
                  <strong class="mp-metric">₱{{ summary.setupPipeline.totalApprovedPhp.toLocaleString('en-PH') }}</strong>
                  <small>Separate officer-recorded funding figure</small>
                </div>
                <div>
                  <span>PSTO hard-copy &amp; doc checks</span>
                  <strong class="mp-metric">{{ summary.setupPipeline.hardCopyReceivedCount }}/{{ summary.applicationCount ?? 0 }}</strong>
                  <small>{{ verifiedDocPct }}% required docs verified · {{ summary.setupPipeline.returnedCount }} returned</small>
                </div>
              </div>

              <div v-if="stageRows.length || provinceRows.length" class="setup-bars-grid">
                <div v-if="stageRows.length">
                  <h3 class="sub-chart-title">Applications by stage</h3>
                  <div v-for="[stageKey, n] in stageRows" :key="stageKey" class="bar-row">
                    <span>{{ stageLabel(stageKey) }}</span>
                    <div class="bar"><div :style="{ width: (n / maxStage) * 100 + '%' }" /></div>
                    <b>{{ n }}</b>
                  </div>
                </div>
                <div v-if="provinceRows.length">
                  <h3 class="sub-chart-title">Applications by province</h3>
                  <div v-for="[prov, n] in provinceRows" :key="prov" class="bar-row">
                    <span>{{ prov }}</span>
                    <div class="bar"><div :style="{ width: (n / maxProvince) * 100 + '%' }" /></div>
                    <b>{{ n }}</b>
                  </div>
                </div>
              </div>
            </ion-card-content>
          </ion-card>

          <ion-card v-if="isStaff && industryRows.length">
            <ion-card-header><ion-card-title>MSMEs by industry</ion-card-title></ion-card-header>
            <ion-card-content>
              <div v-for="[name, n] in industryRows" :key="name" class="bar-row">
                <span>{{ name }}</span>
                <div class="bar"><div :style="{ width: (n / maxIndustry) * 100 + '%' }" /></div>
                <b>{{ n }}</b>
              </div>
            </ion-card-content>
          </ion-card>

          <template v-if="!isStaff">
            <ion-card v-if="msmeProfile">
              <ion-card-header>
                <ion-card-title>Business profile</ion-card-title>
                <ion-card-subtitle>{{ msmeProfile.businessName }} · {{ msmeProfile.industry || 'Unspecified sector' }}</ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <dl class="report-dl">
                  <div><dt>Owner / contact</dt><dd>{{ msmeProfile.ownerName }}</dd></div>
                  <div v-if="msmeProfile.address"><dt>Location</dt><dd>{{ msmeProfile.address }}</dd></div>
                  <div v-if="msmeProfile.employeeCount"><dt>Employees</dt><dd>{{ msmeProfile.employeeCount }}</dd></div>
                  <div v-if="msmeProfile.annualRevenueRange"><dt>Annual revenue</dt><dd>{{ msmeProfile.annualRevenueRange }}</dd></div>
                </dl>
              </ion-card-content>
            </ion-card>

            <ion-card v-if="latestAssessment?.answers.guided">
              <ion-card-header>
                <ion-card-title>Latest guided assessment</ion-card-title>
                <ion-card-subtitle>Readiness score: {{ latestAssessment.overallScore }}%</ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <assessment-facts
                  :assessment="latestAssessment.answers.guided"
                  :budget-label="budgetLabels[latestAssessment.answers.budgetRange]"
                />
              </ion-card-content>
            </ion-card>

            <ion-card v-if="latestRecommendations.length">
              <ion-card-header>
                <ion-card-title>Technology shortlist and DOST review</ion-card-title>
                <ion-card-subtitle>
                  <template v-if="pathwayTotalWeeks">{{ pathwayTotalWeeks }}-week indicative pathway · </template>
                  Ranked from your latest assessment
                </ion-card-subtitle>
              </ion-card-header>
              <ion-card-content>
                <ol class="rec-report-list">
                  <li v-for="r in latestRecommendations" :key="r.id || r.techId">
                    <div class="rec-report-head">
                      <strong>{{ r.title }}</strong>
                      <span class="mp-pill" :class="r.reviewStatus === 'approved' ? 'ok' : r.reviewStatus === 'rejected' ? 'danger' : 'warn'">
                        {{ r.reviewStatus === 'approved' ? 'Approved by DOST' : r.reviewStatus === 'rejected' ? 'Not recommended' : 'Pending DOST review' }}
                      </span>
                    </div>
                    <p class="rec-meta">{{ r.category }} · Fit {{ r.fitScore }}/100 · {{ r.estimatedCost }}</p>
                    <p v-if="r.feasibility?.warnings?.length" class="rec-warn">Verify: {{ r.feasibility.warnings.join(' ') }}</p>
                    <p v-if="r.reviewNote" class="rec-note"><b>DOST note:</b> {{ r.reviewNote }}</p>
                  </li>
                </ol>
              </ion-card-content>
            </ion-card>

            <ion-card v-if="msmeCases.length">
              <ion-card-header><ion-card-title>Expert referrals</ion-card-title></ion-card-header>
              <ion-card-content>
                <ul class="rec-report-list">
                  <li v-for="c in msmeCases" :key="c.id || c.title">
                    <div class="rec-report-head">
                      <strong>{{ c.title }}</strong>
                      <span class="mp-pill">{{ c.status }}</span>
                    </div>
                    <p class="rec-meta">{{ c.category }}</p>
                    <p v-if="c.notes" class="rec-note">{{ c.notes }}</p>
                  </li>
                </ul>
              </ion-card-content>
            </ion-card>
          </template>

          <div class="report-actions">
            <ion-button @click="printReport">Print report</ion-button>
            <ion-button fill="outline" @click="exportCsv">Export CSV</ion-button>
          </div>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonCol,
  IonContent,
  IonGrid,
  IonPage,
  IonRow,
  onIonViewWillEnter
} from '@ionic/vue';
import { computed, ref } from 'vue';

import AssessmentFacts from '@/components/AssessmentFacts.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getCurrentProfile } from '@/services/authService';
import { ALL_STAGE_LABELS } from '@/services/dostWorkflow';
import { buildPathway } from '@/services/matchingEngine';
import {
  asError,
  getBusinessProfile,
  getMyAssessments,
  getMyCases,
  getMyRecommendations,
  getReportSummary
} from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { AssessmentRecord, BusinessProfile, ExpertCase, TechnologyRecommendation } from '@/types/workspace';

type Summary = Awaited<ReturnType<typeof getReportSummary>>;
const summary = ref<Summary | null>(null);
const msmeProfile = ref<BusinessProfile | null>(null);
const msmeAssessments = ref<AssessmentRecord[]>([]);
const msmeRecommendations = ref<TechnologyRecommendation[]>([]);
const msmeCases = ref<ExpertCase[]>([]);
const error = ref('');
const loading = ref(true);
const isStaff = ref(false);
const isMsme = ref(false);
const backHref = ref('/home');

const budgetLabels: Record<string, string> = {
  low: 'Below ₱10,000',
  medium: '₱10,000–₱50,000',
  high: 'Above ₱50,000'
};

const metrics = computed(() => [
  { label: 'Business profiles', value: summary.value?.businessCount ?? '—' },
  { label: 'Assessments', value: summary.value?.assessmentCount ?? '—' },
  { label: 'Recommendations', value: summary.value?.recommendationCount ?? '—' },
  { label: 'Pending DOST review', value: summary.value?.pendingReviews ?? '—' },
  ...(isStaff.value
    ? [
        { label: 'Approved', value: summary.value?.approvedReviews ?? '—' },
        { label: 'Expert cases', value: summary.value?.caseCount ?? '—' },
        { label: 'Open cases', value: summary.value?.openCases ?? '—' }
      ]
    : [])
]);

const industryRows = computed(() => Object.entries(summary.value?.industries ?? {}).sort((a, b) => b[1] - a[1]));
const maxIndustry = computed(() => Math.max(1, ...industryRows.value.map(([, n]) => n)));
const stageRows = computed(() =>
  Object.entries(summary.value?.setupPipeline?.byStage ?? {}).sort((a, b) => b[1] - a[1])
);
const maxStage = computed(() => Math.max(1, ...stageRows.value.map(([, n]) => n)));
const provinceRows = computed(() =>
  Object.entries(summary.value?.setupPipeline?.byProvince ?? {}).sort((a, b) => b[1] - a[1])
);
const maxProvince = computed(() => Math.max(1, ...provinceRows.value.map(([, n]) => n)));
const verifiedDocPct = computed(() => {
  const sp = summary.value?.setupPipeline;
  if (!sp || !sp.totalRequiredDocsCount) return 0;
  return Math.round((sp.verifiedDocsCount / sp.totalRequiredDocsCount) * 100);
});
const stageLabel = (key: string) => ALL_STAGE_LABELS[key as keyof typeof ALL_STAGE_LABELS] || key;
const latestAssessment = computed(() => msmeAssessments.value[0] ?? null);
const latestRecommendations = computed(() => {
  const id = latestAssessment.value?.id;
  const list = id ? msmeRecommendations.value.filter((r) => r.assessmentId === id) : msmeRecommendations.value;
  return [...list].sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0));
});
const pathwayTotalWeeks = computed(() => {
  const steps = buildPathway(
    latestRecommendations.value
      .filter((r) => r.phase && r.weeks)
      .map((r) => ({ ...r, reviewStatus: r.reviewStatus ?? 'pending' }))
  );
  return steps.at(-1)?.endWeek ?? 0;
});

async function load(): Promise<void> {
  if (!summary.value) loading.value = true;
  error.value = '';
  try {
    const profile = await getCurrentProfile();
    if (!profile) throw new Error('Please sign in again.');
    isStaff.value = profile.role === 'admin' || profile.role === 'dost';
    isMsme.value = profile.role === 'msme';
    backHref.value = DASHBOARD_ROUTES[profile.role];
    summary.value = await getReportSummary(isStaff.value);

    if (!isStaff.value) {
      const [bpRes, aRes, rRes, cRes] = await Promise.allSettled([
        getBusinessProfile(),
        getMyAssessments(),
        getMyRecommendations(),
        getMyCases()
      ]);
      if (bpRes.status === 'fulfilled') msmeProfile.value = bpRes.value;
      if (aRes.status === 'fulfilled') msmeAssessments.value = aRes.value;
      if (rRes.status === 'fulfilled') msmeRecommendations.value = rRes.value;
      if (cRes.status === 'fulfilled') msmeCases.value = cRes.value;
    }
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

function printReport(): void {
  window.print();
}

function exportCsv(): void {
  if (!summary.value) return;
  const s = summary.value;
  const rows: (string | number)[][] = [
    ['Metric', 'Value'],
    ['Business profiles', s.businessCount],
    ['Assessments', s.assessmentCount],
    ['Recommendations', s.recommendationCount],
    ['Pending DOST review', s.pendingReviews],
    ['Approved recommendations', s.approvedReviews],
    ['Expert cases', s.caseCount],
    ['Open cases', s.openCases],
    ['Average readiness score', s.averageScore + '%'],
    ...(s.setupPipeline
      ? [
          ['SETUP applications', s.applicationCount ?? 0],
          ['SETUP requested iFund (PHP)', s.setupPipeline.totalRequestedPhp],
          ['SETUP approved iFund (PHP)', s.setupPipeline.totalApprovedPhp],
          ['PSTO hard-copy dossiers received', s.setupPipeline.hardCopyReceivedCount],
          ['Returned SETUP applications', s.setupPipeline.returnedCount],
          ['Verified required documents', `${s.setupPipeline.verifiedDocsCount}/${s.setupPipeline.totalRequiredDocsCount}`],
          ...Object.entries(s.setupPipeline.byStage).map(([k, v]) => ['SETUP stage: ' + stageLabel(k), v]),
          ...Object.entries(s.setupPipeline.byProvince).map(([k, v]) => ['SETUP province: ' + k, v])
        ]
      : []),
    ...Object.entries(s.industries).map(([k, v]) => ['Industry: ' + k, v])
  ];
  const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'matchpath-report.csv';
  a.click();
  URL.revokeObjectURL(url);
}

onIonViewWillEnter(load);
</script>

<style scoped>
.content { max-width: 1100px; margin: 20px auto; }
.content > p, ion-card p { color: var(--mp-muted); }
.bar-row { display: grid; grid-template-columns: 160px 1fr 32px; gap: 10px; align-items: center; margin: 8px 0; }
.bar { background: var(--mp-surface-subtle); border-radius: var(--mp-radius-sm); height: 10px; }
.bar > div { background: var(--mp-accent); height: 100%; border-radius: var(--mp-radius-sm); }
.setup-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
.setup-kpi-grid > div { padding: 12px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface-subtle); display: grid; gap: 4px; }
.setup-kpi-grid span { font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-muted); }
.setup-kpi-grid strong { font-family: var(--mp-heading); font-size: clamp(1.15rem, 2.6vw, 1.55rem); color: var(--mp-ink); }
.setup-kpi-grid small { font-size: 0.78rem; color: var(--mp-muted); }
.setup-bars-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; padding-top: 12px; border-top: 1px solid var(--mp-border); }
.sub-chart-title { margin: 0 0 8px; font-size: 0.92rem; color: var(--mp-ink); }
@media (max-width: 820px) {
  .setup-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .setup-bars-grid { grid-template-columns: 1fr; }
}
.report-value { display: block; font: 700 clamp(1.375rem, 4vw, 2.125rem)/1.2 var(--mp-heading); color: var(--mp-ink); margin-top: 6px; font-variant-numeric: tabular-nums; }
.report-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.report-dl { margin: 0; display: grid; gap: 8px; }
.report-dl > div { display: grid; grid-template-columns: minmax(120px, 0.45fr) minmax(0, 1fr); gap: 10px; padding: 6px 0; border-top: 1px solid var(--mp-border); }
.report-dl dt { font-weight: 600; color: var(--mp-ink); }
.report-dl dd { margin: 0; color: var(--mp-muted); }
.rec-report-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.rec-report-list li { padding-top: 10px; border-top: 1px solid var(--mp-border); }
.rec-report-list li:first-child { border-top: 0; padding-top: 0; }
.rec-report-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.rec-meta { margin: 4px 0; font-size: var(--mp-text-sm); color: var(--mp-muted); }
.rec-warn { margin: 4px 0; font-size: var(--mp-text-sm); color: var(--mp-warn-ink); }
.rec-note { margin: 4px 0; font-size: var(--mp-text-sm); color: var(--mp-ink); }
.content ion-col { min-width: 0; }
.content ion-col ion-card { height: calc(100% - 12px); margin: 6px; }
.content ion-col ion-card-content { padding: 12px; }
@media (max-width: 430px) {
  .bar-row, .report-dl > div { grid-template-columns: minmax(0, 1fr); }
}
@media print {
  .report-page, .report-page ion-content, ion-card, .mp-detail { background: #ffffff !important; background-image: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; box-shadow: none !important; }
  .report-page .workspace-header, .report-actions { display: none !important; }
  .report-page, .report-page ion-content { position: static !important; display: block; width: auto; height: auto; overflow: visible; }
  .report-page ion-content::part(scroll) { position: static; overflow: visible; }
  .report-page ion-card { break-inside: avoid; }
  .content { color: #000; margin: 0; }
}
</style>
<style>
@media print {
  body:has(.report-page:not(.ion-page-hidden)), body:has(.report-page:not(.ion-page-hidden)) #app,
  body:has(.report-page:not(.ion-page-hidden)) ion-app, body:has(.report-page:not(.ion-page-hidden)) ion-router-outlet {
    position: static !important; width: auto !important; height: auto !important; overflow: visible !important;
  }
}
</style>
