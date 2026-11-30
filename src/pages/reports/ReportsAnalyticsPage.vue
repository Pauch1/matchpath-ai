<template>
  <ion-page class="report-page">
    <workspace-header title="Reports" :back-href="backHref"><template #actions><ion-button :disabled="loading" @click="load">Refresh</ion-button></template></workspace-header>

    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro"><h1>{{ isStaff ? 'Program overview' : 'Assessment summary' }}</h1>
        <p>{{ isStaff ? 'Aggregated totals across all MSMEs.' : 'Totals from your own records.' }}</p></header>
        <p v-if="error" class="mp-feedback" role="alert">{{ error }}</p>
        <workspace-skeleton v-if="loading && !summary" label="Loading report" />
        <template v-if="summary">

        <ion-grid>
          <ion-row>
            <ion-col size="6" size-md="3" v-for="m in metrics" :key="m.label">
              <ion-card><ion-card-content><p>{{ m.label }}</p><strong class="report-value mp-metric">{{ m.value }}</strong></ion-card-content></ion-card>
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

        <div class="report-actions"><ion-button @click="printReport">Print report</ion-button><ion-button fill="outline" @click="exportCsv">Export CSV</ion-button></div>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { computed, onMounted, ref } from 'vue';
import {
  IonPage, IonButton, IonContent,
  IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonCardHeader, IonCardTitle
} from '@ionic/vue';
import { getCurrentProfile } from '@/services/authService';
import { asError, getReportSummary } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';

type Summary = Awaited<ReturnType<typeof getReportSummary>>;
const summary = ref<Summary | null>(null);
const error = ref('');
const loading = ref(true);
const isStaff = ref(false);
const backHref = ref('/home');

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

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const profile = await getCurrentProfile();
    if (!profile) throw new Error('Please sign in again.');
    isStaff.value = profile.role === 'admin' || profile.role === 'dost';
    backHref.value = DASHBOARD_ROUTES[profile.role];
    summary.value = await getReportSummary(isStaff.value);
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

function printReport() { window.print(); }

function exportCsv() {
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

onMounted(load);
</script>

<style scoped>
.content { max-width: 1100px; margin: 20px auto; }
.content > p, ion-card p { color: var(--ion-color-medium); }
h2 { font-size: 30px; margin: 4px 0 0; }
.bar-row { display: grid; grid-template-columns: 160px 1fr 32px; gap: 10px; align-items: center; margin: 8px 0; }
.bar { background: #edf1f5; border-radius: 6px; height: 10px; }
.bar > div { background: var(--mp-accent); height: 100%; border-radius: 6px; }
.report-value { display: block; font: 650 clamp(23px, 4vw, 34px)/1.2 var(--mp-heading); color: var(--mp-ink); margin-top: 6px; }
.report-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.content ion-col { min-width: 0; }
.content ion-col ion-card { height: calc(100% - 12px); margin: 6px; }
.content ion-col ion-card-content { padding: 12px; }
@media (max-width: 430px) { .bar-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 25px; } }
@media print {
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
