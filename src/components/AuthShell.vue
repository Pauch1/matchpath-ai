<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="shell">
        <aside class="brand-panel">
          <router-link to="/home" class="home-link" aria-label="MatchPath AI home"><brand-lockup /></router-link>
          <div class="pitch">
            <h2>{{ headline }}</h2>
            <p>{{ blurb }}</p>
          </div>
          <span class="team">Team Mix N’ Match</span>
        </aside>
        <main class="form-panel">
          <div class="card"><slot /></div>
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent } from '@ionic/vue';
import BrandLockup from '@/components/BrandLockup.vue';

defineProps<{ headline: string; blurb: string }>();
</script>

<style scoped>
.shell { min-height: 100%; display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); }
.brand-panel { display: flex; flex-direction: column; justify-content: space-between; gap: 40px; padding: clamp(22px, 6vw, 76px); background: var(--mp-night); color: var(--mp-night-text); }
.home-link { align-self: flex-start; color: inherit; text-decoration: none; }
.pitch { max-width: 430px; }
.pitch h2 { font-size: clamp(32px, 4.5vw, 61px); line-height: 1.04; margin: 0 0 20px; }
.pitch p, .team { color: var(--mp-night-muted); line-height: 1.65; }
.team { font-size: 13px; }
.form-panel { display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: clamp(14px, 5vw, 56px); }
.card { width: 100%; min-width: 0; max-width: 480px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius); padding: clamp(20px, 5vw, 38px); background: var(--mp-surface); color: var(--mp-ink); }
@media (max-width: 720px) {
  .shell { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
  .brand-panel { padding: 14px max(16px, env(safe-area-inset-left)); }
  .pitch, .team { display: none; }
  .form-panel { place-items: start center; padding-top: 24px; }
}
</style>
