<template>
  <ion-page>
    <workspace-header title="Expert workspace"><template #actions><sign-out-button /></template></workspace-header>
    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro"><h1>My assigned cases</h1><p>Review MSME referrals and record your progress.</p></header>
        <div class="expert-tools">
          <ion-button fill="outline" @click="load" :disabled="loading">Refresh cases</ion-button>
          <ion-button fill="clear" @click="openChatbotDrawer()">Chatbot</ion-button>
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

          <div class="dossier-bar">
            <ion-button
              size="small"
              fill="outline"
              :disabled="loadingContextId === item.id"
              @click="toggleContext(item.id!)"
            >
              {{
                loadingContextId === item.id
                  ? 'Loading case dossier…'
                  : openContextId === item.id
                    ? 'Hide case dossier & evidence'
                    : 'Inspect case dossier & evidence'
              }}
            </ion-button>
          </div>

          <section v-if="openContextId === item.id && contexts[item.id!]" class="dossier-panel" aria-label="MSME case dossier">
            <div v-if="contexts[item.id!].businessProfile" class="dossier-block">
              <h3>MSME profile</h3>
              <p class="dossier-meta">
                <b>{{ contexts[item.id!].businessProfile?.businessName }}</b>
                · {{ contexts[item.id!].businessProfile?.industry || 'Unspecified sector' }}
                <template v-if="contexts[item.id!].businessProfile?.address"> · {{ contexts[item.id!].businessProfile?.address }}</template>
                <template v-if="contexts[item.id!].businessProfile?.employeeCount"> · {{ contexts[item.id!].businessProfile?.employeeCount }} staff</template>
                <template v-if="contexts[item.id!].businessProfile?.yearsOperating"> · {{ contexts[item.id!].businessProfile?.yearsOperating }} yrs operating</template>
              </p>
            </div>

            <div v-if="contexts[item.id!].latestAssessment?.answers.guided" class="dossier-block">
              <h3>Guided assessment answers</h3>
              <assessment-facts :assessment="contexts[item.id!].latestAssessment!.answers.guided!" />
            </div>

            <div v-if="contexts[item.id!].setupApplication" class="dossier-block">
              <h3>DOST SETUP status &amp; canvassing</h3>
              <p class="dossier-meta">
                Stage: <b>{{ stageLabel(contexts[item.id!].setupApplication!.stage) }}</b>
                · Requested iFund: <b>₱{{ contexts[item.id!].setupApplication!.requestedAmount.toLocaleString('en-PH') }}</b>
                <template v-if="contexts[item.id!].setupApplication!.approvedAmount">
                  · Approved: <b>₱{{ contexts[item.id!].setupApplication!.approvedAmount!.toLocaleString('en-PH') }}</b>
                </template>
                <template v-if="contexts[item.id!].setupApplication!.classification">
                  · {{ contexts[item.id!].setupApplication!.classification!.businessSector }} / {{ contexts[item.id!].setupApplication!.classification!.primaryDomain }}
                </template>
              </p>
              <p v-if="contexts[item.id!].setupApplication!.proposalSummary" class="dossier-summary">
                <b>Proposal summary:</b> {{ contexts[item.id!].setupApplication!.proposalSummary }}
              </p>
              <div v-if="contexts[item.id!].setupApplication!.canvassingShortlist.length" class="dossier-list">
                <strong>Pinned supplier leads ({{ contexts[item.id!].setupApplication!.canvassingShortlist.length }})</strong>
                <ul>
                  <li v-for="lead in contexts[item.id!].setupApplication!.canvassingShortlist" :key="lead.id">
                    <b>{{ lead.supplier }} — {{ lead.model }}</b> ({{ lead.base }}) · {{ lead.specs }}
                  </li>
                </ul>
              </div>
              <div v-if="contexts[item.id!].setupApplication!.uploadedDocuments.length" class="dossier-list">
                <strong>Submitted documents &amp; proofs ({{ contexts[item.id!].setupApplication!.uploadedDocuments.length }})</strong>
                <ul>
                  <li v-for="doc in contexts[item.id!].setupApplication!.uploadedDocuments" :key="doc.key">
                    <span>{{ doc.label }} — <b>{{ doc.status }}</b></span>
                    <template v-if="doc.fileUrl">
                      · <a :href="proofHref(doc.fileUrl)" target="_blank" rel="noopener">{{ doc.fileName || 'Open proof' }} ↗</a>
                    </template>
                  </li>
                </ul>
              </div>
            </div>
            <p v-else-if="!contexts[item.id!].latestAssessment" class="dossier-meta">
              No assessment or SETUP application records linked to this case yet.
            </p>
          </section>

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
import AssessmentFacts from '@/components/AssessmentFacts.vue';
import SignOutButton from '@/components/SignOutButton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getSessionToken } from '@/services/apiClient';
import { openChatbotDrawer } from '@/services/chatbotDrawerState';
import { ALL_STAGE_LABELS } from '@/services/dostWorkflow';
import { asError, getExpertCaseContext, getExpertCases, updateExpertCase } from '@/services/workspaceService';
import type { ExpertCase, ExpertCaseContext, SetupStage } from '@/types/workspace';

const statusLabels = { pending: 'Pending', 'in-progress': 'In progress', resolved: 'Resolved' };
const cases = ref<ExpertCase[]>([]);
const edits = reactive<Record<string, { status: ExpertCase['status']; notes: string }>>({});
const contexts = reactive<Record<string, ExpertCaseContext>>({});
const openContextId = ref('');
const loadingContextId = ref('');
const loading = ref(false);
const savingId = ref('');
const error = ref('');
const savedMsg = ref('');
const editableCases = computed(() => cases.value.filter((item) => item.id && edits[item.id]));
const stageLabel = (s: SetupStage) => ALL_STAGE_LABELS[s] || s;

function proofHref(url: string): string {
  const token = getSessionToken();
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

async function toggleContext(caseId: string) {
  if (openContextId.value === caseId) {
    openContextId.value = '';
    return;
  }
  openContextId.value = caseId;
  if (contexts[caseId]) return;
  loadingContextId.value = caseId;
  error.value = '';
  try {
    contexts[caseId] = await getExpertCaseContext(caseId);
  } catch (e) {
    error.value = asError(e);
    openContextId.value = '';
  } finally {
    loadingContextId.value = '';
  }
}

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
.dossier-bar { margin-top: 10px; }
.dossier-panel { margin-top: 12px; padding: 14px 16px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface-subtle); display: grid; gap: 14px; }
.dossier-block { display: grid; gap: 6px; }
.dossier-block h3 { margin: 0; font-size: 0.95rem; color: var(--mp-ink); }
.dossier-meta, .dossier-summary { margin: 0; font-size: var(--mp-text-sm); line-height: 1.5; color: var(--mp-muted); }
.dossier-summary { color: var(--mp-ink); }
.dossier-list { display: grid; gap: 4px; font-size: var(--mp-text-sm); }
.dossier-list ul { margin: 0; padding-left: 18px; display: grid; gap: 4px; }
.dossier-list a { color: var(--mp-accent); font-weight: 600; }
</style>
