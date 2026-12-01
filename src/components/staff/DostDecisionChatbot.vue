<template>
  <div class="chatbot-layout">
    <!-- Left column: Case selector, 3-dimension readiness analytics & staff classification override -->
    <aside class="case-rail" aria-label="Case readiness and classification">
      <div class="card rail-block">
        <label class="field-label">
          <span>Active MSME case</span>
          <select v-model="selectedAppId" class="case-select" :disabled="loading || !apps.length">
            <option v-if="!apps.length" value="">No SETUP applications available</option>
            <option v-for="app in apps" :key="app.id" :value="app.id">
              {{ app.businessName }} · Phase {{ app.setupPhase ?? 1 }} ({{ stageLabel(app.stage) }})
            </option>
          </select>
        </label>

        <p v-if="error" role="alert" class="err">{{ error }}</p>
        <p v-if="notice" role="status" class="okmsg">{{ notice }}</p>
        <workspace-skeleton v-if="loading" label="Loading case analytics" :cards="1" />
      </div>

      <template v-if="activeCase && activeApp">
        <!-- Live 3-Dimension Readiness -->
        <section class="card rail-block" aria-label="Three-dimension readiness">
          <div class="block-head">
            <h4>Live readiness breakdown</h4>
            <span class="chip">{{ stageLabel(activeApp.stage) }}</span>
          </div>
          <p class="muted small-copy">
            Recomputed automatically from TNA facts, canvassing pins, proofs, and RTEC status.
          </p>

          <div class="dim-list">
            <details v-for="dim in dimensions" :key="dim.key" class="dim-card" :open="dim.data.status !== 'ready'">
              <summary class="dim-head">
                <div>
                  <strong>{{ dim.label }}</strong>
                  <small>{{ dim.data.summary }}</small>
                </div>
                <span class="chip" :class="dimTone(dim.data.status)">{{ dim.data.score }}%</span>
              </summary>
              <ul class="check-list">
                <li v-for="chk in dim.data.checks" :key="chk.label" :class="'chk-' + chk.status">
                  <b>{{ chk.label }}:</b> {{ chk.detail }}
                </li>
              </ul>
            </details>
          </div>
        </section>

        <!-- Classification & DOST Staff Override -->
        <section class="card rail-block" aria-label="Technical classification">
          <div class="block-head">
            <h4>Technical classification</h4>
            <span
              class="chip"
              :class="
                activeCase.classification.status === 'staff-overridden'
                  ? 'green'
                  : activeCase.classification.status === 'needs-classification'
                    ? 'red'
                    : 'amber'
              "
            >
              {{ classStatusLabel(activeCase.classification.status) }}
            </span>
          </div>

          <dl class="class-facts">
            <div><dt>Business activity (sector)</dt><dd>{{ activeCase.classification.businessSector }}</dd></div>
            <div><dt>Technical domain</dt><dd>{{ activeCase.classification.primaryDomain }}</dd></div>
            <div><dt>Observed gap</dt><dd>{{ activeCase.classification.observedGap }}</dd></div>
            <div>
              <dt>Referral tier</dt>
              <dd>{{ activeCase.classification.referralTier }} · {{ activeCase.classification.interventionType }}</dd>
            </div>
          </dl>

          <p v-if="activeCase.classification.staffOverride" class="override-stamp">
            Overridden by {{ activeCase.classification.staffOverride.overriddenBy }}:
            “{{ activeCase.classification.staffOverride.reason }}”
          </p>

          <details class="override-drawer">
            <summary>Correct classification (staff override)</summary>
            <div class="override-form">
              <label>
                Business activity / SETUP sector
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
                Referral tier (separate from approval tier)
                <select v-model="overrideDraft.referralTier">
                  <option v-for="rt in REFERRAL_TIERS" :key="rt" :value="rt">{{ rt }}</option>
                </select>
              </label>
              <label>
                Observed gap
                <input v-model.trim="overrideDraft.observedGap" class="f" maxlength="240" />
              </label>
              <label>
                Reason for correction (required, logged to audit history)
                <textarea v-model.trim="overrideDraft.reason" rows="2" placeholder="Explain evidence supporting the updated classification" />
              </label>
              <button class="btn ok" type="button" :disabled="savingOverride || !overrideDraft.reason" @click="saveOverride">
                {{ savingOverride ? 'Saving…' : 'Save classification override' }}
              </button>
            </div>
          </details>
        </section>

        <!-- Uploaded Proofs & Canvassing Shortlist -->
        <section class="card rail-block" aria-label="Evidence and proofs">
          <div class="block-head">
            <h4>Case proofs &amp; canvassing</h4>
            <span class="chip">{{ uploadedProofs.length }} file(s)</span>
          </div>
          <ul v-if="uploadedProofs.length" class="proof-list">
            <li v-for="doc in uploadedProofs" :key="doc.key">
              <a :href="proofHref(doc.fileUrl!)" target="_blank" rel="noopener">{{ doc.label }} ({{ doc.fileName || 'proof' }})</a>
            </li>
          </ul>
          <p v-else class="muted small-copy">
            No uploaded PDF/image proofs yet. Missing required items: {{ missingDocLabels.join(', ') || 'None' }}.
          </p>
          <p v-if="activeApp.canvassingShortlist?.length" class="muted small-copy">
            <b>Pinned canvassing leads:</b>
            {{ activeApp.canvassingShortlist.map((s) => `${s.supplier} (${s.model})`).join('; ') }}
          </p>

          <!-- DOST / Expert Verified Supplier Rating Drawer -->
          <details class="override-drawer">
            <summary>Verify &amp; rate a supplier lead (DOST / Expert)</summary>
            <div class="override-form">
              <label>
                Supplier / equipment lead
                <select v-model="ratingDraft.leadId">
                  <option v-for="lead in rateableLeads" :key="lead.id" :value="lead.id">
                    {{ lead.supplier }} — {{ lead.model }}
                    {{ supplierRatings[lead.id] ? `(${supplierRatings[lead.id].rating}/5)` : '(Unrated)' }}
                  </option>
                </select>
              </label>
              <label>
                Verified professional rating (1–5)
                <select v-model.number="ratingDraft.rating">
                  <option :value="5">5 / 5 — Strongly verified for MIMAROPA deployment</option>
                  <option :value="4">4 / 5 — Verified fit (standard terms to confirm)</option>
                  <option :value="3">3 / 5 — Viable with technical/freight cautions</option>
                  <option :value="2">2 / 5 — Limited coverage or support gaps</option>
                  <option :value="1">1 / 5 — Not recommended for provincial setup</option>
                </select>
              </label>
              <label>
                Engineer / DOST verification note (visible to MSMEs)
                <textarea v-model.trim="ratingDraft.note" rows="2" placeholder="Note electrical compatibility, delivery track record, or after-sales findings" />
              </label>
              <button
                class="send-btn"
                type="button"
                :disabled="savingRating || !ratingDraft.note"
                @click="submitSupplierRating"
              >
                {{ savingRating ? 'Saving rating…' : 'Save verified supplier rating' }}
              </button>
            </div>
          </details>
        </section>
      </template>
    </aside>

    <!-- Right column: Interactive Multi-Turn DOST Consultation Chatbot -->
    <section class="card chat-stage" aria-label="DOST decision chatbot">
      <header class="chat-head">
        <div>
          <h3>DOST Decision Chatbot</h3>
          <p class="muted small-copy">
            Ask case-specific questions on technical suitability, supplier coverage, missing evidence, and DOST referrals.
            Advisory only — DOST officers record official decisions.
          </p>
        </div>
        <span class="status-badge" :class="lastMode === 'deepseek' ? 'tone-ok' : 'tone-warn'">
          {{ lastMode === 'deepseek' ? 'DeepSeek AI' : 'Grounded Rules' }}
        </span>
      </header>

      <details class="prompt-drawer" :open="!currentMessages.length">
        <summary>Quick DOST consultation prompts ({{ quickPrompts.length }})</summary>
        <div class="prompt-chips" aria-label="Quick DOST consultation prompts">
          <button
            v-for="prompt in quickPrompts"
            :key="prompt"
            type="button"
            class="prompt-chip"
            :disabled="sending || !selectedAppId"
            @click="sendMessage(prompt)"
          >
            {{ prompt }}
          </button>
        </div>
      </details>

      <div ref="threadEl" class="chat-thread" role="log" aria-live="polite">
        <div v-if="!currentMessages.length" class="chat-empty">
          <strong>Start a case consultation</strong>
          <p>
            Choose one of the DOST officer prompts above or type a technical question below about
            <b>{{ activeApp?.businessName || 'the selected MSME case' }}</b>.
          </p>
        </div>

        <article
          v-for="(turn, idx) in currentMessages"
          :key="idx"
          class="chat-bubble"
          :class="turn.role === 'user' ? 'bubble-user' : 'bubble-ai'"
        >
          <div class="bubble-meta">
            <strong>{{ turn.role === 'user' ? 'DOST Officer' : 'MatchPath AI' }}</strong>
            <small v-if="turn.at">{{ formatTime(turn.at) }}</small>
          </div>
          <div v-if="turn.role === 'user'" class="bubble-text">{{ turn.content }}</div>
          <div v-else class="bubble-rich">
            <template v-for="(block, bIdx) in parseChatBlocks(turn.content)" :key="bIdx">
              <h4 v-if="block.type === 'heading'" class="md-heading">
                <template v-for="(seg, sIdx) in block.spans" :key="sIdx">
                  <strong v-if="seg.bold">{{ seg.text }}</strong>
                  <em v-else-if="seg.italic">{{ seg.text }}</em>
                  <code v-else-if="seg.code">{{ seg.text }}</code>
                  <template v-else>{{ seg.text }}</template>
                </template>
              </h4>
              <ul v-else-if="block.type === 'list'" class="md-list">
                <li v-for="(item, iIdx) in block.items" :key="iIdx">
                  <template v-for="(seg, sIdx) in item" :key="sIdx">
                    <strong v-if="seg.bold">{{ seg.text }}</strong>
                    <em v-else-if="seg.italic">{{ seg.text }}</em>
                    <code v-else-if="seg.code">{{ seg.text }}</code>
                    <template v-else>{{ seg.text }}</template>
                  </template>
                </li>
              </ul>
              <p v-else class="md-para">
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

        <div v-if="sending" class="chat-bubble bubble-ai bubble-pending">
          <strong>MatchPath AI</strong>
          <span>Reviewing case records, proofs, and DOST references…</span>
        </div>
      </div>

      <div v-if="lastCitations.length" class="citation-strip" aria-label="Cited case records and proofs">
        <span class="cite-label">Cited records:</span>
        <template v-for="c in lastCitations" :key="c.label">
          <a v-if="c.url" :href="proofHref(c.url)" target="_blank" rel="noopener" class="cite-link">
            {{ c.label }}
          </a>
          <span v-else class="cite-tag">{{ c.label }}</span>
        </template>
      </div>

      <form class="chat-composer" @submit.prevent="submitTyped">
        <label class="sr-only" for="dost-chat-input">Ask a consultation question about the selected MSME case</label>
        <textarea
          id="dost-chat-input"
          v-model="draftInput"
          rows="2"
          maxlength="1000"
          placeholder="Ask about power load, supplier warranty, missing RTEC proofs…"
          :disabled="sending || !selectedAppId"
          @keydown.enter.exact.prevent="submitTyped"
        />
        <button class="send-btn" type="submit" :disabled="sending || !draftInput.trim() || !selectedAppId">
          {{ sending ? 'Sending…' : 'Send' }}
        </button>
      </form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';

