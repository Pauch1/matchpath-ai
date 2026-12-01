<template>
  <div v-if="shouldRender" class="floating-chat-root">
    <!-- Mobile backdrop scrim when drawer is open -->
    <button
      v-if="drawerOpen"
      type="button"
      class="drawer-scrim"
      aria-label="Dismiss overlay"
      @click="close"
    />

    <!-- Floating side chat drawer -->
    <transition name="drawer-slide">
      <aside
        v-if="drawerOpen"
        class="chat-drawer"
        role="dialog"
        :aria-label="isStaff ? 'DOST Decision Chatbot' : 'MatchPath AI Chatbot'"
        @keydown.esc="close"
      >
        <header class="drawer-header">
          <div class="drawer-brand">
            <img src="/matchpath-mark.svg" alt="" width="26" height="26" />
            <div>
              <h2>{{ isStaff ? 'DOST Decision Chatbot' : 'MatchPath AI Chatbot' }}</h2>
              <p>{{ isStaff ? 'Advisory only — DOST officers decide.' : 'Grounded in approved DOST references' }}</p>
            </div>
          </div>
          <div class="drawer-actions">
            <button
              v-if="hasMessages"
              type="button"
              class="icon-btn"
              title="Clear conversation"
              aria-label="Clear conversation"
              @click="clearChat"
            >
              <ion-icon :icon="refreshOutline" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="icon-btn"
              title="Close chatbot"
              aria-label="Close chatbot"
              @click="close"
            >
              <ion-icon :icon="closeOutline" aria-hidden="true" />
            </button>
          </div>
        </header>

        <!-- STAFF (DOST / Admin) MODE -->
        <template v-if="isStaff">
          <div class="staff-case-bar">
            <label class="case-picker">
              <span>Active MSME case</span>
              <select v-model="selectedAppId" :disabled="staffLoading || !apps.length">
                <option v-if="!apps.length" value="">No SETUP applications available</option>
                <option v-for="app in apps" :key="app.id" :value="app.id">
                  {{ app.businessName }} · Phase {{ app.setupPhase ?? 1 }} ({{ stageLabel(app.stage) }})
                </option>
              </select>
            </label>

            <p v-if="staffError" role="alert" class="drawer-err">{{ staffError }}</p>
            <p v-if="staffNotice" role="status" class="drawer-ok">{{ staffNotice }}</p>

            <!-- Collapsible Live Readiness, Classification Override & Supplier Ratings -->
            <details v-if="activeCase && activeApp" class="staff-details">
              <summary class="readiness-summary">
                <span>Live readiness breakdown</span>
                <span class="mini-pills">
                  <span class="mini-pill" :class="dimTone(activeCase.technicalFeasibility.status)">
                    Tech {{ activeCase.technicalFeasibility.score }}%
                  </span>
                  <span class="mini-pill" :class="dimTone(activeCase.supplierCoverage.status)">
                    Suppliers {{ activeCase.supplierCoverage.score }}%
                  </span>
                  <span class="mini-pill" :class="dimTone(activeCase.documentReadiness.status)">
                    Docs {{ activeCase.documentReadiness.score }}%
                  </span>
                </span>
              </summary>

              <div class="readiness-body">
                <div class="dim-cards">
                  <div v-for="dim in dimensions" :key="dim.key" class="dim-row">
                    <div class="dim-top">
                      <strong>{{ dim.label }}</strong>
                      <span class="mini-pill" :class="dimTone(dim.data.status)">{{ dim.data.score }}%</span>
                    </div>
                    <small>{{ dim.data.summary }}</small>
                  </div>
                </div>

                <div class="class-summary">
                  <div><b>Sector:</b> {{ activeCase.classification.businessSector }}</div>
                  <div><b>Domain:</b> {{ activeCase.classification.primaryDomain }}</div>
                  <div><b>Referral:</b> {{ activeCase.classification.referralTier }} · {{ activeCase.classification.interventionType }}</div>
                  <div><b>Gap:</b> {{ activeCase.classification.observedGap }}</div>
                </div>

                <details class="nested-tool">
                  <summary>Correct classification (staff override)</summary>
                  <div class="tool-form">
                    <label>
                      Business sector
                      <select v-model="overrideDraft.businessSector">
                        <option v-for="s in BUSINESS_SECTORS" :key="s" :value="s">{{ s }}</option>
                      </select>
                    </label>
                    <label>
                      Primary technical domain
                      <select v-model="overrideDraft.primaryDomain">
                        <option v-for="d in TECHNICAL_DOMAINS" :key="d" :value="d">{{ d }}</option>
                      </select>
                    </label>
                    <label>
                      Intervention category
                      <select v-model="overrideDraft.interventionType">
                        <option v-for="it in INTERVENTION_TYPES" :key="it" :value="it">{{ it }}</option>
                      </select>
                    </label>
                    <label>
                      Referral tier
                      <select v-model="overrideDraft.referralTier">
                        <option v-for="rt in REFERRAL_TIERS" :key="rt" :value="rt">{{ rt }}</option>
                      </select>
                    </label>
                    <label>
                      Observed gap
                      <input v-model.trim="overrideDraft.observedGap" maxlength="240" />
                    </label>
                    <label>
                      Reason for correction (required)
                      <textarea v-model.trim="overrideDraft.reason" rows="2" placeholder="Explain evidence supporting this update" />
                    </label>
                    <button
                      type="button"
                      class="primary-btn"
                      :disabled="savingOverride || !overrideDraft.reason"
                      @click="saveOverride"
                    >
                      {{ savingOverride ? 'Saving…' : 'Save classification override' }}
                    </button>
                  </div>
                </details>

                <details class="nested-tool">
                  <summary>Verify &amp; rate a supplier lead</summary>
                  <div class="tool-form">
                    <label>
                      Supplier lead
                      <select v-model="ratingDraft.leadId">
                        <option v-for="lead in rateableLeads" :key="lead.id" :value="lead.id">
                          {{ lead.supplier }} — {{ lead.model }}
                          {{ supplierRatings[lead.id] ? `(${supplierRatings[lead.id].rating}/5)` : '(Unrated)' }}
                        </option>
                      </select>
                    </label>
                    <label>
                      Rating (1–5)
                      <select v-model.number="ratingDraft.rating">
                        <option :value="5">5 / 5 — Strongly verified</option>
                        <option :value="4">4 / 5 — Verified fit</option>
                        <option :value="3">3 / 5 — Viable with cautions</option>
                        <option :value="2">2 / 5 — Limited support</option>
                        <option :value="1">1 / 5 — Not recommended</option>
                      </select>
                    </label>
                    <label>
                      Engineer note (visible to MSMEs)
                      <textarea v-model.trim="ratingDraft.note" rows="2" placeholder="Electrical fit, delivery track record, or service notes" />
                    </label>
                    <button
                      type="button"
                      class="primary-btn"
                      :disabled="savingRating || !ratingDraft.note"
                      @click="submitSupplierRating"
                    >
                      {{ savingRating ? 'Saving rating…' : 'Save verified supplier rating' }}
                    </button>
                  </div>
                </details>
              </div>
            </details>
          </div>

          <details class="quick-prompts" :open="!currentStaffMessages.length">
            <summary>Quick DOST prompts ({{ staffQuickPrompts.length }})</summary>
            <div class="prompt-list">
              <button
                v-for="prompt in staffQuickPrompts"
                :key="prompt"
                type="button"
                class="prompt-btn"
                :disabled="staffSending || !selectedAppId"
                @click="sendStaffPrompt(prompt)"
              >
                {{ prompt }}
              </button>
            </div>
          </details>

          <div ref="threadEl" class="chat-thread" role="log" aria-live="polite">
            <div v-if="!currentStaffMessages.length" class="thread-empty">
              <strong>Case consultation ready</strong>
              <p>
                Ask about power suitability, supplier coverage, missing RTEC proofs, or referrals for
                <b>{{ activeApp?.businessName || 'the selected MSME' }}</b>.
              </p>
            </div>

            <article
              v-for="(turn, idx) in currentStaffMessages"
              :key="idx"
              class="bubble"
              :class="turn.role === 'user' ? 'bubble-user' : 'bubble-ai'"
            >
              <div class="bubble-meta">
                <strong>{{ turn.role === 'user' ? 'DOST Officer' : 'MatchPath AI' }}</strong>
                <small v-if="turn.at">{{ formatTime(turn.at) }}</small>
              </div>
              <div v-if="turn.role === 'user'" class="bubble-text">{{ turn.content }}</div>
              <div v-else class="bubble-rich">
                <template v-for="(block, bIdx) in parseChatBlocks(turn.content)" :key="bIdx">
                  <h3 v-if="block.type === 'heading'" class="md-h">
                    <template v-for="(seg, sIdx) in block.spans" :key="sIdx">
                      <strong v-if="seg.bold">{{ seg.text }}</strong>
                      <em v-else-if="seg.italic">{{ seg.text }}</em>
                      <code v-else-if="seg.code">{{ seg.text }}</code>
                      <template v-else>{{ seg.text }}</template>
                    </template>
                  </h3>
                  <ul v-else-if="block.type === 'list'" class="md-ul">
                    <li v-for="(item, iIdx) in block.items" :key="iIdx">
                      <template v-for="(seg, sIdx) in item" :key="sIdx">
                        <strong v-if="seg.bold">{{ seg.text }}</strong>
                        <em v-else-if="seg.italic">{{ seg.text }}</em>
                        <code v-else-if="seg.code">{{ seg.text }}</code>
                        <template v-else>{{ seg.text }}</template>
                      </template>
                    </li>
                  </ul>
                  <p v-else class="md-p">
                    <template v-for="(seg, sIdx) in block.spans" :key="sIdx">
                      <strong v-if="seg.bold">{{ seg.text }}</strong>
                      <em v-else-if="seg.italic">{{ seg.text }}</em>
                      <code v-else-if="seg.code">{{ seg.text }}</code>
                      <template v-else>{{ seg.text }}</template>
                    </template>
                  </p>
                </template>
              </div>
            </article>

            <div v-if="staffSending" class="bubble bubble-ai bubble-pending">
              <strong>MatchPath AI</strong>
              <span>Reviewing case records and DOST guidance…</span>
            </div>
          </div>

          <div v-if="staffCitations.length" class="citation-strip" aria-label="Cited records">
            <span>Cited:</span>
            <span v-for="c in staffCitations.slice(0, 4)" :key="c.label" class="cite-chip">{{ c.label }}</span>
          </div>

          <form class="drawer-composer" @submit.prevent="sendStaffPrompt()">
            <label for="floating-dost-input" class="sr-only">Ask DOST Decision Chatbot</label>
            <textarea
              id="floating-dost-input"
              v-model="draftMessage"
              rows="2"
              maxlength="1200"
              placeholder="Ask about power load, supplier warranty, or RTEC readiness…"
              :disabled="staffSending || !selectedAppId"
              @keydown.enter.exact.prevent="sendStaffPrompt()"
            />
            <button type="submit" class="send-btn" :disabled="staffSending || !selectedAppId || !draftMessage.trim()">
              {{ staffSending ? '…' : 'Send' }}
            </button>
          </form>
        </template>

        <!-- MSME / EXPERT MODE -->
        <template v-else>
          <p v-if="msmeError" role="alert" class="drawer-err inline-pad">{{ msmeError }}</p>

          <details class="quick-prompts" :open="!msmeMessages.length">
            <summary>Quick questions ({{ msmeStarterQuestions.length }})</summary>
            <div class="prompt-list">
              <button
                v-for="sample in msmeStarterQuestions"
                :key="sample"
                type="button"
                class="prompt-btn"
                :disabled="msmeAsking"
                @click="sendMsmePrompt(sample)"
              >
                {{ sample }}
              </button>
            </div>
          </details>

          <div ref="threadEl" class="chat-thread" role="log" aria-live="polite">
            <div v-if="!msmeMessages.length" class="thread-empty">
              <strong>Ask MatchPath AI anything</strong>
              <p>Get grounded guidance on DOST SETUP 4.0 equipment support, RSTL lab testing, packaging, or IP/R&amp;D referrals.</p>
            </div>

            <article
              v-for="(turn, idx) in msmeMessages"
              :key="idx"
              class="bubble"
              :class="turn.role === 'user' ? 'bubble-user' : 'bubble-ai'"
            >
              <div class="bubble-meta">
                <strong>{{ turn.role === 'user' ? 'You' : 'MatchPath AI' }}</strong>
                <small>{{ formatTime(turn.at) }}</small>
              </div>
              <div v-if="turn.role === 'user'" class="bubble-text">{{ turn.content }}</div>
              <template v-else>
                <div class="bubble-rich">
                  <template v-for="(block, bIdx) in parseChatBlocks(turn.content)" :key="bIdx">
                    <h3 v-if="block.type === 'heading'" class="md-h">
                      <template v-for="(seg, sIdx) in block.spans" :key="sIdx">
                        <strong v-if="seg.bold">{{ seg.text }}</strong>
                        <em v-else-if="seg.italic">{{ seg.text }}</em>
                        <code v-else-if="seg.code">{{ seg.text }}</code>
                        <template v-else>{{ seg.text }}</template>
                      </template>
                    </h3>
                    <ul v-else-if="block.type === 'list'" class="md-ul">
                      <li v-for="(item, iIdx) in block.items" :key="iIdx">
                        <template v-for="(seg, sIdx) in item" :key="sIdx">
                          <strong v-if="seg.bold">{{ seg.text }}</strong>
                          <em v-else-if="seg.italic">{{ seg.text }}</em>
                          <code v-else-if="seg.code">{{ seg.text }}</code>
                          <template v-else>{{ seg.text }}</template>
                        </template>
                      </li>
                    </ul>
                    <p v-else class="md-p">
                      <template v-for="(seg, sIdx) in block.spans" :key="sIdx">
                        <strong v-if="seg.bold">{{ seg.text }}</strong>
                        <em v-else-if="seg.italic">{{ seg.text }}</em>
                        <code v-else-if="seg.code">{{ seg.text }}</code>
                        <template v-else>{{ seg.text }}</template>
                      </template>
                    </p>
                  </template>
                </div>

                <!-- Recommended DOST Unit -->
                <div v-if="turn.routing" class="inline-routing">
                  <div class="inline-routing-top">
                    <span class="mini-pill ok">{{ turn.routing.category }}</span>
                  </div>
                  <strong>{{ turn.routing.targetOffice }}</strong>
                  <small>{{ turn.routing.serviceFeeNote }}</small>
                  <button type="button" class="inline-route-link" @click="goTo(turn.routing.actionRoute)">
                    {{ turn.routing.actionLabel }} →
                  </button>
                </div>

                <!-- Cited DOST References -->
                <details v-if="turn.sources?.length" class="inline-refs">
                  <summary>References ({{ turn.sources.length }} cited)</summary>
                  <ol>
                    <li v-for="(src, sIdx) in turn.sources" :key="sIdx">
                      <strong>{{ src.title }}</strong><span v-if="src.source"> · {{ src.source }}</span>
                      <p v-if="src.excerpt">{{ src.excerpt }}</p>
                    </li>
                  </ol>
                </details>
              </template>
            </article>

            <div v-if="msmeAsking" class="bubble bubble-ai bubble-pending">
              <strong>MatchPath AI</strong>
              <span>Searching approved DOST references…</span>
            </div>
          </div>

          <form class="drawer-composer" @submit.prevent="sendMsmePrompt()">
            <label for="floating-msme-input" class="sr-only">Your question</label>
            <textarea
              id="floating-msme-input"
              v-model="draftMessage"
              rows="2"
              maxlength="600"
              placeholder="Ask about equipment support, testing labs, or SETUP…"
              :disabled="msmeAsking"
              @keydown.enter.exact.prevent="sendMsmePrompt()"
            />
            <button type="submit" class="send-btn" :disabled="msmeAsking || draftMessage.trim().length < 3">
              {{ msmeAsking ? '…' : 'Ask' }}
            </button>
          </form>

          <footer class="drawer-foot">
            <span>Guidance only — confirm terms with DOST PSTO.</span>
            <button type="button" class="foot-link" @click="goTo('/directory')">Browse directory</button>
          </footer>
        </template>
      </aside>
    </transition>

    <!-- Floating bottom-right launcher pill -->
    <button
      v-if="!drawerOpen"
      ref="launcherBtn"
      type="button"
      class="fab-launcher"
      :aria-label="isStaff ? 'Open DOST Decision Chatbot' : 'Open MatchPath AI Chatbot'"
      :aria-expanded="drawerOpen"
      @click="open"
    >
      <ion-icon :icon="chatbubblesOutline" aria-hidden="true" />
      <span>Chatbot</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { chatbubblesOutline, closeOutline, refreshOutline } from 'ionicons/icons';
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { getCurrentProfile } from '@/services/authService';
import { chatbotDrawerState, closeChatbotDrawer, openChatbotDrawer } from '@/services/chatbotDrawerState';
import { ALL_STAGE_LABELS } from '@/services/dostWorkflow';
import { askAssistant } from '@/services/knowledgeService';
import {
  BUSINESS_SECTORS,
  INTERVENTION_TYPES,
  REFERRAL_TIERS,
  TECHNICAL_DOMAINS,
  VERIFIED_SOURCING_LEADS
} from '@/services/marketScoping';
import {
  getGrantDecisionAnalytics,
  getVerifiedSupplierRatings,
  listStaffApplications,
  overrideApplicationClassification,
  saveVerifiedSupplierRating,
  sendDostDecisionChat
} from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { UserProfile } from '@/types/auth';
import type {
  AssistantAnswer,
  BusinessSectorLabel,
  DecisionChatCitation,
  DecisionChatMessage,
  GrantDecisionAnalytics,
  InterventionType,
  ReadinessDimension,
  ReferralTier,
  SetupApplication,
  SetupStage,
  TechnicalDomainLabel,
  VerifiedSupplierRating
} from '@/types/workspace';
import { parseChatBlocks } from '@/utils/chatMarkdown';

