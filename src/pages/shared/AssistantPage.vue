<template>
  <ion-page>
    <workspace-header title="Chatbot" :back-href="backHref" :show-msme-nav="isMsme" />

    <ion-content class="ion-padding">
      <div class="chat-shell">
        <!-- Left Rail: Context, DOST Routing & Cited References -->
        <aside class="context-rail" aria-label="DOST guidance and references">
          <section class="mp-detail rail-card">
            <h1 class="rail-title">Ask about technologies and programs</h1>
            <p class="rail-copy">
              Chat with MatchPath AI grounded in approved DOST references. Every reply suggests the matching DOST unit and cites supporting excerpts.
            </p>
          </section>

          <section v-if="latestResult?.routing" class="mp-detail rail-card routing-card" aria-label="Recommended DOST department">
            <div class="routing-head">
              <strong>Recommended DOST Department</strong>
              <span class="mp-pill">{{ latestResult.routing.category }}</span>
            </div>
            <p class="routing-office">{{ latestResult.routing.targetOffice }}</p>
            <p class="routing-fee">{{ latestResult.routing.serviceFeeNote }}</p>
            <router-link :to="latestResult.routing.actionRoute" class="routing-link">
              {{ latestResult.routing.actionLabel }}
            </router-link>
          </section>

          <section class="mp-detail rail-card source-list" role="region" aria-label="Available references">
            <div class="routing-head">
              <h2>Available references</h2>
              <span v-if="latestResult" class="mp-pill" :class="latestResult.grounded ? 'ok' : 'warn'">
                {{ latestResult.sources.length }} cited
              </span>
            </div>
            <ol v-if="latestResult?.sources.length" class="ref-list">
              <li v-for="(s, i) in latestResult.sources" :key="i">
                <details>
                  <summary>{{ s.title }} <span v-if="s.source">· {{ s.source }}</span></summary>
                  <p v-if="s.excerpt">{{ s.excerpt }}</p>
                </details>
              </li>
            </ol>
            <p v-else-if="latestResult" class="rail-copy">No approved reference matched this question.</p>
            <p v-else class="rail-copy">Ask a question in the chat to see grounded DOST policy excerpts here.</p>

            <ion-button router-link="/directory" fill="outline" size="small">Browse experts and programs</ion-button>
            <p class="disclaimer">Guidance only — confirm eligibility and terms with your DOST Provincial Office or a qualified expert.</p>
          </section>

          <!-- Staff-only Knowledge Base editor -->
          <details v-if="isStaff" class="mp-detail rail-card kb-drawer">
            <summary>Manage approved references ({{ docCount }})</summary>
            <div class="kb-form">
              <label>
                Title
                <input v-model="doc.title" type="text" maxlength="160" />
              </label>
              <label>
                Source (document name, year, office)
                <input v-model="doc.source" type="text" maxlength="160" />
              </label>
              <label>
                Content
                <textarea v-model="doc.content" rows="5" />
              </label>
              <button
                type="button"
                class="send-btn"
                :disabled="saving || !doc.title.trim() || !doc.source.trim() || doc.content.trim().length < 20"
                @click="saveDoc"
              >
                {{ saving ? 'Saving…' : 'Add reference' }}
              </button>
              <p v-if="saved" class="saved-ok" role="status">{{ saved }}</p>
            </div>
          </details>
        </aside>

        <!-- Right Stage: Interactive Side Chatbot -->
        <section class="mp-detail chat-stage" aria-label="MatchPath AI Chatbot">
          <header class="chat-head">
            <div>
              <h2>MatchPath AI Chatbot</h2>
              <p class="rail-copy">Ask about SETUP 4.0 equipment assistance, RSTL lab testing, packaging, or IP/R&amp;D referrals.</p>
            </div>
            <span v-if="latestResult" class="mp-pill" :class="latestResult.grounded ? 'ok' : 'warn'">
              {{ latestResult.mode === 'deepseek' ? 'AI · cited answer' : latestResult.grounded ? 'Reference excerpts' : 'No matching reference' }}
            </span>
          </header>

          <details v-if="!isStaff" class="prompt-drawer" :open="!messages.length">
            <summary>Quick questions ({{ starterQuestions.length }})</summary>
            <div class="starter-chips" aria-label="Example questions">
              <button
                v-for="sample in starterQuestions"
                :key="sample"
                type="button"
                class="starter-chip"
                :disabled="asking"
                @click="sendPrompt(sample)"
              >
                {{ sample }}
              </button>
            </div>
          </details>

          <p v-if="error" class="mp-feedback" role="alert">{{ error }}</p>

          <div ref="threadEl" class="chat-thread" role="log" aria-live="polite">
            <div v-if="!messages.length" class="chat-empty">
              <strong>Start chatting with MatchPath AI</strong>
              <p>Pick a quick question above or type your own question below to get DOST-grounded guidance.</p>
            </div>

            <article
              v-for="(turn, idx) in messages"
              :key="idx"
              class="chat-bubble"
              :class="turn.role === 'user' ? 'bubble-user' : 'bubble-ai'"
              :role="turn.role === 'user' && idx === lastUserIndex ? 'region' : undefined"
              :aria-label="turn.role === 'user' && idx === lastUserIndex ? 'Question asked' : undefined"
            >
              <div class="bubble-meta">
                <strong>{{ turn.role === 'user' ? 'You' : 'MatchPath AI' }}</strong>
                <small>{{ formatTime(turn.at) }}</small>
              </div>
              <div v-if="turn.role === 'user'" class="bubble-text">{{ turn.content }}</div>
              <div v-else class="bubble-rich">
                <template v-for="(block, bIdx) in parseChatBlocks(turn.content)" :key="bIdx">
                  <h3 v-if="block.type === 'heading'" class="md-heading">
                    <template v-for="(seg, sIdx) in block.spans" :key="sIdx">
                      <strong v-if="seg.bold">{{ seg.text }}</strong>
                      <em v-else-if="seg.italic">{{ seg.text }}</em>
                      <code v-else-if="seg.code">{{ seg.text }}</code>
                      <template v-else>{{ seg.text }}</template>
                    </template>
                  </h3>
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

            <div v-if="asking" class="chat-bubble bubble-ai bubble-pending">
              <strong>MatchPath AI</strong>
              <span>Searching approved DOST references…</span>
            </div>
          </div>

          <form class="chat-composer" @submit.prevent="ask">
            <label for="msme-chat-input" class="sr-only">Your question</label>
            <textarea
              id="msme-chat-input"
              v-model="question"
              rows="2"
              maxlength="600"
              placeholder="e.g. What support is available for upgrading food processing equipment?"
              :disabled="asking"
              @keydown.enter.exact.prevent="ask"
            />
            <button type="submit" class="send-btn" :disabled="asking || question.trim().length < 3">
              {{ asking ? 'Searching…' : 'Ask' }}
            </button>
          </form>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage } from '@ionic/vue';
