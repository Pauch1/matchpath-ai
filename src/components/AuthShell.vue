<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="shell">
        <aside class="brand-panel">
          <router-link to="/home" class="brand">
            <span class="logo">TA</span>
            <span><strong>DOST TechAssist AI</strong><small>Technology Assistance Platform</small></span>
          </router-link>
          <div class="pitch">
            <h2>{{ headline }}</h2>
            <p>{{ blurb }}</p>
            <ul>
              <li><ion-icon :icon="checkmarkCircleOutline" /> Needs assessment and technology matching</li>
              <li><ion-icon :icon="checkmarkCircleOutline" /> Recommendations reviewed by DOST personnel</li>
              <li><ion-icon :icon="checkmarkCircleOutline" /> Links to verified experts and institutions</li>
            </ul>
          </div>
          <small class="copy">© 2026 DOST TechAssist AI</small>
        </aside>

        <main class="form-panel">
          <div class="card"><slot /></div>
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import { checkmarkCircleOutline } from 'ionicons/icons';

defineProps<{ headline: string; blurb: string }>();
</script>

<style scoped>
ion-content { --background: #f4f7fb; }
.shell { min-height: 100%; display: grid; grid-template-columns: 1fr 1fr; }
.brand-panel { background: #102a43; color: #fff; padding: 36px 48px; display: flex; flex-direction: column; justify-content: space-between; gap: 32px; }
.brand { display: flex; align-items: center; gap: 12px; color: #fff; text-decoration: none; }
.brand small { display: block; color: #9fb3c8; font-size: 12px; }
.logo { width: 42px; height: 42px; border-radius: 11px; background: #1769aa; display: grid; place-items: center; font-weight: 800; }
.pitch h2 { font-size: clamp(24px, 3vw, 34px); line-height: 1.2; margin: 0 0 12px; }
.pitch p { color: #bcccdc; line-height: 1.6; margin: 0 0 22px; }
.pitch ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; color: #d9e2ec; }
.pitch li { display: flex; gap: 10px; align-items: center; }
.pitch ion-icon { color: #4fb3f6; font-size: 20px; flex: none; }
.copy { color: #829ab1; }
.form-panel { display: grid; place-items: center; padding: 32px 20px; }
.card { width: 100%; max-width: 440px; background: #fff; border: 1px solid #e2eaf1; border-radius: 16px; padding: 32px; box-shadow: 0 10px 30px rgba(16, 42, 67, 0.07); color: #102a43; }
@media (max-width: 820px) {
  .shell { grid-template-columns: 1fr; }
  .brand-panel { padding: 22px 24px; }
  .pitch ul, .copy { display: none; }
}
</style>