type MsmeTurn = {
  role: 'user' | 'assistant';
  content: string;
  at: string;
  routing?: AssistantAnswer['routing'];
  sources?: AssistantAnswer['sources'];
};

const route = useRoute();
const router = useRouter();

const profile = ref<UserProfile | null>(null);
const lastUid = ref('');
const launcherBtn = ref<HTMLButtonElement | null>(null);
const threadEl = ref<HTMLElement | null>(null);
const draftMessage = ref('');

// MSME / Expert state
const msmeMessages = ref<MsmeTurn[]>([]);
const msmeAsking = ref(false);
const msmeError = ref('');
const msmeStarterQuestions = [
  'How do I qualify for DOST SETUP equipment support?',
  'Can DOST test pH level and shelf life for my food product?',
  'How do I inquire about IP patenting or research grants?'
];

// Staff (DOST / Admin) state
const apps = ref<SetupApplication[]>([]);
const analytics = ref<GrantDecisionAnalytics | null>(null);
const selectedAppId = ref('');
const staffLoading = ref(false);
const staffLoaded = ref(false);
const staffSending = ref(false);
const staffError = ref('');
const staffNotice = ref('');
const savingOverride = ref(false);
const savingRating = ref(false);
const staffThreads = reactive<Record<string, DecisionChatMessage[]>>({});
const staffCitationsByApp = reactive<Record<string, DecisionChatCitation[]>>({});
const supplierRatings = ref<Record<string, VerifiedSupplierRating>>({});
const rateableLeads = VERIFIED_SOURCING_LEADS;

