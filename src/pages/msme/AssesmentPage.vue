<template>
  <ion-page>
    <workspace-header title="Business assessment" back-href="/msme/dashboard" :show-msme-nav="true" />
    <ion-content class="ion-padding">
      <div class="assessment">
        <header class="mp-intro">
          <h1>Business technology assessment</h1>
          <p>Tell us what you make or offer, how you work, and what you want to improve.</p>
        </header>

        <workspace-skeleton v-if="loadingProfile" label="Loading business profile" :cards="1" layout="stack" />
        <section v-else-if="!profile" class="mp-detail">
          <h2>{{ profileError ? 'Business profile unavailable' : 'Set up your business profile' }}</h2>
          <p v-if="profileError" role="alert">{{ profileError }}</p>
          <p v-else>Save your basic business information before starting the assessment.</p>
          <ion-button v-if="profileError" @click="loadProfile">Try again</ion-button>
          <ion-button v-else router-link="/msme/business-profile">Set up business profile</ion-button>
        </section>

        <template v-else>
          <div v-if="draftRestored" role="status" class="draft-banner">
            <span>Saved draft restored.</span>
            <button type="button" class="draft-reset" @click="clearDraft">Start over</button>
          </div>

          <ol class="steps" aria-label="Assessment progress">
            <li v-for="(label, index) in stepTitles" :key="label" :aria-current="stage === index ? 'step' : undefined">
              <button
                v-if="index < maxVisitedStage && index !== stage"
                type="button"
                class="step-jump"
                @click="moveTo(index)"
              >
                <span aria-hidden="true">{{ index + 1 }}</span> {{ label }}
              </button>
              <template v-else>
                <span aria-hidden="true">{{ index + 1 }}</span> {{ label }}
              </template>
            </li>
          </ol>

          <form class="assessment-form" novalidate @submit.prevent="advance">
            <section v-if="stage === 0" class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">Business and goals</h2>
              <p class="context">{{ profile.businessName }} · {{ industry }}</p>
              <div class="fields">
                <label>What is your main product or service?
                  <input
                    v-model.trim="base.product"
                    required
                    maxlength="120"
                    placeholder="e.g. Dried mango packs"
                    :aria-invalid="triedStage0 && !base.product ? 'true' : undefined"
                  >
                </label>
                <label>How do you make or deliver it today?
                  <textarea
                    v-model.trim="base.process"
                    required
                    maxlength="240"
                    rows="3"
                    placeholder="e.g. We slice, dry and pack the fruit in small batches."
                    :aria-invalid="triedStage0 && !base.process ? 'true' : undefined"
                  />
                </label>
                <label>What is the biggest problem you want to solve?
                  <textarea
                    v-model.trim="base.bottleneck"
                    required
                    maxlength="220"
                    rows="3"
                    placeholder="e.g. Drying times vary when the weather changes."
                    :aria-invalid="triedStage0 && !base.bottleneck ? 'true' : undefined"
                  />
                </label>
                <fieldset class="checks">
                  <legend>Which areas are affected?</legend>
                  <label v-for="item in challenges" :key="item.value">
                    <input v-model="readiness.productionChallenges" type="checkbox" :value="item.value"> {{ item.label }}
                  </label>
                </fieldset>
                <fieldset class="checks">
                  <legend>What results would you like to see?</legend>
                  <label v-for="item in goals" :key="item.value">
                    <input v-model="readiness.goals" type="checkbox" :value="item.value"> {{ item.label }}
                  </label>
                </fieldset>
              </div>
            </section>

            <section v-else-if="stage === 1" class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">Operations and resources</h2>
              <p class="context">Use estimates where helpful. Optional details can be left blank.</p>
              <div class="fields">
                <label>What equipment or tools do you use now?
                  <input v-model.trim="base.equipment" maxlength="160" placeholder="e.g. Sun-drying racks and a manual sealer">
                </label>
                <fieldset class="capacity">
                  <legend>How much can you produce or serve today?</legend>
                  <div>
                    <label>Amount<input v-model.number="base.capacityAmount" type="number" min="0" step="any" placeholder="e.g. 12"></label>
                    <label>Unit<input v-model.trim="base.capacityUnit" maxlength="24" placeholder="e.g. kilograms"></label>
                    <label>Time period
                      <select v-model="base.capacityPeriod"><option value="">Select a period</option><option v-for="period in periods" :key="period">{{ period }}</option></select>
                    </label>
                  </div>
                </fieldset>
                <div class="field-grid">
                  <label>Power available at the site
                    <select v-model="base.availablePower"><option v-for="option in powerOptions" :key="option">{{ option }}</option></select>
                  </label>
                  <label>Space available for a new setup
                    <select v-model="base.workspace"><option v-for="option in spaceOptions" :key="option">{{ option }}</option></select>
                  </label>
                </div>
                <label v-if="!climateRelevant" class="condition-toggle">
                  <input v-model="showSiteConditions" type="checkbox"> Site or weather conditions affect my operations
                </label>
                <fieldset v-if="climateRelevant || showSiteConditions" class="checks">
                  <legend>Which site or seasonal conditions affect operations?</legend>
                  <label v-for="item in siteConditions" :key="item">
                    <input v-model="base.environmentalConditions" type="checkbox" :value="item"> {{ item }}
                  </label>
                </fieldset>
                <div class="field-grid">
                  <label>Estimated budget in pesos
                    <input v-model.number="base.budgetPhp" type="number" min="0" step="1" placeholder="Leave blank if undecided">
                  </label>
                  <label v-if="base.budgetPhp === ''">Budget range, if known
                    <select v-model="readiness.budgetRange"><option v-for="option in budgetOptions" :key="option.value" :value="option.value">{{ option.label }}</option></select>
                  </label>
                </div>
                <fieldset class="readiness">
                  <legend>Current digital practices</legend>
                  <div class="field-grid">
                    <label>Digital readiness
                      <select
                        v-model.number="readiness.digitalMaturity"
                        required
                        :aria-invalid="triedStage1 && !readiness.digitalMaturity ? 'true' : undefined"
                      >
                        <option :value="0">Select a level</option>
                        <option v-for="(label, index) in maturityLevels" :key="label" :value="index + 1">{{ label }}</option>
                      </select>
                    </label>
                    <label v-for="field in digitalFields" :key="field.key">{{ field.label }}
                      <select
                        v-model="readiness[field.key]"
                        required
                        :aria-invalid="triedStage1 && !readiness[field.key] ? 'true' : undefined"
                      >
                        <option value="">Select an option</option>
                        <option v-for="option in field.options" :key="option.value" :value="option.value">{{ option.label }}</option>
                      </select>
                    </label>
                  </div>
                </fieldset>
                <div>
                  <label class="condition-toggle"><input v-model="useDeepSeek" type="checkbox" aria-describedby="ai-question-note"> Use AI for tailored follow-up questions</label>
                  <p id="ai-question-note" class="context">The AI helper uses only your product, process, problem, and site conditions to suggest questions. Leave confidential details out of those fields.</p>
                </div>
              </div>
            </section>

            <section v-else-if="stage === 2" class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">Follow-up questions</h2>
              <p class="context">These optional questions help DOST understand your needs. Leave out personal details, passwords, and confidential information.</p>
              <div v-if="guidedQuestions.length" class="follow-up-section">
                <h3>{{ industry }} questions</h3>
                <label v-for="item in guidedQuestions" :key="item.id">
                  {{ item.question }}
                  <small :id="'reason-' + item.id">{{ item.reason }}</small>
                  <textarea v-model.trim="followUpAnswers[item.id]" :aria-describedby="'reason-' + item.id" maxlength="300" rows="2" />
                </label>
              </div>
              <div v-if="useDeepSeek" class="follow-up-section">
                <h3>Tailored AI follow-up questions</h3>
                <p v-if="aiStatus === 'loading'" role="status">Looking for useful follow-up questions…</p>
                <p v-else-if="!aiQuestions.length" role="status">You can continue with the questions above.</p>
                <label v-for="item in aiQuestions" :key="item.id">
                  {{ item.question }}
                  <small :id="'reason-' + item.id">{{ item.reason }}</small>
                  <textarea v-model.trim="followUpAnswers[item.id]" :aria-describedby="'reason-' + item.id" maxlength="300" rows="2" />
                </label>
              </div>
            </section>

            <section v-else class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">Review and submit</h2>
              <p class="context">Review the information that will be included in your assessment.</p>
              <assessment-facts :assessment="draftGuided" :budget-label="budgetLabel" />
            </section>

            <p v-if="error" class="mp-feedback" role="alert">{{ error }}</p>
            <footer class="actions">
              <ion-button v-if="stage > 0" type="button" fill="outline" :disabled="saving" @click="moveTo(stage - 1)">Back</ion-button>
              <ion-button type="submit" :disabled="saving">{{ stage < 3 ? 'Continue' : saving ? 'Submitting…' : 'Submit assessment' }}</ion-button>
            </footer>
          </form>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, onIonViewWillEnter, onIonViewWillLeave } from '@ionic/vue';
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import AssessmentFacts from '@/components/AssessmentFacts.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { auth } from '@/services/apiClient';
import { suggestAssessmentFollowUps } from '@/services/assessmentFollowUps';
import { getAssessmentQuestions, type AssessmentFollowUp } from '@/services/assessmentQuestionBank';
import { asError, getBusinessProfile, submitAssessment } from '@/services/workspaceService';
import type { AssessmentAnswers, BusinessProfile, GuidedAssessment } from '@/types/workspace';

