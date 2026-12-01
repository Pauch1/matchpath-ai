<template>
  <div class="panel">
    <header class="case-toolbar">
      <p class="muted">Track referrals sent to receiving agencies and their assigned experts.</p>
      <button type="button" class="btn ghost" @click="emit('open-queue')">Check routing in SETUP Approvals</button>
    </header>

    <workspace-skeleton v-if="loading" label="Loading assigned cases" :cards="2" />
    <div v-else-if="error" class="card">
      <p role="alert" class="err">{{ error }}</p>
      <button type="button" class="btn ghost" @click="load">Try again</button>
    </div>
    <p v-else-if="!cases.length" class="empty card">No referrals have been assigned yet.</p>
    <template v-else>
      <label class="status-filter">
        Referral status
        <select v-model="statusFilter">
          <option value="all">All statuses</option>
          <option v-for="(label, status) in statusLabels" :key="status" :value="status">{{ label }}</option>
        </select>
      </label>
      <p v-if="!visibleCases.length" class="empty card">No referrals match this status.</p>
      <article v-for="item in visibleCases" :key="item.id" class="card">
        <div class="row">
          <h4>{{ item.title }}</h4>
          <span class="chip" :class="item.status === 'resolved' ? 'green' : item.status === 'in-progress' ? 'amber' : ''">
            {{ statusLabels[item.status] }}
          </span>
          <span v-if="item.routingSource === 'automatic'" class="chip">Automatically assigned</span>
        </div>
        <p class="muted">{{ item.businessName }} · {{ item.category }}</p>
        <dl class="recipient">
          <template v-if="item.routingAgency">
            <dt>Receiving agency</dt><dd>{{ item.routingAgency }}</dd>
          </template>
          <dt>Assigned expert</dt><dd>{{ expertNames.get(item.expertUid) ?? 'Expert account unavailable' }}</dd>
        </dl>
        <p>{{ item.description }}</p>
        <p v-if="item.notes" class="muted"><b>Expert notes:</b> {{ item.notes }}</p>
      </article>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { listCases, listUsersByRole } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { ExpertCase } from '@/types/workspace';

const emit = defineEmits<{ (event: 'open-queue'): void }>();
const cases = ref<ExpertCase[]>([]);
const expertNames = ref(new Map<string, string>());
const loading = ref(true);
const error = ref('');
const statusFilter = ref<ExpertCase['status'] | 'all'>('all');
const statusLabels: Record<ExpertCase['status'], string> = {
  pending: 'Pending',
  'in-progress': 'In progress',
  resolved: 'Resolved'
};

const visibleCases = computed(() =>
  cases.value.filter((item) => statusFilter.value === 'all' || item.status === statusFilter.value)
);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [records, experts] = await Promise.all([listCases(), listUsersByRole('expert').catch(() => [])]);
    cases.value = records;
    expertNames.value = new Map(experts.map((expert) => [expert.uid, expert.fullName]));
  } catch (err) {
    error.value = asError(err);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped src="./panel.css"></style>
<style scoped>
.case-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.case-toolbar p, article h4 { margin: 0; }
.status-filter { max-width: 250px; }
.recipient { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; }
.recipient dt { color: var(--mp-muted); }
.recipient dd { margin: 0; overflow-wrap: anywhere; }
</style>
