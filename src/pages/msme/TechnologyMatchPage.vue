<template>
  <ion-page>
    <workspace-header title="Technology matches" back-href="/msme/dashboard" :show-msme-nav="true" />

    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro"><h1>Recommended technologies</h1>
        <p>
          Ranked from your latest assessment, your industry, budget and readiness. Costs are indicative.
          Every recommendation is reviewed by DOST personnel before it is treated as final.
        </p></header>

        <div class="match-toolbar">
          <ion-button :disabled="initialLoading || loading || !latest" @click="generate">
            {{ loading ? 'Generating…' : recommendations.length ? 'Regenerate from latest assessment' : 'Generate recommendations' }}
          </ion-button>
          <ion-button v-if="recommendations.length" fill="outline" router-link="/reports">Print case report</ion-button>
          <ion-button v-if="latest" fill="clear" router-link="/msme/assessment">Start new assessment</ion-button>
        </div>
        <div v-if="error" class="mp-error-box">
          <p role="alert" class="mp-feedback">{{ error }}</p>
          <ion-button fill="outline" @click="loadMatches">Try again</ion-button>
        </div>
        <workspace-skeleton v-if="initialLoading || (loading && !recommendations.length)" label="Loading technology matches" :cards="2" />

        <details v-if="latest?.answers.guided" class="mp-detail assessment-details">
          <summary>View assessment answers</summary>
          <assessment-facts :assessment="latest.answers.guided" :budget-label="budgetLabels[latest.answers.budgetRange]" />
        </details>

        <!-- Pathway -->
        <ion-card v-if="pathway.length">
          <ion-card-header>
            <ion-card-title>Your development pathway</ion-card-title>
            <ion-card-subtitle>Indicative sequence and timeline · about {{ totalWeeks }} weeks in total</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ol class="pathway">
              <li v-for="(s, i) in pathway" :key="i">
                <span class="week">Wk {{ s.startWeek }}–{{ s.endWeek }}</span>
                <div><b>{{ s.title }}</b><small>{{ s.phaseLabel }}</small><p>{{ s.detail }}</p></div>
              </li>
            </ol>
          </ion-card-content>
        </ion-card>

        <!-- Recommendations -->
        <ion-card v-for="r in sorted" :key="r.id">
          <ion-card-header>
            <p class="match-meta">
              <span :class="'priority-' + r.priority.toLowerCase()">{{ r.priority }} priority</span>
              <span aria-hidden="true">·</span>
              <span class="mp-metric">Fit {{ r.fitScore ?? '—' }}/100</span>
              <span aria-hidden="true">·</span>
              <span :class="'review-' + (r.reviewStatus ?? 'pending')">{{ reviewLabel(r.reviewStatus) }}</span>
            </p>
            <ion-card-title>{{ r.title }}</ion-card-title>
            <ion-card-subtitle>{{ r.category }} · {{ r.estimatedCost }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <p>{{ r.description }}</p>

            <h3 class="match-subhead">Why it fits</h3>
            <ul><li v-for="x in r.reasons" :key="x">{{ x }}</li></ul>

            <h3 class="match-subhead">Potential benefits</h3>
            <ul><li v-for="x in r.benefits" :key="x">{{ x }}</li></ul>

            <template v-if="r.feasibility">
              <h3 class="match-subhead">What to verify</h3>
              <ul>
                <li><b>Budget:</b> {{ budgetText[r.feasibility.budget] }}</li>
                <li><b>Infrastructure:</b> {{ r.feasibility.infrastructure }}</li>
                <li><b>Skills:</b> {{ r.feasibility.skills }}</li>
                <li><b>Maintenance:</b> {{ r.feasibility.maintenance }}</li>
                <li v-for="w in r.feasibility.warnings" :key="w" class="warn"><strong>Caution:</strong> {{ w }}</li>
              </ul>
            </template>

            <p class="match-next"><b>Next step:</b> Check requirements with a qualified expert before making a purchase.</p>
            <p v-if="r.reviewNote" class="note"><b>DOST note:</b> {{ r.reviewNote }}</p>
          </ion-card-content>
        </ion-card>

        <ion-card v-if="!initialLoading && !loading && !error && !recommendations.length">
          <ion-card-content>{{ latest ? 'Generate matches using your latest assessment.' : 'Submit an assessment to see your technology matches.' }}
            <ion-button v-if="!latest" fill="clear" router-link="/msme/assessment">Start assessment</ion-button></ion-card-content>
        </ion-card>

        <ion-button fill="outline" router-link="/directory">Find an expert or support program</ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import AssessmentFacts from '@/components/AssessmentFacts.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { computed, ref } from 'vue';
import {
  IonPage, IonContent, IonButton, onIonViewWillEnter,
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent
} from '@ionic/vue';
import { buildPathway } from '@/services/matchingEngine';
import {
  asError, generateTechnologyMatches, getBusinessProfile, getMyAssessments, getMyRecommendations
} from '@/services/workspaceService';
import type { AssessmentRecord, ReviewStatus, TechnologyRecommendation } from '@/types/workspace';

const latest = ref<AssessmentRecord | null>(null);
const recommendations = ref<TechnologyRecommendation[]>([]);
const loading = ref(false);
const initialLoading = ref(true);
const error = ref('');

const budgetLabels: Record<string, string> = { low: 'Below ₱10,000', medium: '₱10,000–₱50,000', high: 'Above ₱50,000' };
const budgetText = {
  within: 'Within your stated budget.',
  stretch: 'Slightly above your stated budget; consider phasing.',
  beyond: 'Beyond your stated budget; explore support or financing first.',
  unknown: 'Budget not determined; confirm costs first.'
};

const reviewLabel = (s?: ReviewStatus) =>
  s === 'approved' ? 'Approved by DOST' : s === 'rejected' ? 'Not recommended by DOST' : 'Pending DOST review';

const sorted = computed(() =>
  [...recommendations.value].sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0))
);
const pathway = computed(() =>
  buildPathway(sorted.value.filter((r) => r.phase && r.weeks).map((r) => ({ ...r, reviewStatus: r.reviewStatus ?? 'pending' })))
);
const totalWeeks = computed(() => pathway.value.at(-1)?.endWeek ?? 0);

