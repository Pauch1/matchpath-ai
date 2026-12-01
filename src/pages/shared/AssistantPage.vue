<template>
  <ion-page>
    <workspace-header title="Technical assistant" :back-href="backHref" :show-msme-nav="isMsme" />

    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro"><h1>Ask about technologies and programs</h1>
        <p>Search approved DOST references. When AI is available, it uses your question and the matching excerpts to draft an answer.</p></header>

        <section class="mp-detail question-card" aria-label="Ask a question">
          <div v-if="!isStaff" class="starter-chips" aria-label="Example questions">
            <button
              v-for="sample in starterQuestions"
              :key="sample"
              type="button"
              class="starter-chip"
              @click="question = sample"
            >
              {{ sample }}
            </button>
          </div>
          <ion-item>
            <ion-textarea v-model="question" label="Your question" label-placement="stacked" :auto-grow="true" :maxlength="600"
              placeholder="e.g. What support is available for upgrading food processing equipment?" />
          </ion-item>
          <ion-button :disabled="asking || question.trim().length < 3" @click="ask">{{ asking ? 'Searching references…' : 'Ask' }}</ion-button>
        </section>
        <div v-if="error" class="mp-error-box">
          <p class="mp-feedback" role="alert">{{ error }}</p>
          <ion-button v-if="question.trim().length >= 3" fill="outline" @click="ask">Try again</ion-button>
        </div>
        <workspace-skeleton v-if="asking" label="Searching approved references" :cards="1" />

        <ion-card v-if="result && !asking" aria-live="polite">
          <ion-card-header>
            <ion-card-title>Answer</ion-card-title>
            <ion-badge :color="result.grounded ? 'success' : 'warning'">{{ result.mode === 'deepseek' ? 'AI · cited answer' : result.grounded ? 'Reference excerpts' : 'No matching reference' }}</ion-badge>
          </ion-card-header>
          <ion-card-content>
            <section class="asked-question" aria-label="Question asked"><h2>Question asked</h2><p>{{ askedQuestion }}</p></section>
            <p class="answer">{{ result.answer }}</p>
            <section class="source-list" aria-label="Available references">
              <h2>Available references</h2>
              <ol v-if="result.sources.length"><li v-for="(s, i) in result.sources" :key="i">
                <details><summary>{{ s.title }} <span v-if="s.source">· {{ s.source }}</span></summary><p v-if="s.excerpt">{{ s.excerpt }}</p></details>
              </li></ol>
              <p v-else>No approved reference matched this question.</p>
            </section>
            <ion-button router-link="/directory" fill="outline">Browse experts and programs</ion-button>
            <p class="disclaimer">This is guidance only. Confirm details with your DOST Provincial Office or a qualified expert.</p>
          </ion-card-content>
        </ion-card>

        <!-- Staff: maintain the knowledge base -->
        <ion-card v-if="isStaff">
          <ion-card-header>
            <ion-card-title>Approved references ({{ docCount }})</ion-card-title>
            <ion-card-subtitle>Add text from approved DOST documents. Separate topics with a blank line for better retrieval.</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ion-item><ion-input label="Title" label-placement="stacked" v-model="doc.title" /></ion-item>
            <ion-item><ion-input label="Source (document name, year, office)" label-placement="stacked" v-model="doc.source" /></ion-item>
            <ion-item><ion-textarea label="Content" label-placement="stacked" :auto-grow="true" :rows="6" v-model="doc.content" /></ion-item>
            <ion-button :disabled="saving || !doc.title.trim() || !doc.source.trim() || doc.content.trim().length < 20" @click="saveDoc">{{ saving ? 'Saving…' : 'Add reference' }}</ion-button>
            <ion-text color="success" v-if="saved"><p>{{ saved }}</p></ion-text>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { onMounted, reactive, ref } from 'vue';
import {
  IonPage, IonContent, IonItem, IonTextarea,
  IonInput, IonButton, IonText, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonBadge
} from '@ionic/vue';
import { getCurrentProfile } from '@/services/authService';
import { addKnowledge, askAssistant, listKnowledge } from '@/services/knowledgeService';
import { asError } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { AssistantAnswer } from '@/types/workspace';

const question = ref('');
const askedQuestion = ref('');
const asking = ref(false);
const result = ref<AssistantAnswer | null>(null);
const error = ref('');
const isStaff = ref(false);
const isMsme = ref(false);
const backHref = ref('/home');
const starterQuestions = [
  'How do I qualify for DOST SETUP equipment support?',
  'What should I check before buying a food cabinet dryer?',
  'Who can help test moisture and shelf life in MIMAROPA?'
];
const docCount = ref(0);
const saving = ref(false);
const saved = ref('');
const doc = reactive({ title: '', source: '', content: '' });

async function ask() {
  if (asking.value) return;
  const submitted = question.value.trim();
  if (submitted.length < 3) return;
  asking.value = true;
  error.value = '';
  result.value = null;
  try {
    result.value = await askAssistant(submitted);
    askedQuestion.value = submitted;
  } catch (e) {
    error.value = asError(e);
  } finally {
    asking.value = false;
  }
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
.content { max-width: 820px; margin: 20px auto; }
.content > p { color: var(--mp-muted); }
ion-card { margin: 18px 0; }
.answer { white-space: pre-wrap; color: var(--mp-ink) !important; font-size: var(--mp-text-body); line-height: 1.6; }
.disclaimer { font-size: var(--mp-text-sm); color: var(--mp-muted); }
.question-card ion-item { --padding-start: 0; }
.starter-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
.starter-chip { border: 1px solid var(--mp-border); background: var(--mp-glass-strong); color: var(--mp-ink); border-radius: var(--mp-radius-md); padding: 8px 12px; min-height: 36px; font: inherit; font-size: var(--mp-text-sm); text-align: left; cursor: pointer; backdrop-filter: blur(8px); transition: border-color 180ms var(--mp-ease), background-color 180ms var(--mp-ease); }
.starter-chip:hover { border-color: var(--mp-accent); background: var(--mp-accent-soft); }
.asked-question { margin-bottom: 14px; }
.asked-question h2 { font-size: var(--mp-text-heading); }
.source-list { margin-block: 16px; border-top: 1px solid var(--mp-border); }
.source-list h2 { margin-top: 12px; font-size: var(--mp-text-heading); }
.source-list summary { cursor: pointer; padding-block: 6px; font-weight: 600; font-size: var(--mp-text-body); }
.source-list li + li { margin-top: 5px; }
ion-card-header ion-badge { align-self: flex-start; margin-top: 8px; }
@media (prefers-reduced-motion: reduce) {
  .starter-chip { transition: none; }
}
</style>
