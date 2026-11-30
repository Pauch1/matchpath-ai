<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="backHref" /></ion-buttons>
        <ion-title>Technical Assistant</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="content">
        <h1>Ask about technologies and programs</h1>
        <p>Answers come only from approved DOST references. If nothing relevant is found, the assistant says so instead of guessing.</p>

        <ion-item>
          <ion-textarea v-model="question" label="Your question" label-placement="stacked" :auto-grow="true"
            placeholder="e.g. What support is available for upgrading food processing equipment?" />
        </ion-item>
        <ion-button :disabled="asking || question.trim().length < 3" @click="ask">{{ asking ? 'Searching references…' : 'Ask' }}</ion-button>
        <ion-text color="danger" v-if="error"><p>{{ error }}</p></ion-text>

        <ion-card v-if="result">
          <ion-card-header>
            <ion-badge :color="result.grounded ? 'success' : 'warning'">{{ result.grounded ? 'Based on approved references' : 'No matching reference' }}</ion-badge>
          </ion-card-header>
          <ion-card-content>
            <p class="answer">{{ result.answer }}</p>
            <template v-if="result.sources.length">
              <b>Sources</b>
              <ul><li v-for="(s, i) in result.sources" :key="i"><b>{{ s.title }}</b> — {{ s.source }}</li></ul>
            </template>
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
import { onMounted, reactive, ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonItem, IonTextarea,
  IonInput, IonButton, IonText, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonBadge
} from '@ionic/vue';
import { getCurrentProfile } from '@/services/authService';
import { addKnowledge, askAssistant, listKnowledge } from '@/services/knowledgeService';
import { asError } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { AssistantAnswer } from '@/types/workspace';

const question = ref('');
const asking = ref(false);
const result = ref<AssistantAnswer | null>(null);
const error = ref('');
const isStaff = ref(false);
const backHref = ref('/home');
const docCount = ref(0);
const saving = ref(false);
const saved = ref('');
const doc = reactive({ title: '', source: '', content: '' });

async function ask() {
  asking.value = true;
  error.value = '';
  try {
    result.value = await askAssistant(question.value.trim());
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
      backHref.value = DASHBOARD_ROUTES[p.role];
    }
    docCount.value = (await listKnowledge()).length;
  } catch (e) {
    error.value = asError(e);
  }
});
</script>

<style scoped>
.content { max-width: 820px; margin: 20px auto; }
.content > p { color: var(--ion-color-medium); }
ion-card { margin: 18px 0; }
.answer { white-space: pre-wrap; color: var(--ion-text-color) !important; }
.disclaimer { font-size: 12px; color: var(--ion-color-medium); }
</style>
