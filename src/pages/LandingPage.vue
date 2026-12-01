<template>
  <ion-page class="landing">
    <ion-header class="ion-no-border landing-header">
      <ion-toolbar>
        <div class="nav frame">
          <router-link to="/home" class="brand-home" aria-label="MatchPath AI home">
            <brand-lockup />
          </router-link>
          <nav class="nav-center" aria-label="Page sections">
            <a href="#sandbox" @click.prevent="goToSection('sandbox')">Sandbox</a>
            <a href="#capabilities" @click.prevent="goToSection('capabilities')">Capabilities</a>
            <a href="#how-it-works" @click.prevent="goToSection('how-it-works')">How it works</a>
            <a href="#faq" @click.prevent="goToSection('faq')">FAQ</a>
          </nav>
          <div class="nav-actions">
            <router-link class="nav-login" to="/login">Sign in</router-link>
            <router-link class="ann-btn ann-btn-brand nav-cta" to="/register">Get started</router-link>
          </div>
        </div>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true">
      <div class="landing-body">
        <!-- 1. Dark Curved Perspective Photo Wall Hero -->
        <section class="hero" aria-labelledby="hero-title">
          <div class="hero-backdrop" aria-hidden="true">
            <div class="curved-wall">
              <div v-for="(tile, idx) in wallTiles" :key="idx" class="wall-card" :class="tile.src ? 'wall-card-photo' : 'wall-card-spec'">
                <img
                  v-if="tile.src"
                  :src="tile.src"
                  alt=""
                  width="1408"
                  height="792"
                  :fetchpriority="idx === 0 ? 'high' : undefined"
                  decoding="async"
                />
                <template v-else>
                  <span>{{ tile.kicker }}</span>
                  <strong>{{ tile.metric }}</strong>
                  <small>{{ tile.sub }}</small>
                </template>
              </div>
            </div>
            <div class="hero-vignette" />
          </div>

          <div class="frame hero-stack">
            <h1 id="hero-title">Find the right technology for your business.</h1>
            <p class="hero-lead">
              Classify technical needs, scope verified equipment leads for DOST SETUP assistance, and support faster consultations with an interactive DOST decision chatbot.
            </p>
            <router-link to="/register" class="ann-btn ann-btn-brand hero-cta">
              Start your assessment <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
            </router-link>
          </div>
        </section>

        <!-- 2. Interactive Sandbox (Dark frame + Light interactive stage) -->
        <section id="sandbox" class="sandbox-section" aria-labelledby="sandbox-title" tabindex="-1">
          <div class="frame sandbox-grid">
            <div class="sandbox-stage">
              <div class="stage-top">
                <div class="segmented" role="tablist" aria-label="Sample MSME equipment scenarios">
                  <button
                    v-for="(item, idx) in scenarios"
                    :key="item.id"
                    type="button"
                    role="tab"
                    :aria-selected="activeScenarioIdx === idx"
                    :class="{ active: activeScenarioIdx === idx }"
                    @click="selectScenario(idx)"
                  >
                    {{ item.shortTitle }}
                  </button>
                </div>
              </div>

              <div class="stage-preview">
                <div class="stage-visual">
                  <img
                    :src="activeScenario.image"
                    width="1408"
                    height="792"
                    :alt="activeScenario.imageAlt"
                    decoding="async"
                  />
                </div>
                <div class="stage-readout">
                  <h3>{{ activeScenario.title }}</h3>
                  <p>{{ activeScenario.summary }}</p>
                  <dl class="stage-metrics">
                    <div>
                      <dt>Monthly refund (36 mos)</dt>
                      <dd class="tabular">₱{{ monthlyRefund.toLocaleString('en-PH') }}</dd>
                    </div>
                    <div>
                      <dt>Approval tier</dt>
                      <dd>{{ approvalTier }}</dd>
                    </div>
                    <div>
                      <dt>DOST program track</dt>
                      <dd>{{ activeScenario.program }}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>

            <div class="sandbox-rail">
              <h2 id="sandbox-title">Try it before you apply.</h2>
              <p class="rail-copy">
                Adjust the indicative iFund equipment cost and switch MSME sectors to preview real DOST SETUP 4.0 refund terms.
              </p>

              <div class="param-table">
                <div class="param-row param-input-row">
                  <label for="ifund-amount">Requested iFund (₱5k – ₱5M)</label>
                  <div class="amount-input-box">
                    <span class="currency-prefix" aria-hidden="true">₱</span>
                    <input
                      id="ifund-amount"
                      v-model.number="requestedAmount"
                      type="number"
                      inputmode="numeric"
                      min="5000"
                      max="5000000"
                      step="5000"
                      class="tabular"
                      placeholder="85000"
                      @blur="clampRequestedAmount"
                    />
                  </div>
                </div>

                <div class="param-row">
                  <span>Interest rate</span>
                  <span class="param-value tabular">0%</span>
                </div>
                <div class="param-row">
                  <span>Grace period</span>
                  <span class="param-value tabular">12 months</span>
                </div>
                <div class="param-row">
                  <span>Utility check</span>
                  <span class="param-value">{{ activeScenario.utility }}</span>
                </div>
                <div class="param-row">
                  <span>Key prerequisite</span>
                  <span class="param-value">{{ activeScenario.prerequisite }}</span>
                </div>
              </div>

              <router-link to="/register" class="ann-btn ann-btn-surface rail-cta">
                Run full assessment for your business
              </router-link>
            </div>
          </div>
        </section>

        <!-- 3. Dark 3x2 Isometric Wireframe Feature Grid -->
        <section id="capabilities" class="features-section" aria-labelledby="capabilities-title" tabindex="-1">
          <div class="frame">
            <h2 id="capabilities-title" class="section-heading">Ready for RTEC before the site visit.</h2>
            <div class="wireframe-grid">
              <article v-for="feat in features" :key="feat.title" class="wireframe-cell">
                <div class="wireframe-art" aria-hidden="true">
                  <!-- Isometric SVG wireframes with electric blue accent strokes -->
                  <svg v-if="feat.icon === 'cube'" viewBox="0 0 120 96" fill="none">
                    <path d="M60 12L102 32V68L60 88L18 68V32L60 12Z" stroke="#dbeafe" stroke-opacity="0.38" stroke-width="1.2" />
                    <path d="M60 12V48M60 48L102 32M60 48L18 32" stroke="#dbeafe" stroke-opacity="0.3" stroke-width="1.2" />
                    <path d="M60 48V88" stroke="#389bff" stroke-width="1.6" />
                    <path d="M60 28L82 39V60L60 71L38 60V39L60 28Z" stroke="#389bff" stroke-width="1.4" />
                  </svg>
                  <svg v-else-if="feat.icon === 'layers'" viewBox="0 0 120 96" fill="none">
                    <path d="M60 14L104 32L60 50L16 32L60 14Z" stroke="#389bff" stroke-width="1.5" />
                    <path d="M16 48L60 66L104 48" stroke="#dbeafe" stroke-opacity="0.52" stroke-width="1.2" />
                    <path d="M16 64L60 82L104 64" stroke="#dbeafe" stroke-opacity="0.3" stroke-width="1.2" />
                  </svg>
                  <svg v-else-if="feat.icon === 'orbit'" viewBox="0 0 120 96" fill="none">
                    <ellipse cx="60" cy="48" rx="44" ry="20" stroke="#dbeafe" stroke-opacity="0.38" stroke-width="1.2" />
                    <ellipse cx="60" cy="48" rx="28" ry="34" stroke="#dbeafe" stroke-opacity="0.24" stroke-width="1.2" />
                    <circle cx="60" cy="48" r="10" stroke="#389bff" stroke-width="1.6" />
                    <circle cx="96" cy="39" r="3.5" fill="#389bff" />
                  </svg>
                  <svg v-else-if="feat.icon === 'bars'" viewBox="0 0 120 96" fill="none">
                    <rect x="20" y="54" width="18" height="28" stroke="#dbeafe" stroke-opacity="0.38" stroke-width="1.2" />
                    <rect x="51" y="34" width="18" height="48" stroke="#dbeafe" stroke-opacity="0.58" stroke-width="1.2" />
                    <rect x="82" y="16" width="18" height="66" stroke="#389bff" stroke-width="1.6" />
                    <path d="M14 82H106" stroke="#dbeafe" stroke-opacity="0.28" stroke-width="1.2" />
                  </svg>
                  <svg v-else-if="feat.icon === 'grid'" viewBox="0 0 120 96" fill="none">
                    <rect x="20" y="16" width="80" height="64" stroke="#dbeafe" stroke-opacity="0.38" stroke-width="1.2" />
                    <path d="M20 38H100M20 60H100M52 16V80" stroke="#dbeafe" stroke-opacity="0.28" stroke-width="1.2" />
                    <path d="M30 27L35 32L44 22" stroke="#389bff" stroke-width="1.6" />
                    <path d="M30 49L35 54L44 44" stroke="#389bff" stroke-width="1.6" />
                  </svg>
                  <svg v-else viewBox="0 0 120 96" fill="none">
                    <path d="M60 14L96 28V52C96 70 78 82 60 88C42 82 24 70 24 52V28L60 14Z" stroke="#dbeafe" stroke-opacity="0.44" stroke-width="1.2" />
                    <path d="M46 50L56 60L76 38" stroke="#389bff" stroke-width="1.8" />
                  </svg>
                </div>
                <h3>{{ feat.title }}</h3>
                <p>{{ feat.text }}</p>
              </article>
            </div>
          </div>
        </section>

        <!-- 4. Light Polarity Flip: Sample Match + DOST SETUP Sequence -->
        <section id="how-it-works" class="light-band" aria-labelledby="process-title" tabindex="-1">
          <div class="frame light-grid">
            <!-- Inverted pure-black showcase card (Annnimate Solo card signature) -->
            <article class="black-showcase-card" aria-labelledby="example-title">
              <h2 id="example-title">Cabinet dryer</h2>
              <p class="black-card-sub">
                Sample technology match profile reviewed by DOST PSTO-Romblon before equipment acquisition.
              </p>
              <dl class="black-dl">
                <div>
                  <dt>Business need</dt>
                  <dd>Inconsistent fruit drying during rainy and high-humidity coastal months.</dd>
                </div>
                <div>
                  <dt>Why it fits</dt>
                  <dd>Controlled heated airflow reaches uniform moisture targets independent of weather.</dd>
                </div>
                <div>
                  <dt>iFund estimate</dt>
                  <dd class="tabular">₱85,000 · ₱2,361/mo for 36 mos (0% interest)</dd>
                </div>
                <div>
                  <dt>Next step</dt>
                  <dd>Verify batch weight capacity, 220V power supply, and floor space with a specialist.</dd>
                </div>
              </dl>
              <router-link to="/register" class="ann-btn ann-btn-brand black-card-cta">
                Create an MSME account <ion-icon :icon="arrowForwardOutline" aria-hidden="true" />
              </router-link>
            </article>

            <!-- Crisp light 4-step genuine DOST sequence -->
            <div class="process-col">
              <h2 id="process-title">How it works</h2>
              <p class="light-lead">
                From initial eligibility pre-screening to on-site TNA, RTEC scoring, and formal MOA execution.
              </p>
              <ol class="sequence-list">
                <li v-for="(step, idx) in steps" :key="step.title">
                  <span class="seq-num tabular" aria-hidden="true">{{ String(idx + 1).padStart(2, '0') }}</span>
                  <div>
                    <h3>{{ step.title }}</h3>
                    <p>{{ step.text }}</p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </section>

        <!-- 5. Dark Split FAQ Accordion -->
        <section id="faq" class="faq-section" aria-labelledby="faq-title" tabindex="-1">
          <div class="frame faq-grid">
            <div class="faq-lead">
              <h2 id="faq-title">Questions before you apply.</h2>
              <p>
                Built around official DOST-MIMAROPA PSTO guidelines, SETUP 4.0 refund rules, and human-in-the-loop review.
              </p>
              <router-link to="/login" class="ann-btn ann-btn-brand">
                Open workspace
              </router-link>
            </div>

            <div class="faq-list">
              <div v-for="(item, idx) in faqs" :key="item.q" class="faq-item" :class="{ open: openFaq === idx }">
                <button
                  type="button"
                  class="faq-trigger"
                  :aria-expanded="openFaq === idx"
                  @click="openFaq = openFaq === idx ? -1 : idx"
                >
                  <span>{{ item.q }}</span>
                  <span class="faq-plus" aria-hidden="true">{{ openFaq === idx ? '−' : '+' }}</span>
                </button>
                <div v-if="openFaq === idx" class="faq-answer">
                  <p>{{ item.a }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 6. Crisp Light Architectural Footer -->
        <footer class="ann-footer">
          <svg class="footer-watermark" viewBox="0 0 360 180" fill="none" aria-hidden="true">
            <path d="M20 180A160 160 0 0 1 340 180" stroke="#0b2559" stroke-opacity="0.06" stroke-width="22" />
            <path d="M72 180A108 108 0 0 1 288 180" stroke="#0b2559" stroke-opacity="0.05" stroke-width="18" />
            <path d="M124 180A56 56 0 0 1 236 180" stroke="#1357c6" stroke-opacity="0.14" stroke-width="14" />
          </svg>
          <div class="frame foot-grid">
            <div class="foot-brand">
              <brand-lockup />
              <p>Team Mix N’ Match · Mindoro State University · DOST-MIMAROPA PSTO-Romblon pilot.</p>
            </div>
            <div class="foot-links">
              <div>
                <strong>Platform</strong>
                <a href="#sandbox" @click.prevent="goToSection('sandbox')">iFund Sandbox</a>
                <a href="#capabilities" @click.prevent="goToSection('capabilities')">Capabilities</a>
                <a href="#how-it-works" @click.prevent="goToSection('how-it-works')">DOST Process</a>
              </div>
              <div>
                <strong>Access</strong>
                <router-link to="/login">Workspace portal</router-link>
                <router-link to="/register">Create an MSME account</router-link>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonHeader, IonIcon, IonPage, IonToolbar } from '@ionic/vue';
import { arrowForwardOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';

import BrandLockup from '@/components/BrandLockup.vue';

const wallTiles = [
  { src: '/hero-workshop.jpg' },
  { src: '/wall/wall-1.jpg' },
  { kicker: 'SETUP 4.0 iFund', metric: '0% interest', sub: '12-month grace · 36-month refund' },
  { src: '/wall/wall-2.jpg' },
  { src: '/wall/wall-3.jpg' },
  { src: '/wall/wall-4.jpg' },
  { src: '/wall/wall-5.jpg' },
  { kicker: 'RTEC 3-Pillar Score', metric: '84 / 100', sub: 'Technical · Financial · Market' },
  { src: '/wall/wall-6.jpg' },
  { src: '/wall/wall-7.jpg' },
  { src: '/wall/wall-8.jpg' },
  { kicker: 'Human-in-the-loop', metric: 'DOST Review', sub: 'AI pre-screens · Officers approve' }
];

const scenarios = [
  {
    id: 'dryer',
    shortTitle: 'Fruit drying',
    title: 'Mechanical Cabinet Dryer',
    summary: 'Enclosed heated-air cabinet dryer for uniform batch moisture independent of rain or coastal humidity.',
    image: '/hero-workshop.jpg',
    imageAlt: 'Stainless-steel mechanical cabinet dryer inside a sunlit Philippine food workshop',
    defaultCost: 85000,
    program: 'SETUP 4.0 iFund',
    utility: 'Single-phase 220V + exhaust',
    prerequisite: 'Batch weight & moisture target'
  },
  {
    id: 'sealer',
    shortTitle: 'Packaging',
    title: 'Vacuum Sealer & Food-Grade Packaging',
    summary: 'Commercial vacuum or impulse sealer with moisture-barrier pouches to extend retail shelf life.',
    image: '/wall/wall-1.jpg',
    imageAlt: 'Commercial tabletop chamber vacuum sealer sealing moisture-barrier dried fruit pouches',
    defaultCost: 35000,
    program: 'SETUP 4.0 & DOST-ITDI',
    utility: 'Standard 220V + dry table',
    prerequisite: 'FDA-LTO & pouch sizing'
  },
  {
    id: 'mill',
    shortTitle: 'Milling',
    title: 'Multi-Commodity Food Pulverizer',
    summary: 'Stainless-steel mill for converting dried root crops, spices, or grains into uniform flour or powder.',
    image: '/wall/wall-2.jpg',
    imageAlt: 'Brushed stainless-steel industrial food pulverizer inside a provincial food-processing facility',
    defaultCost: 75000,
    program: 'SETUP 4.0 & MPEX',
    utility: 'Dedicated power + dust control',
    prerequisite: 'Raw moisture below 12%'
  }
];

const activeScenarioIdx = ref(0);
const requestedAmount = ref(scenarios[0].defaultCost);
const openFaq = ref(0);

const activeScenario = computed(() => scenarios[activeScenarioIdx.value]);
const safeAmount = computed(() => {
  const n = Number(requestedAmount.value);
  return Number.isFinite(n) && n > 0 ? Math.min(5_000_000, n) : 0;
});
const monthlyRefund = computed(() => Math.round(safeAmount.value / 36));
const approvalTier = computed(() => (safeAmount.value > 2_000_000 ? 'NPMO / Usec' : 'Regional Director'));

function clampRequestedAmount() {
  const n = Number(requestedAmount.value);
  if (!Number.isFinite(n) || n < 5_000) {
    requestedAmount.value = 5_000;
  } else if (n > 5_000_000) {
    requestedAmount.value = 5_000_000;
  } else {
    requestedAmount.value = Math.round(n);
  }
}

function selectScenario(idx: number) {
  activeScenarioIdx.value = idx;
  requestedAmount.value = scenarios[idx].defaultCost;
}

const features = [
  {
    icon: 'cube',
    title: 'Guided TNA intake',
    text: 'Capture product workflow, batch volume, electrical supply, workspace, and environmental constraints in minutes.'
  },
  {
    icon: 'layers',
    title: 'Site & utility checks',
    text: 'Flag power load mismatches, flood risks, and sanitation gaps before committing to equipment acquisition.'
  },
  {
    icon: 'orbit',
    title: 'DeepSeek RTEC pre-screening',
    text: 'Draft Technical, Financial, and Market scores with missing-document alerts and deterministic fallback.'
  },
  {
    icon: 'bars',
    title: 'SETUP iFund estimator',
    text: 'Preview 0% interest 36-month amortization after a 1-year grace period alongside working-capital risk checks.'
  },
  {
    icon: 'grid',
    title: '10-item document tracker',
    text: 'Track Letter of Intent, TNA Form 01/4, DTI/SEC/CDA, 3-year FS, 5-year projections, and 3 supplier quotes.'
  },
  {
    icon: 'shield',
    title: 'Human DOST approval',
    text: 'AI assists screening while PSTO officers, RTEC panelists, and Regional Directors make every final decision.'
  }
];

const steps = [
  {
    title: 'Verify eligibility & profile',
    text: 'Confirm 100% Filipino ownership, DTI/SEC/CDA registration, LGU permit, and sector alignment.'
  },
  {
    title: 'Complete guided TNA',
    text: 'Document your bottleneck, site utilities, raw-material supply, waste plan, and working-capital readiness.'
  },
  {
    title: 'AI & RTEC screening',
    text: 'DOST staff run DeepSeek pre-screening, verify the 10-item checklist, and score Technical, Financial, and Market pillars.'
  },
  {
    title: 'Approval, MOA & monitoring',
    text: 'Advance through Regional Director or NPMO clearance, lodge Post-Dated Checks, and track deployment.'
  }
];

const faqs = [
  {
    q: 'Who qualifies for DOST SETUP 4.0 equipment assistance?',
    a: 'Enterprises based in the Philippines that are 100% Filipino-owned, registered with DTI, SEC, or CDA, holding a valid LGU permit, operating in a DOST priority sector, and commercially operating for at least 3 years.'
  },
  {
    q: 'What if my business has operated for less than 3 years?',
    a: 'MatchPath AI flags conditional SETUP verification and automatically routes you to complementary DOST programs such as MPEX, CAPE, RSTL/OneLab testing, Packaging & Labeling, iFWD PH, or CEST.'
  },
  {
    q: 'Does DeepSeek AI automatically approve or reject my application?',
    a: 'No. DeepSeek acts strictly as a pre-screening co-pilot that checks missing documents, utility risks, and draft RTEC scores. Authorized DOST officers and RTEC panelists always review, edit, and issue final approvals.'
  },
  {
    q: 'Is DOST SETUP iFund a grant or a refundable fund?',
    a: 'Equipment funding under SETUP iFund (up to ₱5,000,000) is a 0% interest refundable technology transfer fund with a typical 12-month grace period and 36-month repayment schedule via Post-Dated Checks, while TNA and technical consultancy are provided free.'
  }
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
  --ann-dark: #071630;
  --ann-dark-muted: #0d234a;
  --ann-surface: #143266;
  --ann-border-dark: rgba(147, 197, 253, 0.16);
  --ann-ink-dark: #f0f6ff;
  --ann-reading-dark: #c7dcfa;
  --ann-muted-dark: #88a8d8;

  --ann-light: #eef5ff;
  --ann-light-card: #ffffff;
  --ann-border-light: rgba(11, 37, 89, 0.14);
  --ann-ink-light: #071936;
  --ann-reading-light: #243e6b;
  --ann-muted-light: #4e6996;

  --ann-brand: #389bff;
  --ann-brand-light: #1357c6;
  --ann-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --page-gutter: clamp(16px, 4vw, 56px);

  background: var(--ann-dark);
}

.landing-header ion-toolbar {
  --background: rgba(7, 22, 48, 0.88);
  --color: var(--ann-ink-dark);
  --padding-start: var(--ion-safe-area-left, 0);
  --padding-end: var(--ion-safe-area-right, 0);
  border-bottom: 1px solid var(--ann-border-dark);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.landing ion-content {
  --background: var(--ann-dark);
}

.landing-body {
  background: var(--ann-dark);
  color: var(--ann-ink-dark);
  overflow-x: clip;
}

.frame {
  width: min(1280px, calc(100% - 2 * var(--page-gutter)));
  margin-inline: auto;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

/* Header */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 70px;
}

.brand-home {
  color: var(--ann-ink-dark);
  text-decoration: none;
  flex-shrink: 0;
}

.brand-home :deep(.brand-ai) {
  color: var(--ann-brand);
}

.nav-center {
  display: flex;
  align-items: center;
  gap: clamp(16px, 2.6vw, 32px);
}

.nav-center a,
.nav-login {
  color: var(--ann-reading-dark);
  text-decoration: none;
  font-size: var(--mp-text-sm);
  font-weight: 500;
  padding-block: 10px;
  transition: color 180ms var(--ann-ease);
}

.nav-center a:hover,
.nav-login:hover {
  color: #ffffff;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

/* Architectural Annnimate buttons (sharp 2px radius) */
.ann-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 20px;
  border-radius: 2px;
  border: 1px solid transparent;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 180ms var(--ann-ease), color 180ms var(--ann-ease), transform 180ms var(--ann-ease);
}

.ann-btn-brand {
  background: var(--ann-brand);
  color: #041229;
}

.ann-btn-brand:hover {
  background: #63b3ff;
}

.ann-btn-surface {
  background: var(--ann-surface);
  color: var(--ann-ink-dark);
  border-color: var(--ann-border-dark);
}

.ann-btn-surface:hover {
  background: #1d4485;
}

.nav-cta {
  min-height: 38px;
  padding: 0 16px;
}

/* 1. Hero with curved 3D perspective card wall */
.hero {
  position: relative;
  min-height: clamp(560px, 84svh, 760px);
  display: grid;
  align-items: center;
  padding-block: clamp(48px, 8vw, 96px);
  background: var(--ann-dark);
  overflow: hidden;
  border-bottom: 1px solid var(--ann-border-dark);
}

.hero-backdrop {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.curved-wall {
  position: absolute;
  inset: -8% -8%;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  transform: perspective(1050px) rotateX(20deg) scale(1.08);
  transform-origin: center 40%;
  opacity: 0.44;
}

.wall-card {
  border-radius: 4px;
  border: 1px solid rgba(147, 197, 253, 0.2);
  background: #0d234a;
  overflow: hidden;
  aspect-ratio: 16 / 10;
}

.wall-card-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.85) contrast(1.06);
}

.wall-card-spec {
  padding: 20px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 6px;
  background: linear-gradient(160deg, #102a59 0%, #081836 100%);
}

.wall-card-spec span {
  font-size: var(--mp-text-sm);
  color: var(--ann-brand);
  font-weight: 600;
}

.wall-card-spec strong {
  font-family: var(--mp-heading);
  font-size: 1.75rem;
  color: #ffffff;
  letter-spacing: -0.03em;
}

.wall-card-spec small {
  color: var(--ann-muted-dark);
  font-size: var(--mp-text-sm);
}

.hero-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 68% 68% at 50% 48%, rgba(7, 22, 48, 0.86) 28%, rgba(7, 22, 48, 0.96) 100%);
}

