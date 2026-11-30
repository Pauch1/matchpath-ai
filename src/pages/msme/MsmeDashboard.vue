<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>MSME Dashboard</ion-title>
        <ion-buttons slot="end"><sign-out-button /></ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="page">
        <div class="welcome">
          <div>
            <p class="eyebrow">DOST TECHASSIST AI</p>
            <h1>Welcome back, {{ firstName }}</h1>
            <p>Track your business profile, assessment, and technology opportunities.</p>
          </div>
          <ion-button router-link="/msme/business-profile">Business profile</ion-button>
        </div>

        <ion-text color="danger" v-if="error"><p>{{ error }}</p></ion-text>

        <ion-grid>
          <ion-row>
            <ion-col size="12" size-md="3">
              <ion-card><ion-card-content>
                <p>Business profile</p>
                <h2>{{ profile ? 'Completed' : 'Not yet registered' }}</h2>
                <ion-button fill="clear" router-link="/msme/business-profile">Open profile</ion-button>
              </ion-card-content></ion-card>
            </ion-col>
            <ion-col size="12" size-md="3">
              <ion-card><ion-card-content>
                <p>Assessments submitted</p>
                <h2>{{ assessments.length }}</h2>
                <ion-button fill="clear" router-link="/msme/assessment">Start assessment</ion-button>
              </ion-card-content></ion-card>
            </ion-col>
            <ion-col size="12" size-md="3">
              <ion-card><ion-card-content>
                <p>Technology recommendations</p>
                <h2>{{ recommendations.length }}</h2>
                <ion-button fill="clear" router-link="/msme/technology-matching">View matches</ion-button>
              </ion-card-content></ion-card>
            </ion-col>
            <ion-col size="12" size-md="3">
              <ion-card><ion-card-content>
                <p>Latest readiness score</p>
                <h2>{{ assessments[0] ? assessments[0].overallScore + '%' : '—' }}</h2>
                <ion-button fill="clear" router-link="/reports">View summary</ion-button>
              </ion-card-content></ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>

        <ion-card>
          <ion-card-header>
            <ion-card-title>Getting started</ion-card-title>
            <ion-card-subtitle>Complete these steps to receive relevant technology recommendations.</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content class="steps">
            <div>
              <ion-badge :color="profile ? 'success' : 'medium'">1</ion-badge>
              <div><b>Register your business</b><p>Add your business details and current technology use.</p>
                <ion-button size="small" router-link="/msme/business-profile">Open business profile</ion-button></div>
            </div>
            <div>
              <ion-badge :color="assessments.length ? 'success' : 'medium'">2</ion-badge>
              <div><b>Complete the assessment</b><p>Describe your digital readiness and operational needs.</p>
                <ion-button size="small" router-link="/msme/assessment">Start assessment</ion-button></div>
            </div>
            <div>
              <ion-badge :color="recommendations.length ? 'success' : 'medium'">3</ion-badge>
              <div><b>Review technology matches</b><p>See ranked suggestions, feasibility checks and your improvement pathway.</p>
                <ion-button size="small" router-link="/msme/technology-matching">View recommendations</ion-button></div>
            </div>
          </ion-card-content>
        </ion-card>

        <ion-grid>
          <ion-row>
            <ion-col size="12" size-md="6">
              <ion-card><ion-card-header><ion-card-title>Ask the technical assistant</ion-card-title></ion-card-header>
                <ion-card-content><p>Get answers drawn only from approved DOST references.</p>
                  <ion-button fill="outline" router-link="/assistant">Open assistant</ion-button></ion-card-content></ion-card>
            </ion-col>
            <ion-col size="12" size-md="6">
              <ion-card><ion-card-header><ion-card-title>Experts and support programs</ion-card-title></ion-card-header>
                <ion-card-content><p>Find verified experts, institutions and programs.</p>
                  <ion-button fill="outline" router-link="/directory">Browse directory</ion-button></ion-card-content></ion-card>
            </ion-col>
          </ion-row>
        </ion-grid>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonContent, IonGrid, IonRow, IonCol,
  IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonCardSubtitle, IonButton, IonBadge, IonText
} from '@ionic/vue';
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

const firstName = computed(() => account.value?.fullName?.split(' ')[0] || 'there');

onMounted(async () => {
  try {
    [account.value, profile.value, assessments.value, recommendations.value] = await Promise.all([
      getCurrentProfile(), getBusinessProfile(), getMyAssessments(), getMyRecommendations()
    ]);
  } catch (e) {
    error.value = asError(e);
  }
});
</script>

<style scoped>
.page { max-width: 1100px; margin: auto; }
.welcome { display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap; padding: 20px 4px; }
.eyebrow { letter-spacing: 2px; color: var(--ion-color-primary); font-size: 12px; font-weight: 700; }
h1 { font-size: clamp(25px, 4vw, 36px); margin: 5px 0; }
.welcome p, .steps p, ion-card p { color: var(--ion-color-medium); margin: 6px 0; }
.steps { display: grid; gap: 22px; }
.steps > div { display: flex; gap: 14px; align-items: flex-start; }
.steps ion-badge { min-width: 25px; text-align: center; }
</style>
