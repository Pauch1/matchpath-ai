<template>
  <ion-page class="landing">
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <div class="nav frame">
          <router-link to="/home" class="brand-home" aria-label="MatchPath AI home"><brand-lockup /></router-link>
          <nav aria-label="Main navigation">
            <a class="process-link" href="#how-it-works" @click.prevent="goToSection('how-it-works')">How it works</a>
            <router-link class="mp-button mp-button-quiet" to="/login">Sign in</router-link>
          </nav>
        </div>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <div>
        <section class="hero" aria-labelledby="hero-title">
          <div class="frame hero-grid">
            <div class="hero-copy">
              <h1 id="hero-title"><span>Find the right</span> <span>technology</span> <span>for your business.</span></h1>
              <p>Describe your business, compare technologies that fit, and get advice on what to check before you invest.</p>
              <router-link to="/register" class="mp-button mp-button-primary">
                Start your assessment <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
              </router-link>
            </div>

            <figure class="hero-visual">
              <img :src="heroImage" width="1200" height="800" alt="A small food processor loads a tray of mango slices into a cabinet dryer" fetchpriority="high" decoding="async" />
              <a class="example-link" href="#example-match" @click.prevent="goToSection('example-match')">
                See a sample match <ion-icon :icon="arrowDownOutline" aria-hidden="true" />
              </a>
            </figure>
          </div>
        </section>

        <section id="how-it-works" class="process frame" aria-labelledby="process-title" tabindex="-1">
          <div class="process-layout">
            <div class="process-lead">
              <h2 id="process-title">How it works</h2>
              <p>Three practical steps from business intake to DOST-reviewed equipment options and local technical referrals.</p>
            </div>
            <ol>
              <li v-for="(step, idx) in steps" :key="step.title">
                <span class="step-index" aria-hidden="true">0{{ idx + 1 }}</span>
                <div>
                  <h3>{{ step.title }}</h3>
                  <p>{{ step.text }}</p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section id="example-match" class="example" aria-labelledby="example-title" tabindex="-1">
          <div class="frame example-grid">
            <header>
              <p class="example-label">Example technology match</p>
              <h2 id="example-title">Cabinet dryer</h2>
            </header>
            <dl>
              <div><dt>Business need</dt><dd>Inconsistent drying between batches of fruit.</dd></div>
              <div><dt>Why it fits</dt><dd>Controlled airflow and temperature can make drying more consistent.</dd></div>
              <div><dt>Next step</dt><dd>Check batch capacity and power requirements with a technical expert.</dd></div>
            </dl>
          </div>
        </section>
      </div>

      <footer>
        <div class="frame foot">
          <brand-lockup />
          <span>Team Mix N’ Match · Mindoro State University</span>
          <router-link to="/register" class="mp-button mp-button-primary">
            Create an MSME account <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
          </router-link>
        </div>
      </footer>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonHeader, IonIcon, IonPage, IonToolbar } from '@ionic/vue';
import { arrowDownOutline, arrowForwardOutline } from 'ionicons/icons';
import BrandLockup from '@/components/BrandLockup.vue';

const heroImage = '/technology-match-hero.webp';
const steps = [
  { title: 'Describe your business', text: 'Tell us about your current practices, challenges, and goals.' },
  { title: 'Compare technology matches', text: 'See ranked options, indicative costs, and what each option requires.' },
  { title: 'Get technical guidance', text: 'Find specialists and support programs, and get DOST review of your recommendations.' }
];