.hero-stack {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 20px;
}

.hero h1 {
  margin: 0;
  max-width: 16ch;
  font-family: var(--mp-heading);
  font-size: clamp(2.5rem, 6.2vw, 5.25rem);
  font-weight: 500;
  letter-spacing: -0.04em;
  line-height: 0.98;
  color: #ffffff;
}

.hero-lead {
  margin: 0;
  max-width: 48ch;
  font-size: var(--mp-text-body);
  line-height: 1.55;
  color: var(--ann-reading-dark);
}

.hero-cta {
  min-height: 48px;
  padding-inline: 24px;
  font-size: var(--mp-text-body);
}

/* 2. Interactive Sandbox */
.sandbox-section {
  padding-block: clamp(56px, 7vw, 104px);
  background: var(--ann-dark);
  border-bottom: 1px solid var(--ann-border-dark);
  scroll-margin-top: 72px;
}

.sandbox-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.9fr);
  gap: clamp(24px, 4vw, 48px);
  align-items: stretch;
}

.sandbox-stage {
  background: var(--ann-light);
  color: var(--ann-ink-light);
  border-radius: 4px;
  padding: clamp(18px, 2.6vw, 28px);
  display: grid;
  gap: 20px;
  align-content: start;
}

.segmented {
  display: inline-grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  background: #d6e6ff;
  padding: 3px;
  border-radius: 2px;
  gap: 2px;
  width: min(100%, 420px);
}

