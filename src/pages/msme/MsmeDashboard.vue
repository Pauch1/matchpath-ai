<template>
  <ion-page>
    <workspace-header title="MSME workspace"><template #actions><sign-out-button /></template></workspace-header>
    <ion-content class="ion-padding">
      <main class="page">
        <header class="mp-intro"><h1>Welcome, {{ firstName }}</h1><p>Manage your business profile and find technology suited to your needs.</p></header>
        <workspace-skeleton v-if="loading" label="Loading your workspace" />
        <p v-else-if="error" role="alert" class="mp-feedback">{{ error }}</p>
        <template v-else>
          <section class="next-action">
            <div><h2>{{ nextStep.title }}</h2><p>{{ nextStep.description }}</p></div>
            <ion-button :router-link="nextStep.path">{{ nextStep.action }}</ion-button>
          </section>
          <section aria-labelledby="journey-heading" class="journey">
            <h2 id="journey-heading">Your progress</h2>
            <ol class="stage-list">
              <li v-for="step in steps" :key="step.path" :aria-current="nextStep.path === step.path && !step.done ? 'step' : undefined">
                <router-link :to="step.path">{{ step.name }}</router-link>
                <span>{{ step.done ? 'Complete' : nextStep.path === step.path ? 'Next step' : 'Not started' }}</span>
              </li>
            </ol>
          </section>
          <div class="resources">
            <router-link to="/reports"><strong>Assessment summary</strong><span class="mp-metric">{{ assessments[0] ? assessments[0].overallScore + '% readiness' : 'View your records' }}</span></router-link>
            <router-link to="/assistant"><strong>Technical assistant</strong><span>Ask about technologies and programs</span></router-link>
            <router-link to="/directory"><strong>Expert directory</strong><span>Find experts and support programs</span></router-link>
          </div>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { computed, onMounted, ref } from 'vue';
import { IonPage, IonContent, IonButton } from '@ionic/vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import SignOutButton from '@/components/SignOutButton.vue';
import { getCurrentProfile } from '@/services/authService';
import { asError, getBusinessProfile, getMyAssessments, getMyRecommendations } from '@/services/workspaceService';
import type { UserProfile } from '@/types/auth';
import type { AssessmentRecord, BusinessProfile, TechnologyRecommendation } from '@/types/workspace';

const account = ref<UserProfile | null>(null);
const profile = ref<BusinessProfile | null>(null);
const assessments = ref<AssessmentRecord[]>([]);
const recommendations = ref<TechnologyRecommendation[]>([]);
const error = ref('');
const loading = ref(true);

const firstName = computed(() => account.value?.fullName?.split(' ')[0] || 'there');

const steps = computed(() => [
  { name: 'Business profile', title: 'Tell us about your business', description: 'Add your industry, team size, and current technology.', action: 'Set up business profile', path: '/msme/business-profile', done: Boolean(profile.value) },
  { name: 'Assessment', title: 'Assess your business needs', description: 'Describe your challenges, budget, and current practices.', action: 'Start assessment', path: '/msme/assessment', done: assessments.value.length > 0 },
  { name: 'Technology matches', title: 'Review your technology matches', description: 'Compare options and check what you need before investing.', action: 'View technology matches', path: '/msme/technology-matching', done: recommendations.value.length > 0 }
]);
const nextStep = computed(() => steps.value.find((step) => !step.done) ?? steps.value[2]);

onMounted(async () => {
  try {
    [account.value, profile.value, assessments.value, recommendations.value] = await Promise.all([
      getCurrentProfile(), getBusinessProfile(), getMyAssessments(), getMyRecommendations()
    ]);
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.page { max-width: 1050px; margin: auto; }
.next-action { display: flex; gap: 18px; justify-content: space-between; align-items: center; padding: clamp(18px, 4vw, 32px); background: var(--mp-night); border-radius: var(--mp-radius); color: var(--mp-night-text); }
.next-action h2 { color: var(--mp-night-text); margin: 0 0 6px; }
.next-action p { color: var(--mp-night-muted); margin: 0; }
.next-action ion-button { --background: var(--mp-accent-bright); --color: var(--mp-night); --background-hover: var(--mp-night-text); flex: none; }
.journey { margin-block: 26px; }
.journey h2 { margin-bottom: 12px; }
.stage-list, .resources { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.stage-list { list-style: none; padding: 0; margin: 0; }
.stage-list li, .resources a { display: grid; padding: 15px; border: 1px solid var(--mp-border); border-radius: 12px; background: var(--mp-surface); }
.stage-list li[aria-current] { border-color: var(--mp-accent); background: var(--mp-accent-soft); }
.stage-list a { display: flex; align-items: center; min-height: 44px; text-decoration: none; font-weight: 680; }
.stage-list span, .resources span { color: var(--mp-muted); font-size: 13px; }
.resources a { text-decoration: none; min-height: 64px; gap: 6px; }
@media (max-width: 680px) { .stage-list, .resources { grid-template-columns: 1fr; } .next-action { align-items: start; flex-direction: column; } }
</style>
