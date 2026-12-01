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
        <div class="form-panel">
          <div class="form-stack">
            <router-link to="/home" class="back-home">
              <ion-icon :icon="arrowBackOutline" aria-hidden="true" />
              Back to home
            </router-link>
            <div class="card"><slot /></div>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import { arrowBackOutline } from 'ionicons/icons';
import BrandLockup from '@/components/BrandLockup.vue';

defineProps<{ headline: string; blurb: string }>();
</script>

<style scoped>
.shell { min-height: 100%; display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); background: transparent; }
.brand-panel { display: flex; flex-direction: column; justify-content: space-between; gap: 40px; padding: clamp(24px, 6vw, 76px); background: var(--mp-night-canvas); color: var(--mp-night-text); border-right: 1px solid var(--mp-night-border); }
.home-link { align-self: flex-start; color: inherit; text-decoration: none; }
.pitch { max-width: 430px; }
.pitch h2 { color: var(--mp-night-text); font-size: clamp(2rem, 4.2vw, 3.5rem); line-height: 1.03; letter-spacing: -0.035em; margin: 0 0 18px; }
.pitch p, .team { color: var(--mp-night-muted); line-height: 1.6; }
.pitch p { font-size: var(--mp-text-body); margin: 0; }
.team { font-size: var(--mp-text-sm); }
.form-panel { display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; padding: clamp(16px, 5vw, 56px); }
.form-stack { width: 100%; min-width: 0; max-width: 460px; display: grid; gap: 10px; }
.back-home {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  justify-self: start;
  min-height: 44px;
  padding: 0 12px 0 10px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: rgba(255, 255, 255, 0.72);
  color: var(--mp-ink);
  font-size: var(--mp-text-sm);
  font-weight: 600;
  text-decoration: none;
  transition: background-color 180ms var(--mp-ease), border-color 180ms var(--mp-ease), color 180ms var(--mp-ease);
}
.back-home:hover {
  border-color: var(--mp-accent);
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
}
.back-home ion-icon { font-size: 17px; flex: none; }
.card {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-xl);
  padding: clamp(22px, 5vw, 36px);
  background: rgba(255, 255, 255, 0.94);
  color: var(--mp-ink);
}
@supports (backdrop-filter: blur(1px)) {
  .back-home {
    background: var(--mp-glass);
    border-color: var(--mp-glass-border);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
  .card {
    background: var(--mp-glass-strong);
    border-color: var(--mp-glass-border);
    box-shadow: var(--mp-glass-shadow);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
}
@media (max-width: 720px) {
  .shell { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
  .brand-panel { padding: 14px max(16px, env(safe-area-inset-left)); border-right: 0; border-bottom: 1px solid var(--mp-night-border); }
  .pitch, .team { display: none; }
  .form-panel { place-items: start center; padding-top: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .back-home { transition: none; }
}
</style>
