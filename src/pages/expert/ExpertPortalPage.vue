<template>
  <ion-page>
    <workspace-header title="Expert workspace"><template #actions><sign-out-button /></template></workspace-header>
    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro"><h1>My assigned cases</h1><p>Review MSME referrals and record your progress.</p></header>
        <div class="expert-tools">
          <ion-button fill="outline" @click="load" :disabled="loading">Refresh cases</ion-button>
          <ion-button fill="clear" router-link="/assistant">Assistant</ion-button>
          <ion-button fill="clear" router-link="/directory">Directory</ion-button>
        </div>

        <div v-if="error" class="mp-error-box">
          <p class="mp-feedback" role="alert">{{ error }}</p>
          <ion-button fill="outline" @click="load">Try again</ion-button>
        </div>
        <p v-if="savedMsg" class="mp-banner-ok" role="status">{{ savedMsg }}</p>
        <workspace-skeleton v-if="loading && !cases.length" label="Loading assigned cases" :cards="2" />
        <div v-else-if="!error && !cases.length" class="mp-detail">No cases are currently assigned to your account.</div>
        <article v-for="item in editableCases" :key="item.id" class="mp-detail case">
          <header>
            <div>
              <h2>{{ item.title }}</h2>
              <p>{{ item.businessName }} · {{ item.category }}</p>
            </div>
            <ion-badge :color="item.status === 'resolved' ? 'success' : item.status === 'pending' ? 'warning' : 'primary'">{{ statusLabels[item.status] }}</ion-badge>
          </header>
          <p>{{ item.description }}</p>
          <div class="case-update">
            <ion-item><ion-select label="Case status" label-placement="stacked" v-model="edits[item.id!].status">
              <ion-select-option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</ion-select-option>
            </ion-select></ion-item>
            <ion-item><ion-textarea label="Expert notes" label-placement="stacked" v-model="edits[item.id!].notes" :auto-grow="true" /></ion-item>
            <div class="case-footer">
              <small>Last updated {{ formatDate(item.updatedAt) }}</small>
              <ion-button :disabled="Boolean(savingId)" @click="save(item.id!)">{{ savingId === item.id ? 'Saving…' : 'Save update' }}</ion-button>
            </div>
          </div>
        </article>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { IonBadge, IonButton, IonContent, IonItem, IonPage, IonSelect, IonSelectOption, IonTextarea } from '@ionic/vue';
import SignOutButton from '@/components/SignOutButton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { asError, getExpertCases, updateExpertCase } from '@/services/workspaceService';
import type { ExpertCase } from '@/types/workspace';

const statusLabels = { pending: 'Pending', 'in-progress': 'In progress', resolved: 'Resolved' };
const cases = ref<ExpertCase[]>([]);
const edits = reactive<Record<string, { status: ExpertCase['status']; notes: string }>>({});
const loading = ref(false);
const savingId = ref('');
const error = ref('');
const savedMsg = ref('');
const editableCases = computed(() => cases.value.filter((item) => item.id && edits[item.id]));

const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });

function formatDate(value: unknown) {
  let date: Date | null = null;
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    date = value.toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (Number.isFinite(parsed.getTime())) date = parsed;
  }
  return date instanceof Date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : '—';
}

async function load() {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    cases.value = await getExpertCases();
    for (const item of cases.value) {
      if (item.id) edits[item.id] = { status: item.status, notes: item.notes || '' };
    }
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

async function save(id: string) {
  if (savingId.value || loading.value) return;
  savingId.value = id;
  error.value = '';
  savedMsg.value = '';
  try {
    await updateExpertCase(id, edits[id].status, edits[id].notes);
    await load();
    savedMsg.value = 'Case update saved.';
  } catch (e) {
    error.value = asError(e);
  } finally {
    savingId.value = '';
  }
}

onMounted(load);
</script>

<style scoped>
.content { max-width: 940px; margin-inline: auto; }
.expert-tools, .case-footer, .case header { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.expert-tools { margin-bottom: 14px; }
.case { margin-bottom: 14px; }
.case header, .case-footer { justify-content: space-between; }
.case h2 { margin: 0 0 4px; font-size: var(--mp-text-heading); }
.case p, .case-footer small { color: var(--mp-muted); font-size: var(--mp-text-body); }
.case-footer small { font-size: var(--mp-text-sm); }
.case header p { margin: 0; }
.case-update { border-top: 1px solid var(--mp-border); margin-top: 14px; padding-top: 10px; }
.case-update ion-item { --padding-start: 0; }
.case-footer { padding-top: 10px; }
</style>