import { computed, nextTick, onMounted, reactive, ref } from 'vue';

import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { getCurrentProfile } from '@/services/authService';
import { addKnowledge, askAssistant, listKnowledge } from '@/services/knowledgeService';
import { asError } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { AssistantAnswer } from '@/types/workspace';

type ChatTurn = { role: 'user' | 'assistant'; content: string; at: string };
type InlineSpan = { text: string; bold?: boolean; italic?: boolean; code?: boolean };
type RichBlock =
  | { type: 'heading'; spans: InlineSpan[] }
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'list'; items: InlineSpan[][] };

const question = ref('');
const asking = ref(false);
const latestResult = ref<AssistantAnswer | null>(null);
const messages = ref<ChatTurn[]>([]);
const threadEl = ref<HTMLElement | null>(null);
const error = ref('');
const isStaff = ref(false);
const isMsme = ref(false);
const backHref = ref('/home');
const starterQuestions = [
  'How do I qualify for DOST SETUP equipment support?',
  'Can DOST test pH level and shelf life for my food product?',
  'How do I inquire about IP patenting or research grants?'
];
const docCount = ref(0);
const saving = ref(false);
const saved = ref('');
const doc = reactive({ title: '', source: '', content: '' });

const lastUserIndex = computed(() => {
  for (let i = messages.value.length - 1; i >= 0; i -= 1) {
    if (messages.value[i].role === 'user') return i;
  }
  return -1;
});

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

function parseInlineSpans(line: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) spans.push({ text: line.slice(lastIndex, match.index) });
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) spans.push({ text: token.slice(2, -2), bold: true });
    else if (token.startsWith('`') && token.endsWith('`')) spans.push({ text: token.slice(1, -1), code: true });
    else if (token.startsWith('*') && token.endsWith('*')) spans.push({ text: token.slice(1, -1), italic: true });
    else spans.push({ text: token });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) spans.push({ text: line.slice(lastIndex) });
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
    if (!trimmed) {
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
    flushList();
    blocks.push({ type: 'paragraph', spans: parseInlineSpans(trimmed) });
  }
  flushList();
  return blocks;
}

async function scrollToBottom() {
  await nextTick();
  if (threadEl.value) {
    threadEl.value.scrollTop = threadEl.value.scrollHeight;
  }
}

async function submitQuestion(rawText: string) {
  const submitted = rawText.trim();
  if (asking.value || submitted.length < 3) return;
  asking.value = true;
  error.value = '';
  question.value = '';
  messages.value = [...messages.value, { role: 'user', content: submitted, at: new Date().toISOString() }];
  await scrollToBottom();

  try {
    const response = await askAssistant(submitted);
    latestResult.value = response;
    messages.value = [
      ...messages.value,
      { role: 'assistant', content: response.answer, at: new Date().toISOString() }
    ];
    await scrollToBottom();
  } catch (e) {
    error.value = asError(e);
  } finally {
    asking.value = false;
  }
}

