<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="backHref" /></ion-buttons>
        <ion-title>Reports and Analytics</ion-title>
        <ion-buttons slot="end"><ion-button @click="load">Refresh</ion-button></ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="content">
        <h1>Program overview</h1>
        <p>{{ isStaff ? 'Aggregated totals across all MSMEs.' : 'Totals from your own records.' }}</p>
        <ion-text color="danger" v-if="error"><p>{{ error }}</p></ion-text>

        <ion-grid>
          <ion-row>
            <ion-col size="6" size-md="3" v-for="m in metrics" :key="m.label">
              <ion-card><ion-card-content><p>{{ m.label }}</p><h2>{{ m.value }}</h2></ion-card-content></ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <ion-card>
          <ion-card-header><ion-card-title>Assessment readiness</ion-card-title></ion-card-header>
          <ion-card-content>
            <h2>{{ summary ? summary.averageScore + '%' : '—' }}</h2>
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

        <ion-button :disabled="!summary" @click="exportCsv">Export summary CSV</ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonBackButton, IonContent,
  IonText, IonGrid, IonRow, IonCol, IonCard, IonCardContent, IonCardHeader, IonCardTitle
} from '@ionic/vue';
import { getCurrentProfile } from '@/services/authService';
import { asError, getReportSummary } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';

type Summary = Awaited<ReturnType<typeof getReportSummary>>;
const summary = ref<Summary | null>(null);
const error = ref('');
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
  error.value = '';
  try {
    const profile = await getCurrentProfile();
    if (!profile) throw new Error('Please sign in again.');
    isStaff.value = profile.role === 'admin' || profile.role === 'dost';
    backHref.value = DASHBOARD_ROUTES[profile.role];
    summary.value = await getReportSummary(isStaff.value);
  } catch (e) {
    error.value = asError(e);
  }
}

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
  a.download = 'dost-techassist-report.csv';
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
.bar > div { background: #1769aa; height: 100%; border-radius: 6px; }
</style>