function goToSection(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  section.focus({ preventScroll: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
</script>

<style scoped>
.landing {
  --hero-frame: var(--mp-accent-soft);
  --page-gutter: clamp(16px, 4vw, 64px);
}
.landing ion-toolbar {
  --background: var(--hero-frame);
  --color: var(--mp-night);
  --padding-start: var(--ion-safe-area-left, 0);
  --padding-end: var(--ion-safe-area-right, 0);
}
.landing ion-content { --background: var(--mp-bg); }
.frame { width: min(1320px, calc(100% - 2 * var(--page-gutter))); margin-inline: auto; }
.nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; min-height: 72px; }
.nav nav { display: flex; align-items: center; gap: clamp(14px, 3vw, 36px); }
.brand-home, .nav nav a { color: inherit; text-decoration: none; }
.brand-home :deep(.brand-ai) { color: var(--mp-accent); }
.process-link { padding-block: 12px; font-size: 14px; font-weight: 600; }
.process-link:hover { text-decoration: underline; text-underline-offset: 4px; }
.nav .mp-button-quiet { border-color: #9bbad3; border-radius: var(--mp-radius-md); }
.nav .mp-button-quiet:hover { background: #d9eaf8; }

.hero { color: var(--mp-night); background: var(--hero-frame); border-top: 1px solid #cfdfed; }
.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.17fr) minmax(0, 0.83fr);
  align-items: center;
  gap: clamp(24px, 4vw, 60px);
  padding-block: clamp(62px, 7.6vw, 120px);
}
.hero h1 { margin: 0; font-size: clamp(44px, 6.8vw, 110px); font-weight: 700; letter-spacing: -.065em; line-height: .89; text-transform: uppercase; }
.hero h1 span { display: block; }
.hero h1 span:last-child { margin-top: .28em; color: var(--mp-accent); font-size: .59em; letter-spacing: -.05em; line-height: 1; }
.hero-copy > p { max-width: 39ch; margin: clamp(20px, 3vw, 38px) 0 24px; font-size: clamp(16px, 1.45vw, 21px); line-height: 1.58; color: var(--mp-muted); }
.hero-copy > a, .foot > a { border-radius: var(--mp-radius-md); padding-inline: 20px; min-height: 48px; }
.hero-copy > a ion-icon, .foot > a ion-icon { margin-inline-start: 8px; font-size: 19px; }

.hero-visual { position: relative; min-width: 0; margin: 0; aspect-ratio: 1.06; isolation: isolate; }
.hero-visual img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 58% 49%; border-radius: clamp(30px, 6vw, 94px) var(--mp-radius-lg) var(--mp-radius-lg) var(--mp-radius-lg); background: var(--mp-night-panel); }
.example-link {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-height: 46px;
  position: absolute;
  inset-inline-start: clamp(12px, 2vw, 24px);
  inset-block-end: clamp(12px, 2vw, 24px);
  padding: 6px 14px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface);
  color: var(--mp-night);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}
.example-link:hover { background: var(--mp-accent-soft); }
.example-link ion-icon { color: var(--mp-accent); font-size: 20px; }

.process { padding-block: clamp(45px, 5vw, 78px) clamp(52px, 7vw, 100px); scroll-margin-top: 14px; }
.process h2, .example h2 { margin: 0; font-size: clamp(36px, 5.45vw, 78px); line-height: .98; letter-spacing: -.066em; }
.process-layout { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: clamp(24px, 4vw, 56px); align-items: start; }
.process-lead p { margin: 14px 0 0; max-width: 36ch; color: var(--mp-muted); font-size: 16px; line-height: 1.58; }
.process ol { margin: 0; padding: 0; list-style: none; border-block: 1px solid var(--mp-border); }
.process li { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 12px; align-items: start; padding: 20px 0; }
.process li + li { border-top: 1px solid var(--mp-border); }
.step-index { font-family: var(--mp-heading); font-size: 14px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--mp-accent); padding-top: 4px; }
.process h3 { margin: 0 0 6px; font-size: clamp(20px, 2.1vw, 26px); line-height: 1.16; }
.process li p { margin: 0; max-width: 48ch; color: var(--mp-muted); font-size: 15px; line-height: 1.58; }

.example { background: var(--mp-night); color: var(--mp-night-text); padding-block: clamp(40px, 6vw, 88px); --mp-focus: var(--mp-accent-bright); }
.example-grid { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.1fr); gap: 35px; align-items: start; }
.example-label { color: var(--mp-accent-bright); font-size: 14px; font-weight: 600; margin: 0 0 14px; }
.example dl { margin: 0; }
.example dl > div { display: grid; grid-template-columns: minmax(90px, .41fr) minmax(0,1fr); gap: 12px; padding: 14px 0; border-top: 1px solid var(--mp-night-border); }
.example dl > div:last-child { border-bottom: 1px solid var(--mp-night-border); }
.example dt { color: var(--mp-accent-bright); font-weight: 600; }
.example dd { margin: 0; line-height: 1.5; }
footer { color: var(--mp-night-text); background: var(--mp-night); border-top: 1px solid var(--mp-night-border); --mp-focus: var(--mp-accent-bright); }
.foot { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; padding-block: 24px; }
.foot > span:nth-child(2) { color: var(--mp-night-muted); font-size: 13px; }
.foot .mp-button-primary { color: var(--mp-night); background: var(--mp-accent-bright); }
.foot .mp-button-primary:hover { background: var(--mp-night-text); }
:is(.process, .example):focus-visible { outline: 3px solid var(--mp-focus, var(--mp-accent)); outline-offset: -4px; }

@media (max-width: 820px) {
  .hero-grid { grid-template-columns: minmax(0,1fr); padding-block: 45px 36px; }
  .hero h1 { font-size: clamp(43px, 10vw, 84px); }
  .hero-visual { aspect-ratio: 1.52; }
  .hero-visual img { border-top-left-radius: 46px; }
  .process-layout { grid-template-columns: minmax(0,1fr); gap: 22px; }
  .example-grid { grid-template-columns: minmax(0,1fr); gap: 22px; }
}
@media (max-width: 560px) {
  .nav { min-height: 60px; }
  .nav .process-link { display: none; }
  .hero-grid { padding-top: 36px; }
  .hero-copy > p { margin-bottom: 18px; }
  .hero-visual { aspect-ratio: 1.18; }
  .process li { grid-template-columns: 36px minmax(0, 1fr); padding: 16px 0; }
  .foot { justify-content: flex-start; }
  .foot > span:nth-child(2) { flex-basis: 100%; }
}
@media (prefers-reduced-motion: no-preference) {
  .example-link ion-icon, .hero-copy > a ion-icon { transition: transform 160ms ease; }
  .example-link:hover ion-icon { transform: translateY(2px); }
  .hero-copy > a:hover ion-icon { transform: translateX(3px); }
}
</style>
