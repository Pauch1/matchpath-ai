<template>
  <ion-button @click="signOut">
    <ion-icon slot="start" :icon="logOutOutline" />
    Sign out
  </ion-button>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { IonButton, IonIcon } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { logoutUser } from '@/services/authService';

const router = useRouter();

async function signOut() {
  await logoutUser();
  await router.replace('/login');
}
</script>
