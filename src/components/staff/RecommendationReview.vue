<template>
  <div class="panel">
    <div class="bar">
      <div class="row">
        <button v-for="f in filters" :key="f.value" class="btn" :class="{ ghost: filter !== f.value }" :aria-pressed="filter === f.value" @click="filter = f.value">{{ f.label }} ({{ count(f.value) }})</button>
      </div>
    </div>
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <p v-if="msg" role="status" class="okmsg">{{ msg }}</p>
    <workspace-skeleton v-if="loading" label="Loading recommendations" :cards="2" />
    <div v-else-if="!visible.length" class="empty card">Nothing in this list.</div>

    <div v-for="r in visible" :key="r.id" class="card">
      <div class="row" style="justify-content: space-between">
        <h4>{{ r.title }}</h4>
        <span class="chip" :class="r.reviewStatus === 'approved' ? 'green' : r.reviewStatus === 'rejected' ? 'red' : 'amber'">{{ r.reviewStatus ?? 'pending' }}</span>
      </div>
      <p class="muted">{{ names[r.assessmentId] || 'Business' }} · {{ r.category }} · Fit {{ r.fitScore ?? '—' }}/100 · {{ r.priority }} priority · {{ r.estimatedCost }}</p>
      <p>{{ r.description }}</p>
      <p class="muted"><b>Why:</b> {{ r.reasons.join(' ') }}</p>
      <p v-if="r.feasibility?.warnings?.length" class="muted"><b>Cautions:</b> {{ r.feasibility.warnings.join(' ') }}</p>
      <label>Review note (shown to the MSME)
        <textarea aria-label="Review notes" v-model="notes[r.id!]" rows="2" placeholder="Optional guidance, conditions or reasons" />
      </label>
      <div class="row" style="margin-top: 10px">
        <button class="btn ok" :disabled="Boolean(busy)" @click="decide(r, 'approved')">Approve</button>
        <button class="btn no" :disabled="Boolean(busy)" @click="decide(r, 'rejected')">Not recommended</button>
        <button v-if="r.reviewStatus && r.reviewStatus !== 'pending'" class="btn ghost" :disabled="Boolean(busy)" @click="decide(r, 'pending')">Reset to pending</button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { listAssessments, listRecommendations, reviewRecommendation } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { ReviewStatus, TechnologyRecommendation } from '@/types/workspace';

const rows = ref<TechnologyRecommendation[]>([]);
const names = reactive<Record<string, string>>({});
const notes = reactive<Record<string, string>>({});
const filter = ref<ReviewStatus | 'all'>('pending');
const loading = ref(true); const busy = ref(''); const error = ref(''); const msg = ref('');
const filters = [
  { value: 'pending' as const, label: 'Pending' }, { value: 'approved' as const, label: 'Approved' },
  { value: 'rejected' as const, label: 'Not recommended' }, { value: 'all' as const, label: 'All' }
];
const status = (r: TechnologyRecommendation) => r.reviewStatus ?? 'pending';
const count = (f: ReviewStatus | 'all') => rows.value.filter((r) => f === 'all' || status(r) === f).length;
const visible = computed(() => rows.value.filter((r) => filter.value === 'all' || status(r) === filter.value));

async function load() {
  try {
    const [recs, assessments] = await Promise.all([listRecommendations(), listAssessments()]);
    assessments.forEach((a) => (names[a.id!] = a.businessName));
    rows.value = recs;
    recs.forEach((r) => (notes[r.id!] = r.reviewNote ?? ''));
  } catch (e) { error.value = asError(e); } finally { loading.value = false; }
}
async function decide(r: TechnologyRecommendation, s: ReviewStatus) {
  if (busy.value || !r.id) return;
  busy.value = r.id!; error.value = ''; msg.value = '';
  try {
    await reviewRecommendation(r.id!, s, notes[r.id!] ?? '');
    r.reviewStatus = s; r.reviewNote = notes[r.id!];
    msg.value = `“${r.title}” marked ${s}.`;
  } catch (e) { error.value = asError(e); } finally { busy.value = ''; }
}
onMounted(load);
</script>
<style scoped src="./panel.css"></style>
