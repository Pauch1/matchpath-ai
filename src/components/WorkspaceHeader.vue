<template>
  <ion-header class="ion-no-border workspace-header">
    <ion-toolbar>
      <ion-buttons v-if="backHref" slot="start">
        <router-link :to="backHref" class="back-dashboard-btn" aria-label="Back to dashboard">
          <ion-icon :icon="arrowBackOutline" aria-hidden="true" />
        </router-link>
      </ion-buttons>
      <ion-title>
        <span class="workspace-identity">
          <img src="/matchpath-mark.svg" alt="" width="27" height="27" />
          <span class="workspace-identity-text">
            <span class="workspace-brand-name">MatchPath AI</span>
            <span>{{ title }}</span>
          </span>
        </span>
      </ion-title>
      <ion-buttons v-if="$slots.actions" slot="end"><slot name="actions" /></ion-buttons>
    </ion-toolbar>
    <nav v-if="showMsmeNav" class="workspace-subnav" aria-label="MSME workspace navigation">
      <div class="subnav-inner">
        <router-link
          v-for="item in msmeLinks"
          :key="item.to"
          :to="item.to"
          :aria-current="route.path === item.to ? 'page' : undefined"
        >
          {{ item.label }}
        </router-link>
      </div>
    </nav>
  </ion-header>
</template>

<script setup lang="ts">
import { IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/vue';
import { arrowBackOutline } from 'ionicons/icons';
import { useRoute } from 'vue-router';

defineProps<{ title: string; backHref?: string; showMsmeNav?: boolean }>();

const route = useRoute();
const msmeLinks = [
  { label: 'Overview', to: '/msme/dashboard' },
  { label: 'Assessment', to: '/msme/assessment' },
  { label: 'Matches', to: '/msme/technology-matching' },
  { label: 'SETUP App', to: '/msme/setup-application' },
  { label: 'Directory', to: '/directory' }
];
</script>

<style scoped>
.back-dashboard-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  border-radius: var(--mp-radius-md);
  color: inherit;
  text-decoration: none;
  font-size: 22px;
  transition: background-color 160ms var(--mp-ease);
}
.back-dashboard-btn:hover {
  background: rgba(255, 255, 255, 0.12);
}
.back-dashboard-btn:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: -4px;
}
.workspace-subnav {
  background: rgba(13, 37, 82, 0.82);
  border-top: 1px solid var(--mp-night-border);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  padding-inline: max(12px, var(--ion-safe-area-left, 0px)) max(12px, var(--ion-safe-area-right, 0px));
  overflow-x: auto;
  scrollbar-width: none;
}
.workspace-subnav::-webkit-scrollbar { display: none; }
.subnav-inner {
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: 1050px;
  margin-inline: auto;
  min-width: max-content;
}
.workspace-subnav a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 12px;
  color: var(--mp-night-muted);
  font-size: var(--mp-text-sm);
  font-weight: 600;
  text-decoration: none;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  --mp-focus: var(--mp-accent-bright);
  transition: color 160ms var(--mp-ease), border-color 160ms var(--mp-ease);
}
.workspace-subnav a:hover {
  color: var(--mp-night-text);
}
.workspace-subnav a[aria-current='page'] {
  color: var(--mp-night-text);
  border-bottom-color: var(--mp-accent-bright);
}
@media (prefers-reduced-motion: reduce) {
  .back-dashboard-btn,
  .workspace-subnav a { transition: none; }
}
</style>
