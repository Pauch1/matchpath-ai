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
          <div class="frame hero-stack">
            <h1 id="hero-title">Find the right <span>technology</span> for your business.</h1>
            <p class="hero-lead">Compare DOST-reviewed equipment, check site feasibility, and connect with local technical specialists.</p>
            <router-link to="/register" class="mp-button mp-button-primary hero-cta">
              Start your assessment <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
            </router-link>

            <figure class="hero-stage">
              <img
                :src="heroImage"
                width="1408"
                height="792"
                alt="A brushed stainless-steel cabinet dryer holding trays of golden mango slices inside a sunlit MIMAROPA food-processing workshop"
                fetchpriority="high"
                decoding="async"
              />
              <a class="example-link" href="#example-match" @click.prevent="goToSection('example-match')">
                See a sample match <ion-icon :icon="arrowDownOutline" aria-hidden="true" />
              </a>
            </figure>
          </div>
        </section>

        <section id="how-it-works" class="process frame" aria-labelledby="process-title" tabindex="-1">
          <div class="process-sheet process-layout">
            <div class="process-lead">
              <h2 id="process-title">How it works</h2>
              <p>From business intake to DOST-reviewed options and provincial technical support.</p>
            </div>
            <ol>
              <li v-for="(step, idx) in steps" :key="step.title">
                <span class="step-index" aria-hidden="true">{{ idx + 1 }}</span>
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
              <h2 id="example-title">Cabinet dryer</h2>
              <p class="example-sub">Sample technology match profile reviewed by DOST personnel before equipment acquisition.</p>
            </header>
            <dl class="example-sheet">
              <div><dt>Business need</dt><dd>Inconsistent drying between batches of fruit during humid weather.</dd></div>
              <div><dt>Why it fits</dt><dd>Enclosed airflow and temperature controls help batches reach uniform moisture targets.</dd></div>
              <div><dt>Next step</dt><dd>Verify batch weight capacity, power supply, and floor space with a specialist.</dd></div>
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

const heroImage = '/hero-workshop.jpg';
const steps = [
  { title: 'Describe your business', text: 'Share your current process, batch capacity, site utilities, and operating constraints.' },
  { title: 'Compare technology matches', text: 'Review ranked equipment and digital tools alongside indicative costs and site warnings.' },
  { title: 'Connect with DOST experts', text: 'Receive PSTO human review, verified referrals, and practical next steps before investing.' }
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
  --page-gutter: clamp(16px, 4vw, 64px);
}
.landing ion-toolbar {
  --background: rgba(243, 248, 255, 0.76);
  --color: var(--mp-ink);
  --padding-start: var(--ion-safe-area-left, 0);
  --padding-end: var(--ion-safe-area-right, 0);
  border-bottom: 1px solid rgba(19, 87, 198, 0.12);
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
}
.landing ion-content { --background: transparent; }
.frame { width: min(1240px, calc(100% - 2 * var(--page-gutter))); margin-inline: auto; }
.nav { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 72px; }
.nav nav { display: flex; align-items: center; gap: clamp(14px, 3vw, 32px); }
.brand-home, .nav nav a { color: inherit; text-decoration: none; }
.brand-home :deep(.brand-ai) { color: var(--mp-accent); }
.process-link { padding-block: 12px; font-size: var(--mp-text-body); font-weight: 600; color: var(--mp-ink); }
.process-link:hover { color: var(--mp-accent); text-decoration: underline; text-underline-offset: 4px; }
.nav .mp-button-quiet { border-color: var(--mp-border); background: var(--mp-glass-strong); color: var(--mp-ink); }
.nav .mp-button-quiet:hover { border-color: var(--mp-accent); background: var(--mp-accent-soft); }

.hero { padding-block: clamp(32px, 5vw, 68px) clamp(40px, 6vw, 84px); background: transparent; color: var(--mp-ink); }
.hero-stack { display: grid; justify-items: center; text-align: center; }
.hero h1 {
  margin: 0;
  max-width: 15ch;
  font-size: clamp(2.5rem, 6.2vw, 5.25rem);
  font-weight: 700;
  letter-spacing: -0.045em;
  line-height: 0.96;
  color: var(--mp-ink);
}
.hero h1 span { color: var(--mp-accent); }
.hero-lead {
  max-width: 50ch;
  margin: 20px 0 26px;
  font-size: var(--mp-text-body);
  line-height: 1.6;
  color: var(--mp-muted);
}
.hero-cta { min-height: 48px; padding-inline: 22px; box-shadow: 0 10px 24px -10px rgba(19, 87, 198, 0.45); }
.hero-cta ion-icon, .foot .mp-button-primary ion-icon { margin-inline-start: 4px; font-size: 18px; }

.hero-stage {
  position: relative;
  width: 100%;
  margin: clamp(28px, 4vw, 48px) 0 0;
  aspect-ratio: 16 / 9;
  padding: 8px;
  border-radius: var(--mp-radius-xl);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.62);
  box-sizing: border-box;
}
.hero-stage img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: calc(var(--mp-radius-xl) - 6px);
}
.example-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  position: absolute;
  inset-inline-start: clamp(18px, 2.5vw, 30px);
  inset-block-end: clamp(18px, 2.5vw, 30px);
  padding: 6px 16px;
  border-radius: var(--mp-radius-md);
  border: 1px solid rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.84);
  color: var(--mp-ink);
  font-size: var(--mp-text-sm);
  font-weight: 600;
  text-decoration: none;
  transition: background-color 180ms var(--mp-ease), border-color 180ms var(--mp-ease);
}
.example-link:hover { background: var(--mp-accent-soft); border-color: var(--mp-accent); }
.example-link ion-icon { color: var(--mp-accent); font-size: 18px; }