.segmented button {
  border: 0;
  background: transparent;
  color: var(--ann-reading-light);
  font: inherit;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  min-height: 38px;
  padding: 0 12px;
  border-radius: 2px;
  cursor: pointer;
  transition: background-color 160ms var(--ann-ease), color 160ms var(--ann-ease);
}

.segmented button.active {
  background: #071630;
  color: #ffffff;
}

.stage-preview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
  align-items: center;
}

.stage-visual {
  aspect-ratio: 4 / 3;
  border-radius: 4px;
  overflow: hidden;
  background: #071630;
}

.stage-visual img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.stage-readout h3 {
  margin: 0 0 8px;
  font-family: var(--mp-heading);
  font-size: var(--mp-text-heading);
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--ann-ink-light);
}

.stage-readout p {
  margin: 0 0 16px;
  font-size: var(--mp-text-body);
  line-height: 1.5;
  color: var(--ann-reading-light);
}

.stage-metrics {
  margin: 0;
  border-top: 1px solid var(--ann-border-light);
  display: grid;
}

.stage-metrics > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid var(--ann-border-light);
}

.stage-metrics dt {
  font-size: var(--mp-text-sm);
  color: var(--ann-muted-light);
}

.stage-metrics dd {
  margin: 0;
  font-size: var(--mp-text-body);
  font-weight: 700;
  color: var(--ann-ink-light);
}