async function loadMatches(): Promise<void> {
  initialLoading.value = true;
  error.value = '';
  try {
    const [a, r] = await Promise.all([getMyAssessments(), getMyRecommendations()]);
    latest.value = a[0] || null;
    const assessmentId = latest.value?.id;
    recommendations.value = assessmentId ? r.filter((item) => item.assessmentId === assessmentId) : r;
    if (latest.value && !recommendations.value.length) await generate();
  } catch (e) {
    error.value = asError(e);
  } finally {
    initialLoading.value = false;
  }
}

onIonViewWillEnter(loadMatches);

async function generate() {
  if (!latest.value || loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const profile = await getBusinessProfile();
    recommendations.value = await generateTechnologyMatches(
      latest.value.id!, latest.value.answers, profile?.industry ?? latest.value.industry ?? ''
    );
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.content { max-width: 900px; margin: 20px auto; }
.content > p { color: var(--mp-muted); }
.match-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.match-subhead { margin: 16px 0 6px; font-size: var(--mp-text-body); font-weight: 700; color: var(--mp-ink); }
ion-card { margin: 18px 0; }
li { margin: 6px 0; font-size: var(--mp-text-body); }
.assessment-details { margin-block: 16px; }
.assessment-details summary { cursor: pointer; font-weight: 600; min-height: 31px; font-size: var(--mp-text-body); }
.assessment-details[open] summary { margin-bottom: 10px; }
.match-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 8px; font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-muted); font-variant-numeric: tabular-nums; }
.priority-high { color: var(--mp-danger-ink); }
.priority-medium { color: var(--mp-warn-ink); }
.priority-low { color: var(--mp-ok-ink); }
.review-approved { color: var(--mp-ok-ink); }
.review-rejected { color: var(--mp-danger-ink); }
.review-pending { color: var(--mp-accent); }
.match-next { margin: 14px 0 0; padding: 12px 14px; background: var(--mp-surface-subtle); border-left: 3px solid var(--mp-accent); border-radius: var(--mp-radius-sm); color: var(--mp-ink); font-size: var(--mp-text-body); }
.warn { color: var(--mp-warn-ink); list-style: none; margin-left: -18px; }
.note { margin: 10px 0 0; background: var(--mp-accent-soft); padding: 10px 14px; border-radius: var(--mp-radius-md); color: var(--mp-ink); font-size: var(--mp-text-body); }
.pathway { list-style: none; padding: 0; margin: 0; display: grid; }
.pathway li { display: flex; gap: 14px; align-items: flex-start; padding: 12px 0; border-top: 1px solid var(--mp-border); }
.pathway li:first-child { border-top: 0; padding-top: 0; }
.pathway .week { flex: none; min-width: 78px; background: var(--mp-accent-soft); color: var(--mp-accent); font-weight: 700; font-size: var(--mp-text-sm); font-variant-numeric: tabular-nums; padding: 4px 8px; border-radius: var(--mp-radius-sm); text-align: center; }
.pathway small { display: block; color: var(--mp-muted); font-size: var(--mp-text-sm); }
.pathway p { margin: 4px 0 0; color: var(--mp-muted); font-size: var(--mp-text-body); }
</style>