const staffQuickPrompts = [
  'For this dried-mango processor with humid conditions and unreliable power, which shortlisted dryer remains plausible, and what power and throughput evidence should we request before comparing quotes?',
  'Which pinned suppliers can deliver and service the recommended equipment in the applicant’s province? Show the evidence for technical fit, freight, and warranty, and identify what still needs confirmation.',
  'What documents or technical checks are still missing before RTEC review, and which DOST office, expert, or lab should help next? Cite the case records and the program guidance.'
];

const overrideDraft = reactive<{
  businessSector: BusinessSectorLabel;
  primaryDomain: TechnicalDomainLabel;
  interventionType: InterventionType;
  referralTier: ReferralTier;
  observedGap: string;
  reason: string;
}>({
  businessSector: 'Food processing',
  primaryDomain: 'Processing and preservation',
  interventionType: 'Equipment or process upgrade',
  referralTier: 'PSTO',
  observedGap: '',
  reason: ''
});

const ratingDraft = reactive<{ leadId: string; rating: number; note: string }>({
  leadId: VERIFIED_SOURCING_LEADS[0]?.id ?? 'binzap-fdt-10',
  rating: 4,
  note: ''
});

const isStaff = computed(() => profile.value?.role === 'admin' || profile.value?.role === 'dost');
const drawerOpen = computed(() => chatbotDrawerState.open);
const shouldRender = computed(() => Boolean(profile.value && route.meta.requiresAuth && route.path !== '/assistant'));