.sandbox-rail {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
}

.sandbox-rail h2,
.section-heading,
.process-col h2,
.faq-lead h2 {
  margin: 0;
  font-family: var(--mp-heading);
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 500;
  letter-spacing: -0.035em;
  line-height: 1.05;
}

.sandbox-rail h2 {
  color: #ffffff;
}

.rail-copy {
  margin: 0;
  color: var(--ann-reading-dark);
  font-size: var(--mp-text-body);
  line-height: 1.55;
}

.param-table {
  border-top: 1px solid var(--ann-border-dark);
}

.param-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--ann-border-dark);
  font-size: var(--mp-text-sm);
}

.param-row label,
.param-row > span:first-child {
  color: var(--ann-muted-dark);
}

.param-value {
  color: #ffffff;
  font-weight: 600;
  text-align: right;
}

.param-input-row {
  flex-wrap: wrap;
}

.amount-input-box {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 4px;
  border: 1px solid rgba(126, 200, 255, 0.34);
  background: rgba(14, 33, 72, 0.72);
  transition: border-color 180ms var(--ann-ease), background-color 180ms var(--ann-ease);
}

.amount-input-box:focus-within {
  border-color: var(--ann-brand);
  background: rgba(14, 33, 72, 0.96);
}

.currency-prefix {
  color: var(--ann-brand);
  font-weight: 700;
  font-size: var(--mp-text-body);
}