const stepTitles = ['Business', 'Operations', 'Follow-ups', 'Review'];
const maturityLevels = ['Beginner', 'Basic', 'Developing', 'Advanced', 'Highly digital'];
const periods = ['Batch', 'Day', 'Week', 'Month', 'Season'];
const powerOptions = ['Power supply not verified', 'Standard outlet available', 'Dedicated supply available', 'Power supply is unreliable', 'No mains power', 'Power is not relevant'];
const spaceOptions = ['Space not yet confirmed', 'Dedicated space available', 'Shared workspace', 'Limited space', 'No physical setup needed'];
const siteConditions = ['High humidity', 'Extreme heat', 'Heavy rain or flooding', 'Seasonal supply or demand', 'Limited water supply'];
const options = (items: [string, string][]) => items.map(([value, label]) => ({ value, label }));
const challenges = options([
  ['inventory', 'Inventory tracking'], ['quality', 'Quality or consistency'], ['slow', 'Slow or repetitive work'],
  ['marketing', 'Finding customers'], ['records', 'Managing records'], ['other', 'Another area']
]);
const goals = options([
  ['productivity', 'Improve productivity'], ['sales', 'Increase sales'], ['quality', 'Improve quality'],
  ['data', 'Improve business records'], ['online', 'Expand online']
]);
const budgetOptions = options([
  ['unknown', 'Not yet determined'], ['low', 'Below ₱10,000'], ['medium', '₱10,000–₱50,000'], ['high', 'Above ₱50,000']
]);
const digitalFields: { key: 'inventoryManagement' | 'accountingMethod' | 'onlinePresence' | 'connectivity'; label: string; options: ReturnType<typeof options> }[] = [
  { key: 'inventoryManagement', label: 'Inventory tracking', options: options([['manual', 'Paper or manual'], ['spreadsheet', 'Spreadsheet'], ['software', 'Dedicated software'], ['na', 'Not applicable']]) },
  { key: 'accountingMethod', label: 'Financial records', options: options([['manual', 'Paper or manual'], ['spreadsheet', 'Spreadsheet'], ['software', 'Accounting software']]) },
  { key: 'onlinePresence', label: 'Online presence', options: options([['none', 'None'], ['social', 'Social media'], ['website', 'Website'], ['ecommerce', 'E-commerce store']]) },
  { key: 'connectivity', label: 'Internet connectivity', options: options([['limited', 'Limited or unreliable'], ['reliable', 'Reliable'], ['none', 'No connection']]) }
];