const activeApp = computed(() => apps.value.find((a) => a.id === selectedAppId.value) ?? null);
const activeCase = computed(
  () => analytics.value?.cases.find((c) => c.applicationId === selectedAppId.value) ?? null
);
const currentStaffMessages = computed(() => (selectedAppId.value ? staffThreads[selectedAppId.value] ?? [] : []));
const staffCitations = computed(() => (selectedAppId.value ? staffCitationsByApp[selectedAppId.value] ?? [] : []));

const dimensions = computed(() => {
  if (!activeCase.value) return [];
  return [
    { key: 'tech', label: 'Technical feasibility', data: activeCase.value.technicalFeasibility },
    { key: 'supplier', label: 'Supplier coverage', data: activeCase.value.supplierCoverage },
    { key: 'docs', label: 'Document readiness', data: activeCase.value.documentReadiness }
  ];
});

const hasMessages = computed(() =>
  isStaff.value ? currentStaffMessages.value.length > 0 : msmeMessages.value.length > 0
);

const stageLabel = (stage: SetupStage) => ALL_STAGE_LABELS[stage] ?? stage;
const dimTone = (status: ReadinessDimension['status']) =>
  status === 'ready' ? 'ok' : status === 'flagged' ? 'danger' : 'warn';

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

async function scrollToBottom() {
  await nextTick();
  if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight;
}