import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getSessionToken } from '@/services/apiClient';
import { ALL_STAGE_LABELS } from '@/services/dostWorkflow';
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
import type {
  BusinessSectorLabel,
  CaseDecisionAnalytics,
  DecisionChatCitation,
  DecisionChatMessage,
  InterventionType,
  ReferralTier,
  SetupApplication,
  SetupStage,
  TechnicalClassification,
  TechnicalDomainLabel,
  VerifiedSupplierRating
} from '@/types/workspace';

const props = defineProps<{
  initialAppId?: string;
}>();

const apps = ref<SetupApplication[]>([]);
const analyticsMap = ref<Record<string, CaseDecisionAnalytics>>({});
const supplierRatings = ref<Record<string, VerifiedSupplierRating>>({});
const selectedAppId = ref('');
const loading = ref(true);
const sending = ref(false);
const savingOverride = ref(false);
const savingRating = ref(false);
const rateableLeads = VERIFIED_SOURCING_LEADS;
const ratingDraft = reactive({
  leadId: VERIFIED_SOURCING_LEADS[0]?.id ?? 'binzap-fdt-10',
  rating: 4,
  note: ''
});
const error = ref('');
const notice = ref('');
const draftInput = ref('');
const lastMode = ref<'deepseek' | 'rules-fallback'>('rules-fallback');
const lastCitations = ref<DecisionChatCitation[]>([]);
const suggestedPrompts = ref<string[]>([]);
const threads = reactive<Record<string, DecisionChatMessage[]>>({});
const threadEl = ref<HTMLElement | null>(null);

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