function ask() {
  void submitQuestion(question.value);
}

function sendPrompt(prompt: string) {
  void submitQuestion(prompt);
}

async function saveDoc() {
  saving.value = true;
  saved.value = '';
  error.value = '';
  try {
    await addKnowledge({ title: doc.title.trim(), source: doc.source.trim(), content: doc.content.trim() });
    Object.assign(doc, { title: '', source: '', content: '' });
    docCount.value = (await listKnowledge()).length;
    saved.value = 'Reference added.';
  } catch (e) {
    error.value = asError(e);
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  try {
    const p = await getCurrentProfile();
    if (p) {
      isStaff.value = p.role === 'admin' || p.role === 'dost';
      isMsme.value = p.role === 'msme';
      backHref.value = DASHBOARD_ROUTES[p.role];
    }
    if (isStaff.value) docCount.value = (await listKnowledge()).length;
  } catch (e) {
    error.value = asError(e);
  }
});
</script>

<style scoped>
.chat-shell {
  max-width: 1180px;
  margin: 14px auto 28px;
  display: grid;
  grid-template-columns: minmax(280px, 0.88fr) minmax(0, 1.4fr);
  gap: 16px;
  align-items: start;
}
@media (max-width: 900px) {
  .chat-shell {
    grid-template-columns: 1fr;
  }
}
.context-rail {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.rail-card {
  display: grid;
  gap: 10px;
  min-width: 0;
}
.rail-title {
  margin: 0;
  font-size: clamp(1.3rem, 2.6vw, 1.65rem);
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--mp-ink);
}
.rail-copy {
  margin: 0;
  font-size: var(--mp-text-sm);
  color: var(--mp-muted);
  line-height: 1.5;
}
.routing-card {
  background: var(--mp-glass-tint);
  border-color: var(--mp-glass-border);
}
.routing-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.routing-head h2 {
  margin: 0;
  font-size: var(--mp-text-body);
  color: var(--mp-ink);
}
.routing-office {
  margin: 0;
  font-weight: 700;
  color: var(--mp-ink);
  font-size: var(--mp-text-body);
}
.routing-fee {
  margin: 0;
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  line-height: 1.45;
}
.routing-link {
  color: var(--mp-accent);
  font-weight: 700;
  font-size: var(--mp-text-sm);
  text-decoration: none;
}
.routing-link:hover {
  text-decoration: underline;
}
.ref-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 6px;
}
.ref-list summary {
  cursor: pointer;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  color: var(--mp-ink);
}
.ref-list p {
  margin: 6px 0 0;
  font-size: var(--mp-text-sm);
  color: var(--mp-muted);
  line-height: 1.5;
}
.disclaimer {
  margin: 0;
  font-size: 0.8rem;
  color: var(--mp-muted);
}

.kb-drawer summary {
  cursor: pointer;
  font-size: var(--mp-text-sm);
  font-weight: 700;
  color: var(--mp-accent);
}
.kb-form {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}
.kb-form label {
  display: grid;
  gap: 4px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--mp-ink);
}
.kb-form input,
.kb-form textarea {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: var(--mp-text-sm);
}
.saved-ok {
  margin: 0;
  color: var(--mp-ok-ink);
  font-size: var(--mp-text-sm);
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
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--mp-border);
}
.chat-head h2 {
  margin: 0 0 3px;
  font-size: var(--mp-text-heading);
  color: var(--mp-ink);
}
.prompt-drawer summary {
  cursor: pointer;
  font-size: var(--mp-text-sm);
  font-weight: 600;
  color: var(--mp-accent);
  margin-bottom: 6px;
}
.starter-chips {
  display: grid;
  gap: 6px;
}
.starter-chip {
  text-align: left;
  padding: 9px 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  color: var(--mp-ink);
  font: inherit;
  font-size: var(--mp-text-sm);
  line-height: 1.4;
  cursor: pointer;
  transition: border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.starter-chip:hover:not(:disabled) {
  border-color: var(--mp-accent);
  background: var(--mp-accent-soft);
}
.chat-thread {
  min-height: 340px;
  max-height: 560px;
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
  padding: 20px 8px;
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
  display: grid;
  gap: 4px;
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
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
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
.bubble-pending {
  font-size: var(--mp-text-sm);
  color: var(--mp-muted);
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
  font: inherit;
  font-size: var(--mp-text-sm);
  resize: vertical;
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
.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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
@media (prefers-reduced-motion: reduce) {
  .starter-chip,
  .send-btn {
    transition: none;
  }
}
</style>
