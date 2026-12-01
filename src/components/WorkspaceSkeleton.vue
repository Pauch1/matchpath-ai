<template>
  <div class="loading-layout" :class="layout" role="status" :aria-label="label">
    <div v-for="index in cards" :key="index" class="loading-card" aria-hidden="true">
      <ion-skeleton-text :animated="false" class="short" />
      <ion-skeleton-text :animated="false" class="large" />
      <ion-skeleton-text :animated="false" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { IonSkeletonText } from '@ionic/vue';

withDefaults(defineProps<{ label: string; cards?: number; layout?: 'grid' | 'stack' }>(), {
  cards: 3,
  layout: 'grid'
});
</script>

<style scoped>
.loading-layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 12px; margin: 14px 0; }
.loading-layout.stack { grid-template-columns: minmax(0, 1fr); }
.loading-card { background: var(--mp-surface); border: 1px solid var(--mp-border); border-radius: var(--mp-radius); padding: 18px; }
ion-skeleton-text { --background: #e2e9f0; --border-radius: 5px; margin: 0 0 10px; height: 11px; }
.short { width: 56%; }
.large { width: 38%; height: 24px; }
</style>