const router = useRouter();
const profile = ref<BusinessProfile | null>(null);
const profileError = ref('');
const loadingProfile = ref(true);
const saving = ref(false);
const error = ref('');
const stage = ref(0);
const maxVisitedStage = ref(0);
const triedStage0 = ref(false);
const triedStage1 = ref(false);
const draftRestored = ref(false);
const stageHeading = ref<HTMLHeadingElement | null>(null);
const showSiteConditions = ref(false);
const useDeepSeek = ref(true);
const base = reactive({
  product: '', process: '', bottleneck: '', equipment: '',
  capacityAmount: '' as number | '', capacityUnit: '', capacityPeriod: '',
  availablePower: powerOptions[0], workspace: spaceOptions[0],
  environmentalConditions: [] as string[], budgetPhp: '' as number | ''
});
const readiness = reactive<AssessmentAnswers>({
  digitalMaturity: 0, inventoryManagement: '', accountingMethod: '', onlinePresence: '',
  productionChallenges: [], connectivity: '', budgetRange: 'unknown', goals: []
});
const followUpAnswers = reactive<Record<string, string>>({});
const aiQuestions = ref<AssessmentFollowUp[]>([]);
const aiStatus = ref<'idle' | 'loading' | 'ready'>('idle');
let request: AbortController | undefined;
let lastContext = '';
let submitted = false;

