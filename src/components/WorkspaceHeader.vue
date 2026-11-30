<template>
  <ion-header class="ion-no-border workspace-header">
    <ion-toolbar>
      <ion-buttons v-if="backHref" slot="start">
        <ion-back-button :default-href="backHref" aria-label="Go back" />
      </ion-buttons>
      <ion-title>
        <span class="workspace-identity">
          <img src="/matchpath-mark.png" alt="" width="27" height="27" />
          <span>{{ title }}</span>
        </span>
      </ion-title>
      <ion-buttons v-if="$slots.actions" slot="end"><slot name="actions" /></ion-buttons>
    </ion-toolbar>
  </ion-header>
</template>

<script setup lang="ts">
import { IonBackButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/vue';

defineProps<{ title: string; backHref?: string }>();
</script>