.process { padding-block: clamp(24px, 4vw, 48px) clamp(48px, 6vw, 84px); scroll-margin-top: 16px; }
.process h2, .example h2 { margin: 0; font-size: clamp(2rem, 4.4vw, 3.5rem); line-height: 1; letter-spacing: -0.04em; }
.process-sheet {
  padding: clamp(24px, 4vw, 44px);
  border-radius: var(--mp-radius-xl);
  border: 1px solid var(--mp-border);
  background: rgba(255, 255, 255, 0.92);
}
.process-layout { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); gap: clamp(24px, 4vw, 56px); align-items: start; }
.process-lead p { margin: 14px 0 0; max-width: 34ch; color: var(--mp-muted); font-size: var(--mp-text-body); line-height: 1.6; }
.process ol { margin: 0; padding: 0; list-style: none; border-block: 1px solid var(--mp-border); }
.process li { display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 14px; align-items: start; padding: 20px 0; }
.process li + li { border-top: 1px solid var(--mp-border); }
.step-index { font-family: var(--mp-heading); font-size: var(--mp-text-heading); font-weight: 700; font-variant-numeric: tabular-nums; color: var(--mp-accent); line-height: 1.1; }
.process h3 { margin: 0 0 6px; font-size: var(--mp-text-heading); line-height: 1.2; }
.process li p { margin: 0; max-width: 52ch; color: var(--mp-muted); font-size: var(--mp-text-body); line-height: 1.6; }

.example { background: var(--mp-night-canvas); color: var(--mp-night-text); padding-block: clamp(48px, 6vw, 88px); --mp-focus: var(--mp-accent-bright); scroll-margin-top: 16px; }
.example h2 { color: var(--mp-night-text); }
.example-grid { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr); gap: clamp(24px, 4vw, 48px); align-items: start; }
.example-sub { color: var(--mp-night-muted); font-size: var(--mp-text-body); line-height: 1.6; margin: 14px 0 0; max-width: 36ch; }
.example-sheet {
  margin: 0;
  padding: clamp(16px, 3vw, 28px);
  border-radius: var(--mp-radius-xl);
  border: 1px solid var(--mp-night-border);
  background: var(--mp-dark-glass);
  box-shadow: var(--mp-dark-glass-shadow);
}
.example dl > div { display: grid; grid-template-columns: minmax(110px, 0.36fr) minmax(0, 1fr); gap: 12px; padding: 16px 0; border-top: 1px solid var(--mp-night-border); }
.example dl > div:first-child { border-top: 0; padding-top: 0; }
.example dl > div:last-child { padding-bottom: 0; }
.example dt { color: var(--mp-accent-bright); font-size: var(--mp-text-sm); font-weight: 600; }
.example dd { margin: 0; font-size: var(--mp-text-body); line-height: 1.55; }

footer { color: var(--mp-night-text); background: var(--mp-night); border-top: 1px solid var(--mp-night-border); --mp-focus: var(--mp-accent-bright); }
.foot { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; padding-block: 24px; }
.foot > span:nth-child(2) { color: var(--mp-night-muted); font-size: var(--mp-text-sm); }
.foot .mp-button-primary { color: var(--mp-night); background: var(--mp-accent-bright); }
.foot .mp-button-primary:hover { background: var(--mp-night-text); }
:is(.process, .example):focus-visible { outline: 3px solid var(--mp-focus, var(--mp-accent)); outline-offset: -4px; }

@supports (backdrop-filter: blur(1px)) {
  .hero-stage {
    background: rgba(255, 255, 255, 0.56);
    box-shadow: var(--mp-glass-shadow);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
  .example-link {
    backdrop-filter: blur(12px) saturate(160%);
    -webkit-backdrop-filter: blur(12px) saturate(160%);
  }
  .process-sheet {
    background: var(--mp-glass);
    border-color: var(--mp-glass-border);
    box-shadow: var(--mp-glass-shadow);
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
  .example-sheet {
    backdrop-filter: var(--mp-blur);
    -webkit-backdrop-filter: var(--mp-blur);
  }
}

@media (max-width: 820px) {
  .process-layout, .example-grid { grid-template-columns: minmax(0, 1fr); gap: 22px; }
}
@media (max-width: 560px) {
  .nav { min-height: 60px; }
  .nav .process-link { display: none; }
  .hero-stack { justify-items: start; text-align: left; }
  .hero-stage { aspect-ratio: 4 / 3; border-radius: var(--mp-radius-lg); padding: 6px; }
  .hero-stage img { border-radius: calc(var(--mp-radius-lg) - 4px); }
  .example dl > div { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .foot { justify-content: flex-start; }
  .foot > span:nth-child(2) { flex-basis: 100%; }
}
@media (prefers-reduced-motion: no-preference) {
  .example-link ion-icon, .hero-cta ion-icon { transition: transform 180ms var(--mp-ease); }
  .example-link:hover ion-icon { transform: translateY(2px); }
  .hero-cta:hover ion-icon { transform: translateX(3px); }
}
@media (prefers-reduced-motion: reduce) {
  .example-link, .example-link ion-icon, .hero-cta ion-icon { transition: none; }
}
</style>