.amount-input-box input {
  width: 128px;
  border: 0;
  background: transparent;
  color: #ffffff;
  color-scheme: dark;
  font: inherit;
  font-size: var(--mp-text-body);
  font-weight: 700;
  text-align: right;
  outline: none;
  appearance: textfield;
  -moz-appearance: textfield;
}

.amount-input-box input::-webkit-outer-spin-button,
.amount-input-box input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.amount-input-box input::placeholder {
  color: var(--ann-muted-dark);
}

.rail-cta {
  width: 100%;
}

/* 3. Dark 3x2 Isometric Wireframe Grid */
.features-section {
  padding-block: clamp(56px, 7vw, 104px);
  background: var(--ann-dark);
  scroll-margin-top: 72px;
}

.section-heading {
  color: #ffffff;
  margin-bottom: clamp(28px, 4vw, 44px);
  max-width: 18ch;
}

.wireframe-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--ann-border-dark);
  border-left: 1px solid var(--ann-border-dark);
}

.wireframe-cell {
  padding: clamp(22px, 3vw, 34px);
  border-right: 1px solid var(--ann-border-dark);
  border-bottom: 1px solid var(--ann-border-dark);
  display: grid;
  gap: 14px;
  align-content: start;
  background: var(--ann-dark);
  transition: background-color 180ms var(--ann-ease);
}