function syncOverrideDraft() {
  if (!activeCase.value) return;
  const cls = activeCase.value.classification;
  overrideDraft.businessSector = cls.businessSector;
  overrideDraft.primaryDomain = cls.primaryDomain;
  overrideDraft.interventionType = cls.interventionType;
  overrideDraft.referralTier = cls.referralTier;
  overrideDraft.observedGap = cls.observedGap;
  overrideDraft.reason = '';
}

async function loadStaffData(force = false) {
  if (!isStaff.value) return;
  if (staffLoaded.value && !force) return;
  staffLoading.value = true;
  staffError.value = '';
  try {
    const [appList, analyticsData, ratings] = await Promise.all([
      listStaffApplications(),
      getGrantDecisionAnalytics(),
      getVerifiedSupplierRatings().catch(() => ({} as Record<string, VerifiedSupplierRating>))
    ]);
    apps.value = appList;
    analytics.value = analyticsData;
    supplierRatings.value = ratings;
    staffLoaded.value = true;
    const requested = chatbotDrawerState.selectedAppId;
    if (requested && appList.some((a) => a.id === requested)) {
      selectedAppId.value = requested;
    } else if (!selectedAppId.value || !appList.some((a) => a.id === selectedAppId.value)) {
      selectedAppId.value = appList[0]?.id ?? '';
    }
    syncOverrideDraft();
  } catch (e) {
    staffError.value = asError(e);
  } finally {
    staffLoading.value = false;
  }
}

async function refreshAuth() {
  if (!route.meta.requiresAuth) {
    profile.value = null;
    closeChatbotDrawer();
    return;
  }
  try {
    const current = await getCurrentProfile();
    profile.value = current;
    const uid = current?.uid ?? '';
    if (uid !== lastUid.value) {
      lastUid.value = uid;
      msmeMessages.value = [];
      msmeError.value = '';
      staffError.value = '';
      staffNotice.value = '';
      draftMessage.value = '';
      staffLoaded.value = false;
      apps.value = [];
      analytics.value = null;
      selectedAppId.value = '';
      for (const k of Object.keys(staffThreads)) delete staffThreads[k];
      for (const k of Object.keys(staffCitationsByApp)) delete staffCitationsByApp[k];
      closeChatbotDrawer();
    }
  } catch {
    profile.value = null;
  }
}

watch(() => route.fullPath, () => { void refreshAuth(); }, { immediate: true });

watch(
  () => chatbotDrawerState.open,
  async (isOpen) => {
    if (isOpen) {
      if (isStaff.value) await loadStaffData();
      await scrollToBottom();
    } else {
      await nextTick();
      launcherBtn.value?.focus();
    }
  }
);

watch(
  () => chatbotDrawerState.selectedAppId,
  (appId) => {
    if (appId && apps.value.some((a) => a.id === appId)) {
      selectedAppId.value = appId;
    }
  }
);

watch(selectedAppId, () => {
  syncOverrideDraft();
  staffNotice.value = '';
});

function open() {
  openChatbotDrawer();
}

function close() {
  closeChatbotDrawer();
}