const activeApp = computed(() => apps.value.find((a) => a.id === selectedAppId.value) ?? null);
const activeCase = computed(() => (selectedAppId.value ? analyticsMap.value[selectedAppId.value] ?? null : null));
const currentMessages = computed(() => (selectedAppId.value ? threads[selectedAppId.value] ?? [] : []));

const dimensions = computed(() =>
  activeCase.value
    ? [
        { key: 'tech', label: 'Technical feasibility', data: activeCase.value.technicalFeasibility },
        { key: 'sup', label: 'Supplier coverage', data: activeCase.value.supplierCoverage },
        { key: 'doc', label: 'Document readiness', data: activeCase.value.documentReadiness }
      ]
    : []
);

const uploadedProofs = computed(() => (activeApp.value?.documents ?? []).filter((d) => Boolean(d.fileUrl)));
const missingDocLabels = computed(() =>
  (activeApp.value?.documents ?? [])
    .filter((d) => d.required && d.status === 'missing')
    .map((d) => d.label)
);

const defaultOfficerPrompts = [
  'For this dried-mango processor with humid conditions and unreliable power, which shortlisted dryer remains plausible, and what power and throughput evidence should we request before comparing quotes?',
  'Which pinned suppliers can deliver and service the recommended equipment in the applicant’s province? Show the evidence for technical fit, freight, and warranty, and identify what still needs confirmation.',
  'What documents or technical checks are still missing before RTEC review, and which DOST office, expert, or lab should help next? Cite the case records and the program guidance.'
];