.wireframe-cell:hover {
  background: var(--ann-dark-muted);
}

.wireframe-art {
  width: 96px;
  height: 76px;
  margin-bottom: 6px;
}

.wireframe-art svg {
  width: 100%;
  height: 100%;
  display: block;
}

.wireframe-cell h3 {
  margin: 0;
  font-family: var(--mp-heading);
  font-size: var(--mp-text-heading);
  font-weight: 500;
  letter-spacing: -0.02em;
  color: #ffffff;
}

.wireframe-cell p {
  margin: 0;
  font-size: var(--mp-text-body);
  line-height: 1.55;
  color: var(--ann-muted-dark);
}

/* 4. Light Polarity Flip Band */
.light-band {
  background: var(--ann-light);
  color: var(--ann-ink-light);
  padding-block: clamp(60px, 8vw, 112px);
  scroll-margin-top: 72px;
}

.light-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: clamp(28px, 5vw, 64px);
  align-items: start;
}

.black-showcase-card {
  background: #06132b;
  color: #f0f6ff;
  border: 1px solid rgba(147, 197, 253, 0.16);
  border-radius: 4px;
  padding: clamp(24px, 3.4vw, 40px);
  display: grid;
  gap: 18px;
}

.black-showcase-card h2 {
  margin: 0;
  font-family: var(--mp-heading);
  font-size: clamp(1.85rem, 3.4vw, 2.5rem);
  font-weight: 500;
  letter-spacing: -0.03em;
  color: #ffffff;
}

.black-card-sub {
  margin: 0;
  color: var(--ann-muted-dark);
  font-size: var(--mp-text-body);
  line-height: 1.55;
}

.black-dl {
  margin: 0;
  border-top: 1px solid var(--ann-border-dark);
}

.black-dl > div {
  padding: 14px 0;
  border-bottom: 1px solid var(--ann-border-dark);
  display: grid;
  gap: 4px;
}

.black-dl dt {
  font-size: var(--mp-text-sm);
  color: var(--ann-brand);
  font-weight: 600;
}

.black-dl dd {
  margin: 0;
  font-size: var(--mp-text-body);
  line-height: 1.5;
  color: #eeeeee;
}

