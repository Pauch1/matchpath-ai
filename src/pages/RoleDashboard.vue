
<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>MatchPath AI</ion-title>

        <ion-buttons slot="end">
          <ion-button @click="handleLogout">
            <ion-icon :icon="logOutOutline" slot="start" />
            Logout
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="dashboard-container">
        <div class="welcome-card">
          <div class="welcome-icon">
            <ion-icon :icon="personCircleOutline" />
          </div>

          <div>
            <h1>Welcome, {{ profile?.fullName || 'User' }}!</h1>
            <p>Your account is successfully authenticated.</p>
          </div>
        </div>

        <div class="profile-card">
          <h2>Account Information</h2>

          <div class="profile-row">
            <span>Full Name</span>
            <strong>{{ profile?.fullName }}</strong>
          </div>

          <div class="profile-row">
            <span>Email</span>
            <strong>{{ profile?.email }}</strong>
          </div>

          <div class="profile-row">
            <span>Organization</span>
            <strong>{{ profile?.organization }}</strong>
          </div>

          <div class="profile-row">
            <span>Account Role</span>
            <strong>{{ profile?.role?.toUpperCase() }}</strong>
          </div>

          <div class="profile-row">
            <span>Status</span>
            <strong>{{ profile?.status?.toUpperCase() }}</strong>
          </div>
        </div>

        <ion-card>
          <ion-card-content>
            Your personalized {{ profile?.role }} dashboard will
            be developed in the next phase.
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonButton,
  IonIcon,
  IonCard,
  IonCardContent
} from '@ionic/vue';

import {
  logOutOutline,
  personCircleOutline
} from 'ionicons/icons';

import { auth } from '@/services/apiClient';
import {
  getUserProfile,
  logoutUser
} from '@/services/authService';

import type { UserProfile } from '@/types/auth';

const router = useRouter();
const profile = ref<UserProfile | null>(null);

onMounted(async () => {
  if (!auth.currentUser) {
    await router.replace('/login');
    return;
  }

  profile.value = await getUserProfile(auth.currentUser.uid);
});

async function handleLogout() {
  await logoutUser();
  await router.replace('/login');
}
</script>

<style scoped>
.dashboard-container {
  max-width: 950px;
  margin: 30px auto;
}

.welcome-card {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 30px;
  background: var(--mp-night-canvas);
  border: 1px solid var(--mp-night-border);
  box-shadow: var(--mp-dark-glass-shadow);
  color: var(--mp-night-text);
  border-radius: var(--mp-radius-xl);
  margin-bottom: 25px;
}

.welcome-icon {
  font-size: 48px;
}

.welcome-card h1 {
  color: var(--mp-night-text);
  font-size: 23px;
  margin: 0 0 8px;
}

.welcome-card p {
  color: var(--mp-night-muted);
  margin: 0;
}

.profile-card {
  padding: 25px;
  border: 1px solid var(--mp-glass-border);
  border-radius: var(--mp-radius-lg);
  background: var(--mp-glass);
  box-shadow: var(--mp-glass-shadow);
  backdrop-filter: var(--mp-blur);
  -webkit-backdrop-filter: var(--mp-blur);
}

.profile-card h2 {
  color: #102a43;
  font-size: 19px;
  margin: 0 0 20px;
}

.profile-row {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 15px 0;
  border-bottom: 1px solid #edf1f5;
}

.profile-row span {
  color: var(--mp-muted);
}

.profile-row strong {
  color: #102a43;
  text-align: right;
}

@media (max-width: 550px) {
  .profile-row {
    flex-direction: column;
    gap: 5px;
  }
}
</style>
