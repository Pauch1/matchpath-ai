
<template>
  <ion-app>
    <ion-router-outlet />
    <floating-chatbot-widget />
  </ion-app>
</template>

<script setup lang="ts">
import {
  IonApp,
  IonRouterOutlet
} from '@ionic/vue';

import FloatingChatbotWidget from '@/components/FloatingChatbotWidget.vue';
</script>