function clearChat() {
  if (isStaff.value) {
    if (selectedAppId.value) {
      staffThreads[selectedAppId.value] = [];
      staffCitationsByApp[selectedAppId.value] = [];
    }
  } else {
    msmeMessages.value = [];
    msmeError.value = '';
  }
}

async function goTo(path: string) {
  if (window.innerWidth < 768) closeChatbotDrawer();
  await router.push(path);
}

async function sendMsmePrompt(prefill?: string) {
  const text = (prefill ?? draftMessage.value).trim();
  if (msmeAsking.value || text.length < 3) return;
  msmeAsking.value = true;
  msmeError.value = '';
  draftMessage.value = '';
  msmeMessages.value = [...msmeMessages.value, { role: 'user', content: text, at: new Date().toISOString() }];
  await scrollToBottom();

  try {
    const response = await askAssistant(text);
    msmeMessages.value = [
      ...msmeMessages.value,
      {
        role: 'assistant',
        content: response.answer,
        at: new Date().toISOString(),
        routing: response.routing,
        sources: response.sources
      }
    ];
    await scrollToBottom();
  } catch (e) {
    msmeError.value = asError(e);
  } finally {
    msmeAsking.value = false;
  }
}

async function sendStaffPrompt(prefill?: string) {
  const text = (prefill ?? draftMessage.value).trim();
  if (!text || !selectedAppId.value || staffSending.value) return;
  staffSending.value = true;
  staffError.value = '';
  const appId = selectedAppId.value;
  const existing = staffThreads[appId] ?? [];
  const nextHistory: DecisionChatMessage[] = [...existing, { role: 'user', content: text, at: new Date().toISOString() }];
  staffThreads[appId] = nextHistory;
  draftMessage.value = '';
  await scrollToBottom();

  try {
    const result = await sendDostDecisionChat({
      applicationId: appId,
      messages: nextHistory.map(({ role, content }) => ({ role, content }))
    });
    staffThreads[appId] = [...nextHistory, { role: 'assistant', content: result.reply, at: new Date().toISOString() }];
    staffCitationsByApp[appId] = result.citations;
    await scrollToBottom();
  } catch (e) {
    staffError.value = asError(e);
  } finally {
    staffSending.value = false;
  }
}

async function saveOverride() {
  if (!selectedAppId.value || !overrideDraft.reason.trim() || savingOverride.value) return;
  savingOverride.value = true;
  staffError.value = '';
  staffNotice.value = '';
  try {
    await overrideApplicationClassification(selectedAppId.value, {
      businessSector: overrideDraft.businessSector,
      primaryDomain: overrideDraft.primaryDomain,
      interventionType: overrideDraft.interventionType,
      referralTier: overrideDraft.referralTier,
      observedGap: overrideDraft.observedGap || undefined,
      reason: overrideDraft.reason.trim()
    });
    staffNotice.value = 'Classification updated and logged.';
    await loadStaffData(true);
  } catch (e) {
    staffError.value = asError(e);
  } finally {
    savingOverride.value = false;
  }
}

async function submitSupplierRating() {
  if (!ratingDraft.leadId || !ratingDraft.note.trim() || savingRating.value) return;
  savingRating.value = true;
  staffError.value = '';
  staffNotice.value = '';
  try {
    const saved = await saveVerifiedSupplierRating(ratingDraft.leadId, {
      rating: ratingDraft.rating,
      note: ratingDraft.note.trim()
    });
    supplierRatings.value = { ...supplierRatings.value, [saved.leadId]: saved };
    ratingDraft.note = '';
    staffNotice.value = `Verified ${saved.rating}/5 rating saved.`;
  } catch (e) {
    staffError.value = asError(e);
  } finally {
    savingRating.value = false;
  }
}
</script>

<style scoped>
.floating-chat-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 950;
}

.drawer-scrim {
  display: none;
}

@media (max-width: 767px) {
  .drawer-scrim {
    display: block;
    position: fixed;
    inset: 0;
    border: 0;
    background: rgba(8, 22, 52, 0.38);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    pointer-events: auto;
    z-index: 960;
  }
}