const industry = computed(() => profile.value?.industry?.trim() || 'Other');
const climateRelevant = computed(() => /agriculture|food processing|manufacturing|tourism/i.test(industry.value));
const environment = computed(() => climateRelevant.value || showSiteConditions.value ? base.environmentalConditions : []);
const guidedQuestions = computed(() => getAssessmentQuestions(industry.value, readiness.productionChallenges));
const capacity = computed<GuidedAssessment['capacity']>(() =>
  typeof base.capacityAmount === 'number' && base.capacityUnit && base.capacityPeriod
    ? { amount: base.capacityAmount, unit: base.capacityUnit, period: base.capacityPeriod }
    : null
);
const budgetRange = computed(() => typeof base.budgetPhp !== 'number' ? readiness.budgetRange :
  base.budgetPhp < 10_000 ? 'low' : base.budgetPhp <= 50_000 ? 'medium' : 'high'
);
const budgetLabel = computed(() => budgetOptions.find((option) => option.value === readiness.budgetRange)?.label);
const answeredFollowUps = computed<GuidedAssessment['followUps']>(() =>
  [
    ...guidedQuestions.value.map((item) => ({ ...item, origin: 'question-bank' as const })),
    ...aiQuestions.value.map((item) => ({ ...item, origin: 'deepseek' as const }))
  ].filter((item) => followUpAnswers[item.id]?.trim()).map(({ id, question, origin }) =>
    ({ id, question, origin, answer: followUpAnswers[id].trim() })
  )
);
const draftGuided = computed<GuidedAssessment>(() => ({
  version: 1,
  product: base.product,
  process: base.process,
  bottleneck: base.bottleneck,
  equipment: base.equipment,
  capacity: capacity.value,
  availablePower: base.availablePower,
  workspace: base.workspace,
  environmentalConditions: [...environment.value],
  budgetPhp: typeof base.budgetPhp === 'number' ? base.budgetPhp : null,
  followUps: answeredFollowUps.value
}));

async function loadProfile() {
  loadingProfile.value = true;
  profileError.value = '';
  try {
    profile.value = await getBusinessProfile();
  } catch (e) {
    profile.value = null;
    profileError.value = asError(e);
  } finally {
    loadingProfile.value = false;
  }
}

function draftKey(): string | null {
  const uid = auth.currentUser?.uid;
  return uid ? `matchpath-assessment-draft:${uid}` : null;
}

function saveDraft(): void {
  const key = draftKey();
  if (!key || !profile.value || submitted) return;
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        stage: stage.value,
        maxVisitedStage: maxVisitedStage.value,
        showSiteConditions: showSiteConditions.value,
        useDeepSeek: useDeepSeek.value,
        base: { ...base },
        readiness: { ...readiness },
        followUpAnswers: { ...followUpAnswers }
      })
    );
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function restoreDraft(): void {
  const key = draftKey();
  if (!key) return;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const saved = JSON.parse(raw) as Record<string, any>;
    if (saved.base) Object.assign(base, saved.base);
    if (saved.readiness) Object.assign(readiness, saved.readiness);
    if (saved.followUpAnswers) Object.assign(followUpAnswers, saved.followUpAnswers);
    if (typeof saved.showSiteConditions === 'boolean') showSiteConditions.value = saved.showSiteConditions;
    if (typeof saved.useDeepSeek === 'boolean') useDeepSeek.value = saved.useDeepSeek;
    if (typeof saved.stage === 'number' && saved.stage >= 0 && saved.stage <= 3) stage.value = saved.stage;
    if (typeof saved.maxVisitedStage === 'number') maxVisitedStage.value = Math.max(stage.value, saved.maxVisitedStage);
    draftRestored.value = Boolean(base.product || base.process || base.bottleneck);
  } catch {
    // Ignore malformed draft payload.
  }
}

