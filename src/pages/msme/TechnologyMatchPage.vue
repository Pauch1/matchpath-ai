<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/msme/dashboard" /></ion-buttons>
        <ion-title>Technology Matching</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="content">
        <h1>Recommended technologies</h1>
        <p>
          Ranked from your latest assessment, your industry, budget and readiness. Costs are indicative.
          Every recommendation is reviewed by DOST personnel before it is treated as final.
        </p>

        <ion-button :disabled="loading || !latest" @click="generate">
          {{ loading ? 'Generating…' : recommendations.length ? 'Regenerate from latest assessment' : 'Generate recommendations' }}
        </ion-button>
        <ion-text color="danger" v-if="error"><p>{{ error }}</p></ion-text>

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
        <ion-card v-for="r in recommendations" :key="r.id">
          <ion-card-header>
            <div class="badges">
              <ion-badge :color="r.priority === 'High' ? 'danger' : r.priority === 'Medium' ? 'warning' : 'success'">{{ r.priority }} priority</ion-badge>
              <ion-badge color="medium">Fit {{ r.fitScore ?? '—' }}/100</ion-badge>
              <ion-badge :color="reviewColor(r.reviewStatus)">{{ reviewLabel(r.reviewStatus) }}</ion-badge>
            </div>
            <ion-card-title>{{ r.title }}</ion-card-title>
            <ion-card-subtitle>{{ r.category }} · {{ r.estimatedCost }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <p>{{ r.description }}</p>

            <b>Why this matched</b>
            <ul><li v-for="x in r.reasons" :key="x">{{ x }}</li></ul>

            <b>Potential benefits</b>
            <ul><li v-for="x in r.benefits" :key="x">{{ x }}</li></ul>

            <template v-if="r.feasibility">
              <b>Feasibility screening</b>
              <ul>
                <li><b>Budget:</b> {{ budgetText[r.feasibility.budget] }}</li>
                <li><b>Infrastructure:</b> {{ r.feasibility.infrastructure }}</li>
                <li><b>Skills:</b> {{ r.feasibility.skills }}</li>
                <li><b>Maintenance:</b> {{ r.feasibility.maintenance }}</li>
                <li v-for="w in r.feasibility.warnings" :key="w" class="warn">⚠ {{ w }}</li>
              </ul>
            </template>

            <p v-if="r.reviewNote" class="note"><b>DOST note:</b> {{ r.reviewNote }}</p>
          </ion-card-content>
        </ion-card>

        <ion-card v-if="!recommendations.length">
          <ion-card-content>No recommendations yet. Submit an assessment, then generate your technology matches.</ion-card-content>
        </ion-card>

        <ion-button fill="outline" router-link="/directory">Find an expert or support program</ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonButton,
  IonText, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonBadge
} from '@ionic/vue';
import { buildPathway } from '@/services/matchingEngine';
import {
  asError, generateTechnologyMatches, getBusinessProfile, getMyAssessments, getMyRecommendations
} from '@/services/workspaceService';
import type { AssessmentRecord, ReviewStatus, TechnologyRecommendation } from '@/types/workspace';

const latest = ref<AssessmentRecord | null>(null);
const recommendations = ref<TechnologyRecommendation[]>([]);
const loading = ref(false);
const error = ref('');

const budgetText = {
  within: 'Within your stated budget.',
  stretch: 'Slightly above your stated budget; consider phasing.',
  beyond: 'Beyond your stated budget; explore support or financing first.',
  unknown: 'Budget not determined; confirm costs first.'
};

const reviewLabel = (s?: ReviewStatus) =>
  s === 'approved' ? 'Approved by DOST' : s === 'rejected' ? 'Not recommended by DOST' : 'Pending DOST review';
const reviewColor = (s?: ReviewStatus) => (s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : 'tertiary');

const sorted = computed(() =>
  [...recommendations.value].sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0))
);
const pathway = computed(() =>
  buildPathway(sorted.value.filter((r) => r.phase && r.weeks).map((r) => ({ ...r, reviewStatus: r.reviewStatus ?? 'pending' })))
);
const totalWeeks = computed(() => pathway.value.at(-1)?.endWeek ?? 0);

onMounted(async () => {
  try {
    const [a, r] = await Promise.all([getMyAssessments(), getMyRecommendations()]);
    latest.value = a[0] || null;
    // show only the latest assessment's matches
    recommendations.value = latest.value ? r.filter((x) => x.assessmentId === latest.value!.id) : r;
    if (latest.value && !recommendations.value.length) await generate();
  } catch (e) {
    error.value = asError(e);
  }
});

async function generate() {
  if (!latest.value) return;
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
.content > p { color: var(--ion-color-medium); }
ion-card { margin: 18px 0; }
li { margin: 6px 0; }
.badges { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.warn { color: #b45309; list-style: none; margin-left: -18px; }
.note { background: #eaf4fc; padding: 10px 12px; border-radius: 8px; }
.pathway { list-style: none; padding: 0; margin: 0; display: grid; gap: 14px; }
.pathway li { display: flex; gap: 14px; align-items: flex-start; }
.pathway .week { flex: none; min-width: 74px; background: #eaf4fc; color: #1769aa; font-weight: 700; font-size: 12px; padding: 4px 8px; border-radius: 8px; text-align: center; }
.pathway small { display: block; color: var(--ion-color-medium); }
.pathway p { margin: 4px 0 0; color: var(--ion-color-medium); }
</style>