.black-card-cta {
  width: 100%;
  margin-top: 4px;
}

.process-col h2 {
  color: var(--ann-ink-light);
}

.light-lead {
  margin: 12px 0 28px;
  color: var(--ann-reading-light);
  font-size: var(--mp-text-body);
  line-height: 1.55;
  max-width: 48ch;
}

.sequence-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--ann-border-light);
}

.sequence-list li {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 14px;
  padding: 20px 0;
  border-bottom: 1px solid var(--ann-border-light);
}

.seq-num {
  font-family: var(--mp-heading);
  font-size: var(--mp-text-body);
  font-weight: 600;
  color: var(--ann-brand-light);
  padding-top: 2px;
}

.sequence-list h3 {
  margin: 0 0 6px;
  font-family: var(--mp-heading);
  font-size: var(--mp-text-heading);
  font-weight: 600;
  color: var(--ann-ink-light);
}

.sequence-list p {
  margin: 0;
  font-size: var(--mp-text-body);
  line-height: 1.55;
  color: var(--ann-reading-light);
}

/* 5. Dark Split FAQ */
.faq-section {
  background: var(--ann-dark);
  color: var(--ann-ink-dark);
  padding-block: clamp(60px, 8vw, 108px);
  scroll-margin-top: 72px;
}

.faq-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.22fr);
  gap: clamp(28px, 5vw, 60px);
  align-items: start;
}

.faq-lead {
  display: grid;
  gap: 16px;
  justify-items: start;
}

.faq-lead h2 {
  color: #ffffff;
}

.faq-lead p {
  margin: 0;
  color: var(--ann-muted-dark);
  font-size: var(--mp-text-body);
  line-height: 1.55;
  max-width: 36ch;
}

.faq-list {
  display: grid;
  gap: 10px;
}

.faq-item {
  background: var(--ann-dark-muted);
  border: 1px solid var(--ann-border-dark);
  border-radius: 2px;
  transition: border-color 180ms var(--ann-ease);
}

.faq-item.open {
  border-color: rgba(56, 155, 255, 0.52);
}

.faq-trigger {
  width: 100%;
  border: 0;
  background: transparent;
  color: #eeeeee;
  font: inherit;
  font-size: var(--mp-text-body);
  font-weight: 500;
  text-align: left;
  padding: 18px 20px;
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  cursor: pointer;
}

.faq-plus {
  font-size: 1.35rem;
  line-height: 1;
  color: var(--ann-brand);
  flex-shrink: 0;
}

.faq-answer {
  padding: 0 20px 18px;
}

.faq-answer p {
  margin: 0;
  color: var(--ann-reading-dark);
  font-size: var(--mp-text-body);
  line-height: 1.6;
}

/* 6. Crisp Light Architectural Footer */
.ann-footer {
  position: relative;
  overflow: hidden;
  background: var(--ann-light);
  color: var(--ann-ink-light);
  border-top: 1px solid var(--ann-border-light);
  padding-block: clamp(40px, 6vw, 72px);
}

.footer-watermark {
  position: absolute;
  left: -24px;
  bottom: -12px;
  width: min(380px, 65vw);
  height: auto;
  pointer-events: none;
}

.foot-grid {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 32px;
}

.foot-brand {
  display: grid;
  gap: 10px;
  max-width: 36ch;
}

.foot-brand :deep(.brand-ai) {
  color: var(--ann-brand-light);
}

.foot-brand p {
  margin: 0;
  color: var(--ann-muted-light);
  font-size: var(--mp-text-sm);
  line-height: 1.5;
}

.foot-links {
  display: flex;
  flex-wrap: wrap;
  gap: 44px;
}

.foot-links > div {
  display: grid;
  gap: 8px;
  align-content: start;
}

.foot-links strong {
  font-size: var(--mp-text-sm);
  color: var(--ann-ink-light);
  margin-bottom: 4px;
}

.foot-links a {
  color: var(--ann-reading-light);
  text-decoration: none;
  font-size: var(--mp-text-sm);
  transition: color 160ms var(--ann-ease);
}

.foot-links a:hover {
  color: var(--ann-brand-light);
}

/* Responsive */
@media (max-width: 960px) {
  .nav-center {
    display: none;
  }
  .sandbox-grid,
  .light-grid,
  .faq-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .wireframe-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .nav {
    min-height: 60px;
  }
  .nav-cta {
    display: none;
  }
  .curved-wall {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stage-preview {
    grid-template-columns: minmax(0, 1fr);
  }
  .wireframe-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .segmented {
    width: 100%;
  }
  .segmented button {
    padding: 0 6px;
    font-size: 0.8125rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ann-btn,
  .nav-center a,
  .nav-login,
  .segmented button,
  .wireframe-cell,
  .faq-item,
  .foot-links a {
    transition: none;
  }
}
</style>
