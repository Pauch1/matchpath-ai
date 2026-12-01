<template>
  <ion-button class="sign-out-btn" aria-label="Sign out" @click="confirmOpen = true">
    <ion-icon slot="start" :icon="logOutOutline" aria-hidden="true" />
    Sign out
  </ion-button>
  <ion-alert
    :is-open="confirmOpen"
    header="Sign out of MatchPath AI?"
    message="You can sign back in anytime to continue."
    :buttons="alertButtons"
    @didDismiss="confirmOpen = false"
  />
</template>

<script setup lang="ts">
import { IonAlert, IonButton, IonIcon } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { logoutUser } from '@/services/authService';

const router = useRouter();
const confirmOpen = ref(false);

const alertButtons = [
  { text: 'Cancel', role: 'cancel' },
  {
    text: 'Sign out',
    role: 'confirm',
    handler: () => {
      void signOut();
    }
  }
];

async function signOut(): Promise<void> {
  await logoutUser();
  await router.replace('/login');
}
</script>

<style scoped>
.sign-out-btn {
  min-height: 44px;
  min-width: 44px;
  --padding-start: 10px;
  --padding-end: 10px;
}
</style>