.fab-launcher {
  position: fixed;
  right: max(18px, var(--ion-safe-area-right, 0px));
  bottom: max(18px, var(--ion-safe-area-bottom, 0px));
  z-index: 980;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: linear-gradient(135deg, #0b1f45 0%, #1a4ea8 100%);
  color: #ffffff;
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  box-shadow: 0 12px 30px rgba(8, 25, 61, 0.28), 0 2px 8px rgba(8, 25, 61, 0.14);
  cursor: pointer;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fab-launcher ion-icon {
  font-size: 20px;
}

.fab-launcher:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 36px rgba(8, 25, 61, 0.34), 0 4px 12px rgba(8, 25, 61, 0.18);
}

.fab-launcher:focus-visible {
  outline: 3px solid var(--mp-accent-bright, #60a5fa);
  outline-offset: 3px;
}

@media (max-width: 767px) {
  .fab-launcher {
    right: auto;
    left: max(12px, var(--ion-safe-area-left, 0px));
    bottom: max(12px, var(--ion-safe-area-bottom, 0px));
    width: 44px;
    min-height: 44px;
    padding: 0;
    justify-content: center;
  }
  .fab-launcher span {
    display: none;
  }
}

.chat-drawer {
  position: fixed;
  top: 16px;
  right: 16px;
  bottom: 16px;
  width: min(440px, calc(100vw - 24px));
  z-index: 990;
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  border-radius: 18px;
  border: 1px solid var(--mp-glass-border, rgba(22, 72, 165, 0.22));
  background: rgba(255, 255, 255, 0.97);
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  box-shadow: 0 24px 64px rgba(8, 25, 61, 0.24), 0 4px 16px rgba(8, 25, 61, 0.12);
  overflow: hidden;
  color: var(--mp-ink, #0f172a);
}

@media (max-width: 640px) {
  .chat-drawer {
    top: 10px;
    right: 10px;
    bottom: 10px;
    left: 10px;
    width: auto;
    border-radius: 16px;
  }
}

.drawer-header {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  background: linear-gradient(135deg, #0b1f45 0%, #143673 100%);
  color: #ffffff;
}

.drawer-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.drawer-brand h2 {
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  line-height: 1.2;
  color: #ffffff;
}

.drawer-brand p {
  margin: 2px 0 0;
  font-size: 0.76rem;
  color: #cfe0ff;
  line-height: 1.3;
}

.drawer-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.icon-btn {
  width: 34px;
  height: 34px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  transition: background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.staff-case-bar {
  flex: none;
  padding: 10px 14px;
  border-bottom: 1px solid var(--mp-border, #e2e8f0);
  background: var(--mp-surface-subtle, #f8fafc);
  display: grid;
  gap: 8px;
  max-height: 44%;
  overflow-y: auto;
}

.case-picker {
  display: grid;
  gap: 4px;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--mp-muted, #475569);
}

.case-picker select {
  width: 100%;
  min-height: 38px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 1px solid var(--mp-border, #cbd5e1);
  background: #ffffff;
  color: var(--mp-ink, #0f172a);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
}

.staff-details {
  border: 1px solid var(--mp-border, #e2e8f0);
  border-radius: 10px;
  background: #ffffff;
  padding: 8px 10px;
}

.readiness-summary {
  cursor: pointer;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--mp-ink, #0f172a);
}

.mini-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.mini-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 700;
  background: var(--mp-accent-soft, #e0edff);
  color: var(--mp-accent, #1a4ea8);
}

.mini-pill.ok {
  background: var(--mp-ok-bg, #dcfce7);
  color: var(--mp-ok-ink, #166534);
}

.mini-pill.warn {
  background: var(--mp-warn-bg, #fef3c7);
  color: var(--mp-warn-ink, #92400e);
}

.mini-pill.danger {
  background: #fee2e2;
  color: #991b1b;
}

.readiness-body {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--mp-border, #e2e8f0);
  display: grid;
  gap: 8px;
}

.dim-cards {
  display: grid;
  gap: 6px;
}

.dim-row {
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--mp-surface-subtle, #f8fafc);
  display: grid;
  gap: 2px;
}

.dim-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
}

.dim-row small {
  font-size: 0.75rem;
  color: var(--mp-muted, #475569);
  line-height: 1.35;
}

.class-summary {
  display: grid;
  gap: 3px;
  font-size: 0.78rem;
  color: var(--mp-ink, #0f172a);
  line-height: 1.4;
}

.nested-tool summary {
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--mp-accent, #1a4ea8);
}

.tool-form {
  margin-top: 6px;
  display: grid;
  gap: 6px;
}

.tool-form label {
  display: grid;
  gap: 3px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--mp-ink, #0f172a);
}

.tool-form select,
.tool-form input,
.tool-form textarea {
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid var(--mp-border, #cbd5e1);
  background: #ffffff;
  color: var(--mp-ink, #0f172a);
  font: inherit;
  font-size: 0.8rem;
}

.primary-btn {
  min-height: 36px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: var(--mp-accent, #1a4ea8);
  color: #ffffff;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.primary-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quick-prompts {
  flex: none;
  padding: 8px 14px;
  border-bottom: 1px solid var(--mp-border, #e2e8f0);
  background: #ffffff;
}

.quick-prompts summary {
  cursor: pointer;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--mp-accent, #1a4ea8);
}

.prompt-list {
  margin-top: 8px;
  display: grid;
  gap: 6px;
}

.prompt-btn {
  text-align: left;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--mp-glass-border, rgba(22, 72, 165, 0.2));
  background: var(--mp-glass-tint, #f1f6ff);
  color: var(--mp-ink, #0f172a);
  font: inherit;
  font-size: 0.81rem;
  line-height: 1.38;
  cursor: pointer;
  transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.prompt-btn:hover:not(:disabled) {
  border-color: var(--mp-accent, #1a4ea8);
  background: var(--mp-accent-soft, #dbeafe);
}

.chat-thread {
  flex: 1 1 auto;
  min-height: 160px;
  overflow-y: auto;
  padding: 14px;
  background: var(--mp-surface-subtle, #f4f7fc);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.thread-empty {
  padding: 16px 6px;
  color: var(--mp-muted, #475569);
  font-size: 0.86rem;
  line-height: 1.5;
}

.thread-empty strong {
  display: block;
  margin-bottom: 4px;
  color: var(--mp-ink, #0f172a);
}

.thread-empty p {
  margin: 0;
}

.bubble {
  padding: 10px 13px;
  border-radius: 14px;
  display: grid;
  gap: 6px;
  max-width: 92%;
  min-width: 0;
}

.bubble-user {
  align-self: flex-end;
  background: var(--mp-accent, #1a4ea8);
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.bubble-ai {
  align-self: flex-start;
  background: #ffffff;
  border: 1px solid var(--mp-border, #e2e8f0);
  color: var(--mp-ink, #0f172a);
  border-bottom-left-radius: 4px;
}

.bubble-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.74rem;
  opacity: 0.85;
}

.bubble-text {
  font-size: 0.86rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.bubble-rich {
  display: grid;
  gap: 6px;
  font-size: 0.86rem;
  line-height: 1.52;
  word-break: break-word;
}

.md-h {
  margin: 4px 0 0;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--mp-ink, #0f172a);
}

.md-p {
  margin: 0;
}

.md-ul {
  margin: 0;
  padding-left: 16px;
  display: grid;
  gap: 3px;
}

.bubble-pending {
  font-size: 0.84rem;
  color: var(--mp-muted, #475569);
}

.inline-routing {
  margin-top: 4px;
  padding: 9px 10px;
  border-radius: 10px;
  background: var(--mp-glass-tint, #eff6ff);
  border: 1px solid var(--mp-glass-border, rgba(22, 72, 165, 0.2));
  display: grid;
  gap: 3px;
}

.inline-routing strong {
  font-size: 0.82rem;
  color: var(--mp-ink, #0f172a);
}

.inline-routing small {
  font-size: 0.75rem;
  color: var(--mp-muted, #475569);
  line-height: 1.38;
}

.inline-route-link {
  justify-self: start;
  margin-top: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--mp-accent, #1a4ea8);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

.inline-route-link:hover {
  text-decoration: underline;
}

.inline-refs {
  margin-top: 2px;
  padding-top: 6px;
  border-top: 1px solid var(--mp-border, #e2e8f0);
  font-size: 0.78rem;
}

.inline-refs summary {
  cursor: pointer;
  font-weight: 700;
  color: var(--mp-accent, #1a4ea8);
}

.inline-refs ol {
  margin: 6px 0 0;
  padding-left: 16px;
  display: grid;
  gap: 6px;
}

.inline-refs p {
  margin: 2px 0 0;
  color: var(--mp-muted, #475569);
  line-height: 1.4;
}

.citation-strip {
  flex: none;
  padding: 7px 14px;
  border-top: 1px solid var(--mp-border, #e2e8f0);
  background: #ffffff;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  font-size: 0.73rem;
  color: var(--mp-muted, #475569);
}

.cite-chip {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--mp-surface-subtle, #f1f5f9);
  color: var(--mp-ink, #0f172a);
  font-weight: 600;
}

.drawer-composer {
  flex: none;
  padding: 10px 12px;
  border-top: 1px solid var(--mp-border, #e2e8f0);
  background: #ffffff;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: end;
}

.drawer-composer textarea {
  width: 100%;
  min-height: 44px;
  max-height: 110px;
  padding: 9px 11px;
  border-radius: 12px;
  border: 1px solid var(--mp-border, #cbd5e1);
  background: var(--mp-surface-subtle, #f8fafc);
  color: var(--mp-ink, #0f172a);
  font: inherit;
  font-size: 0.86rem;
  resize: none;
}

.drawer-composer textarea:focus {
  outline: 2px solid var(--mp-accent, #1a4ea8);
  outline-offset: -1px;
  background: #ffffff;
}

.send-btn {
  min-height: 44px;
  padding: 0 16px;
  border: 0;
  border-radius: 12px;
  background: var(--mp-accent, #1a4ea8);
  color: #ffffff;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.send-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.drawer-foot {
  flex: none;
  padding: 7px 14px 9px;
  background: var(--mp-surface-subtle, #f8fafc);
  border-top: 1px solid var(--mp-border, #e2e8f0);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 0.73rem;
  color: var(--mp-muted, #475569);
}

.foot-link {
  border: 0;
  padding: 0;
  background: transparent;
  color: var(--mp-accent, #1a4ea8);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.foot-link:hover {
  text-decoration: underline;
}

.drawer-err {
  margin: 0;
  padding: 7px 10px;
  border-radius: 8px;
  background: #fee2e2;
  color: #991b1b;
  font-size: 0.8rem;
  font-weight: 600;
}

.drawer-ok {
  margin: 0;
  padding: 7px 10px;
  border-radius: 8px;
  background: var(--mp-ok-bg, #dcfce7);
  color: var(--mp-ok-ink, #166534);
  font-size: 0.8rem;
  font-weight: 600;
}

.inline-pad {
  margin: 8px 14px 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.drawer-slide-enter-active,
.drawer-slide-leave-active {
  transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-slide-enter-from,
.drawer-slide-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

@media (prefers-reduced-motion: reduce) {
  .fab-launcher,
  .icon-btn,
  .prompt-btn,
  .send-btn,
  .drawer-slide-enter-active,
  .drawer-slide-leave-active {
    transition: none;
  }
}
</style>