function resetForm() {
  stage.value = 0;
  maxVisitedStage.value = 0;
  triedStage0.value = false;
  triedStage1.value = false;
  draftRestored.value = false;
  error.value = '';
  showSiteConditions.value = false;
  useDeepSeek.value = true;
  Object.assign(base, {
    product: '', process: '', bottleneck: '', equipment: '', capacityAmount: '',
    capacityUnit: '', capacityPeriod: '', availablePower: powerOptions[0],
    workspace: spaceOptions[0], environmentalConditions: [], budgetPhp: ''
  });
  Object.assign(readiness, {
    digitalMaturity: 0, inventoryManagement: '', accountingMethod: '', onlinePresence: '',
    productionChallenges: [], connectivity: '', budgetRange: 'unknown', goals: []
  });
  Object.keys(followUpAnswers).forEach((id) => delete followUpAnswers[id]);
  aiQuestions.value = [];
  aiStatus.value = 'idle';
  lastContext = '';
}

function clearDraft(): void {
  const key = draftKey();
  if (key) {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  }
  resetForm();
}

watch(
  [stage, showSiteConditions, useDeepSeek, base, readiness, followUpAnswers],
  () => {
    saveDraft();
  },
  { deep: true }
);

onIonViewWillEnter(() => {
  if (submitted) {
    clearDraft();
    submitted = false;
  }
  void loadProfile().then(() => {
    if (profile.value && !base.product && !base.process && !base.bottleneck) restoreDraft();
    if (profile.value && stage.value === 2 && useDeepSeek.value) void loadFollowUps();
  });
});
onIonViewWillLeave(() => {
  request?.abort();
  if (aiStatus.value === 'loading') aiStatus.value = 'idle';
});

async function loadFollowUps() {
  const context = {
    industry: industry.value,
    product: base.product,
    process: base.process.slice(0, 200),
    challenge: [base.bottleneck.slice(0, 115), environment.value.slice(0, 2).join(', '), base.availablePower].filter(Boolean).join('. ').slice(0, 200),
    coveredQuestions: [
      'Main product or service', 'Current process', 'Main bottleneck', 'Current equipment',
      'Production or service volume', 'Available power', 'Space for equipment', 'Budget range',
      ...guidedQuestions.value.map((item) => item.question)
    ].map((question) => question.slice(0, 160))
  };
  const key = JSON.stringify(context);
  if (key === lastContext) return;

  request?.abort();
  const current = new AbortController();
  request = current;
  for (const item of aiQuestions.value) delete followUpAnswers[item.id];
  aiQuestions.value = [];
  aiStatus.value = 'loading';
  const suggestions = await suggestAssessmentFollowUps(context, current.signal);
  if (current.signal.aborted) return;

  const seen = new Set(guidedQuestions.value.map((item) => item.question.trim().toLowerCase()));
  aiQuestions.value = suggestions.filter((item) => {
    const label = item.question.trim().toLowerCase();
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  });
  aiStatus.value = 'ready';
  lastContext = key;
}

async function moveTo(next: number) {
  if (stage.value === 2 && aiStatus.value === 'loading') {
    request?.abort();
    aiStatus.value = 'idle';
  }
  error.value = '';
  stage.value = next;
  maxVisitedStage.value = Math.max(maxVisitedStage.value, next);
  await nextTick();
  stageHeading.value?.focus();
  if (next !== 2) return;
  if (useDeepSeek.value) {
    void loadFollowUps();
  } else {
    for (const item of aiQuestions.value) delete followUpAnswers[item.id];
    aiQuestions.value = [];
    lastContext = '';
    aiStatus.value = 'idle';
  }
}