const quickPrompts = computed(() => (suggestedPrompts.value.length ? suggestedPrompts.value : defaultOfficerPrompts));

const stageLabel = (s: SetupStage) => ALL_STAGE_LABELS[s] || s;
const dimTone = (status: 'ready' | 'needs-verification' | 'flagged') =>
  status === 'ready' ? 'green' : status === 'flagged' ? 'red' : 'amber';
const classStatusLabel = (status: TechnicalClassification['status']) =>
  status === 'staff-overridden'
    ? 'Staff-confirmed'
    : status === 'needs-classification'
      ? 'Needs classification'
      : 'AI classified';

function proofHref(url: string): string {
  const token = getSessionToken();
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

type InlineSpan = { text: string; bold?: boolean; italic?: boolean; code?: boolean };
type RichBlock =
  | { type: 'heading'; spans: InlineSpan[] }
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'list'; items: InlineSpan[][] };

function parseInlineSpans(line: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ text: line.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      spans.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      spans.push({ text: token.slice(1, -1), code: true });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      spans.push({ text: token.slice(1, -1), italic: true });
    } else {
      spans.push({ text: token });
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) {
    spans.push({ text: line.slice(lastIndex) });
  }
  return spans.length ? spans : [{ text: line }];
}

function parseChatBlocks(raw: string): RichBlock[] {
  const blocks: RichBlock[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let listItems: InlineSpan[][] = [];

  const flushList = () => {
    if (listItems.length) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || /^[-|:\s]{3,}$/.test(trimmed)) {
      flushList();
      continue;
    }
    if (/^#{1,4}\s+/.test(trimmed)) {
      flushList();
      blocks.push({ type: 'heading', spans: parseInlineSpans(trimmed.replace(/^#{1,4}\s+/, '')) });
      continue;
    }
    if (/^(?:[-*•]|\d+\.)\s+/.test(trimmed)) {
      listItems.push(parseInlineSpans(trimmed.replace(/^(?:[-*•]|\d+\.)\s+/, '')));
      continue;
    }
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      if (cells.length) {
        listItems.push(parseInlineSpans(cells.join(' · ')));
      }
      continue;
    }
    flushList();
    blocks.push({ type: 'paragraph', spans: parseInlineSpans(trimmed) });
  }
  flushList();
  return blocks;
}

function syncOverrideForm() {
  const cls = activeCase.value?.classification ?? activeApp.value?.classification;
  if (!cls) return;
  overrideDraft.businessSector = cls.businessSector;
  overrideDraft.primaryDomain = cls.primaryDomain;
  overrideDraft.interventionType = cls.interventionType;
  overrideDraft.referralTier = cls.referralTier;
  overrideDraft.observedGap = cls.observedGap;
  overrideDraft.reason = '';
}

watch(selectedAppId, () => {
  notice.value = '';
  syncOverrideForm();
});

watch(
  () => props.initialAppId,
  (nextId) => {
    if (nextId && apps.value.some((a) => a.id === nextId)) {
      selectedAppId.value = nextId;
    }
  }
);

async function loadData() {
  loading.value = true;
  error.value = '';
  try {
    const [appList, analytics, ratings] = await Promise.all([
      listStaffApplications(),
      getGrantDecisionAnalytics(),
      getVerifiedSupplierRatings().catch(() => ({}))
    ]);
    apps.value = appList;
    supplierRatings.value = ratings;
    const map: Record<string, CaseDecisionAnalytics> = {};
    for (const c of analytics.cases) {
      map[c.applicationId] = c;
    }
    analyticsMap.value = map;

    if (props.initialAppId && appList.some((a) => a.id === props.initialAppId)) {
      selectedAppId.value = props.initialAppId;
    } else if (!selectedAppId.value && appList.length) {
      selectedAppId.value = appList[0].id;
    }
    syncOverrideForm();
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

async function scrollToBottom() {
  await nextTick();
  if (threadEl.value) {
    threadEl.value.scrollTop = threadEl.value.scrollHeight;
  }
}

async function sendMessage(text: string) {
  const trimmed = text.trim();
  if (!trimmed || !selectedAppId.value || sending.value) return;

  const appId = selectedAppId.value;
  const history = threads[appId] ?? [];
  const nextHistory: DecisionChatMessage[] = [
    ...history,
    { role: 'user', content: trimmed, at: new Date().toISOString() }
  ];
  threads[appId] = nextHistory;
  draftInput.value = '';
  error.value = '';
  sending.value = true;
  await scrollToBottom();

  try {
    const result = await sendDostDecisionChat({
      applicationId: appId,
      messages: nextHistory.map(({ role, content }) => ({ role, content }))
    });
    threads[appId] = [
      ...nextHistory,
      { role: 'assistant', content: result.reply, at: new Date().toISOString() }
    ];
    lastMode.value = result.mode;
    lastCitations.value = result.citations ?? [];
    if (result.suggestedQuestions?.length) {
      suggestedPrompts.value = result.suggestedQuestions;
    }
    if (result.caseAnalytics) {
      analyticsMap.value = { ...analyticsMap.value, [appId]: result.caseAnalytics };
    }
    await scrollToBottom();
  } catch (e) {
    error.value = asError(e);
  } finally {
    sending.value = false;
  }
}

function submitTyped() {
  void sendMessage(draftInput.value);
}

async function saveOverride() {
  if (!selectedAppId.value || !overrideDraft.reason || savingOverride.value) return;
  savingOverride.value = true;
  error.value = '';
  notice.value = '';
  try {
    const updated = await overrideApplicationClassification(selectedAppId.value, {
      businessSector: overrideDraft.businessSector,
      primaryDomain: overrideDraft.primaryDomain,
      interventionType: overrideDraft.interventionType,
      referralTier: overrideDraft.referralTier,
      observedGap: overrideDraft.observedGap,
      reason: overrideDraft.reason
    });
    apps.value = apps.value.map((a) => (a.id === updated.id ? updated : a));
    const refreshed = await getGrantDecisionAnalytics();
    const map: Record<string, CaseDecisionAnalytics> = {};
    for (const c of refreshed.cases) map[c.applicationId] = c;
    analyticsMap.value = map;
    overrideDraft.reason = '';
    notice.value = `Saved staff classification override for ${updated.businessName}.`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    savingOverride.value = false;
  }
}

async function submitSupplierRating() {
  if (!ratingDraft.leadId || !ratingDraft.note || savingRating.value) return;
  savingRating.value = true;
  error.value = '';
  notice.value = '';
  try {
    const saved = await saveVerifiedSupplierRating(ratingDraft.leadId, {
      rating: ratingDraft.rating,
      note: ratingDraft.note
    });
    supplierRatings.value = { ...supplierRatings.value, [saved.leadId]: saved };
    ratingDraft.note = '';
    notice.value = `Saved verified ${saved.rating}/5 rating for ${saved.leadId}.`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    savingRating.value = false;
  }
}

onMounted(loadData);
</script>

<style scoped src="./panel.css"></style>
<style scoped>
.chatbot-layout {
  display: grid;
  grid-template-columns: minmax(290px, 0.95fr) minmax(0, 1.35fr);
  gap: 16px;
  align-items: start;
}
@media (max-width: 980px) {
  .chatbot-layout {
    grid-template-columns: 1fr;
  }
}
.case-rail {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.rail-block {
  display: grid;
  gap: 10px;
  min-width: 0;
}
.block-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.block-head h4 {
  margin: 0;
  font-size: var(--mp-text-body);
  color: var(--mp-ink);
}
.small-copy {
  margin: 0;
  font-size: var(--mp-text-sm);
  line-height: 1.45;
}
.field-label {
  display: grid;
  gap: 6px;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  color: var(--mp-ink);
}
.case-select {
  width: 100%;
  min-height: 42px;
  padding: 8px 10px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font-size: var(--mp-text-sm);
}
.dim-list {
  display: grid;
  gap: 8px;
}
.dim-card {
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  padding: 10px 12px;
}
.dim-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  list-style: none;
}
.dim-head strong {
  display: block;
  font-size: var(--mp-text-sm);
  color: var(--mp-ink);
}
.dim-head small {
  display: block;
  color: var(--mp-muted);
  font-size: 0.8rem;
  margin-top: 2px;
}
.check-list {
  margin: 8px 0 0;
  padding-left: 16px;
  display: grid;
  gap: 5px;
  font-size: 0.82rem;
}
.chk-pass { color: var(--mp-ok-ink); }
.chk-warn { color: var(--mp-warn-ink); }
.chk-missing { color: var(--mp-danger-ink); }

.class-facts {
  margin: 0;
  display: grid;
  gap: 6px;
  font-size: var(--mp-text-sm);
}
.class-facts dt {
  color: var(--mp-muted);
  font-size: 0.8rem;
}
.class-facts dd {
  margin: 1px 0 0;
  font-weight: 600;
  color: var(--mp-ink);
}
.override-stamp {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-ok-bg);
  color: var(--mp-ok-ink);
  font-size: 0.82rem;
}
.override-drawer summary {
  cursor: pointer;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  color: var(--mp-accent);
}
.override-form {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}
.override-form label {
  display: grid;
  gap: 4px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--mp-ink);
}
.override-form select,
.override-form input,
.override-form textarea {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: var(--mp-text-sm);
}
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: var(--mp-radius-sm);
  font-size: 0.8rem;
  font-weight: 700;
  flex-shrink: 0;
}
.tone-ok {
  background: var(--mp-ok-bg);
  color: var(--mp-ok-ink);
}
.tone-warn {
  background: var(--mp-warn-bg);
  color: var(--mp-warn-ink);
}
.prompt-drawer summary {
  cursor: pointer;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  color: var(--mp-accent);
  margin-bottom: 6px;
}
.bubble-rich {
  display: grid;
  gap: 8px;
  font-size: var(--mp-text-sm);
  line-height: 1.55;
  word-break: break-word;
}
.md-heading {
  margin: 4px 0 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--mp-ink);
}
.md-para {
  margin: 0;
}
.md-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 4px;
}
.bubble-rich code {
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--mp-surface-subtle);
  font-size: 0.82em;
}
.send-btn {
  min-height: 46px;
  padding: 0 20px;
  border: 0;
  border-radius: var(--mp-radius-md);
  background: var(--mp-accent);
  color: #ffffff;
  font: inherit;
  font-size: var(--mp-text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.send-btn:hover:not(:disabled) {
  background: var(--mp-accent-strong, #0d5bb5);
}
.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.proof-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 5px;
  font-size: var(--mp-text-sm);
}
.proof-list a {
  color: var(--mp-accent);
  font-weight: 600;
}

.chat-stage {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.chat-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--mp-border);
}
.chat-head h3 {
  margin: 0 0 4px;
  font-size: var(--mp-text-heading);
  color: var(--mp-ink);
}
.prompt-chips {
  display: grid;
  gap: 6px;
}
.prompt-chip {
  text-align: left;
  padding: 9px 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  color: var(--mp-ink);
  font-size: 0.84rem;
  line-height: 1.4;
  cursor: pointer;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.prompt-chip:hover:not(:disabled) {
  background: var(--mp-accent-soft);
  border-color: var(--mp-accent);
}
.prompt-chip:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.chat-thread {
  min-height: 340px;
  max-height: 580px;
  overflow-y: auto;
  padding: 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface-subtle);
  display: grid;
  align-content: start;
  gap: 10px;
}
.chat-empty {
  padding: 20px 10px;
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  display: grid;
  gap: 6px;
}
.chat-empty strong {
  color: var(--mp-ink);
}
.chat-bubble {
  padding: 11px 14px;
  border-radius: var(--mp-radius-md);
  display: grid;
  gap: 5px;
  max-width: 92%;
  min-width: 0;
}
.bubble-user {
  justify-self: end;
  background: var(--mp-accent);
  color: #ffffff;
}
.bubble-ai {
  justify-self: start;
  background: var(--mp-surface);
  border: 1px solid var(--mp-border);
  color: var(--mp-ink);
}
.bubble-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.78rem;
  opacity: 0.85;
}
.bubble-text {
  font-size: var(--mp-text-sm);
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
.bubble-pending {
  font-size: var(--mp-text-sm);
  color: var(--mp-muted);
}
.citation-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
}
.cite-label {
  font-weight: 700;
  color: var(--mp-muted);
}
.cite-tag,
.cite-link {
  padding: 3px 8px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  color: var(--mp-ink);
  text-decoration: none;
}
.cite-link {
  color: var(--mp-accent);
  font-weight: 600;
}
.chat-composer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  align-items: end;
}
.chat-composer textarea {
  width: 100%;
  min-height: 52px;
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font-size: var(--mp-text-sm);
  resize: vertical;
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
</style>