async function advance() {
  if (saving.value || !profile.value) return;
  if (stage.value === 0) {
    triedStage0.value = true;
    if (!base.product || !base.process || !base.bottleneck || !readiness.productionChallenges.length) {
      error.value = 'Enter your product or service, current process, and main problem. Select at least one affected area.';
      return;
    }
  }
  if (stage.value === 1) {
    triedStage1.value = true;
    const anyCapacity = base.capacityAmount !== '' || base.capacityUnit || base.capacityPeriod;
    if (anyCapacity && (!capacity.value || !Number.isFinite(capacity.value.amount) || capacity.value.amount < 0)) {
      error.value = 'Enter an amount, unit, and time period for capacity, or leave all three blank.';
      return;
    }
    if (base.budgetPhp !== '' && (!Number.isInteger(base.budgetPhp) || base.budgetPhp < 0)) {
      error.value = 'Enter a whole-number budget in pesos, or leave it blank.';
      return;
    }
    if (!readiness.digitalMaturity || digitalFields.some((field) => !readiness[field.key])) {
      error.value = 'Choose an answer for each current digital practice.';
      return;
    }
  }
  if (stage.value < 3) {
    await moveTo(stage.value + 1);
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    await submitAssessment(
      { ...readiness, budgetRange: budgetRange.value, guided: draftGuided.value },
      profile.value.businessName, profile.value.industry
    );
    submitted = true;
    clearDraft();
    await router.push('/msme/technology-matching');
  } catch (e) {
    error.value = asError(e);
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.assessment { max-width: 800px; margin-inline: auto; }
.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; padding: 0; margin: 0 0 16px; list-style: none; }
.steps li { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 10px; color: var(--mp-muted); background: var(--mp-glass); border: 1px solid var(--mp-glass-border); border-radius: var(--mp-radius-md); font-size: var(--mp-text-sm); font-weight: 600; backdrop-filter: var(--mp-blur); -webkit-backdrop-filter: var(--mp-blur); }
.steps span { display: grid; place-items: center; flex: 0 0 20px; height: 20px; border-radius: var(--mp-radius-sm); background: var(--mp-surface-subtle); font-variant-numeric: tabular-nums; }
.steps li[aria-current="step"] { color: var(--mp-ink); border-color: var(--mp-accent); background: var(--mp-glass-tint); }
.steps li[aria-current="step"] span { background: var(--mp-accent); color: #ffffff; }
.assessment-form { display: grid; gap: 14px; }
h2 { margin: 0 0 6px; font-size: clamp(1.5rem, 4vw, 2rem); }
.context { color: var(--mp-muted); margin: 0 0 16px; font-size: var(--mp-text-body); line-height: 1.55; }
.fields, .follow-up-section, .readiness, .capacity { display: grid; gap: 14px; min-width: 0; }
.follow-up-section + .follow-up-section { margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--mp-border); }
.follow-up-section h3, .follow-up-section p { margin: 0; }
.follow-up-section small { color: var(--mp-muted); font-weight: 400; }
label { display: grid; gap: 6px; min-width: 0; font-size: var(--mp-text-sm); font-weight: 600; }
.draft-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; margin-bottom: 12px; border: 1px solid var(--mp-glass-border); border-radius: var(--mp-radius-md); background: var(--mp-glass-tint); backdrop-filter: var(--mp-blur); -webkit-backdrop-filter: var(--mp-blur); font-size: var(--mp-text-body); color: var(--mp-ink); }
.draft-reset { background: transparent; border: 1px solid var(--mp-accent); color: var(--mp-accent); border-radius: var(--mp-radius-md); padding: 6px 12px; min-height: 36px; font: inherit; font-size: var(--mp-text-sm); font-weight: 600; cursor: pointer; transition: background-color 160ms var(--mp-ease), color 160ms var(--mp-ease); }
.draft-reset:hover { background: var(--mp-accent); color: #ffffff; }
.step-jump { display: inline-flex; align-items: center; gap: 7px; border: 0; background: transparent; padding: 0; font: inherit; color: var(--mp-accent); cursor: pointer; text-align: left; }
input:not([type="checkbox"]), select, textarea { font: inherit; font-size: 16px; font-weight: 400; min-height: 44px; width: 100%; min-width: 0; padding: 9px 11px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface); color: var(--mp-ink); transition: border-color 160ms var(--mp-ease); }
:is(input:not([type="checkbox"]), select, textarea)[aria-invalid="true"] { border-color: var(--mp-danger-ink); background: #fff9f9; }
textarea { resize: vertical; }
.checks, .readiness, .capacity { margin: 0; padding: 14px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); }
legend { padding: 0 6px; color: var(--mp-ink); font-weight: 600; }
.checks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.checks label, .condition-toggle { display: flex; gap: 9px; align-items: center; min-height: 44px; }
.checks input, .condition-toggle input { width: 18px; height: 18px; flex: none; accent-color: var(--mp-accent); }
.field-grid, .capacity > div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.capacity > div { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
@media (max-width: 570px) {
  .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .field-grid, .capacity > div { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 420px) {
  .checks { grid-template-columns: minmax(0, 1fr); }
  .checks label { min-height: 42px; }
}
</style>
