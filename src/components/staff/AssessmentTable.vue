<template>
  <div class="panel">
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <workspace-skeleton v-if="loading" label="Loading assessments" :cards="2" />
    <div v-else-if="!rows.length" class="empty card">No assessments have been submitted yet.</div>
    <div v-else class="card scroll">
      <table class="record-table" role="table" aria-label="Assessments">
        <thead role="rowgroup"><tr role="row"><sort-header label="Business" :direction="direction('name')" @sort="select('name')" /><sort-header label="Readiness" :direction="direction('readiness')" @sort="select('readiness', 'descending')" numeric /><th scope="col" role="columnheader" class="numeric">Maturity</th><th scope="col" role="columnheader">Budget</th><th scope="col" role="columnheader">Connectivity</th><th scope="col" role="columnheader">Challenges</th><th scope="col" role="columnheader">Details</th><sort-header label="Submitted" :direction="direction('submitted')" @sort="select('submitted', 'descending')" /></tr></thead>
        <tbody role="rowgroup">
          <tr role="row" v-for="r in sortedRows" :key="r.id">
            <td role="cell"><span class="cell-label" aria-hidden="true">Business</span><span class="cell-text" :title="[r.businessName, r.industry].filter(Boolean).join(' · ')"><b>{{ r.businessName }}</b><span v-if="r.industry" class="muted"> · {{ r.industry }}</span></span></td>
            <td role="cell" class="numeric"><span class="cell-label" aria-hidden="true">Readiness</span><div><span class="chip" :class="r.overallScore >= 70 ? 'green' : r.overallScore >= 40 ? 'amber' : 'red'">{{ r.overallScore }}%</span></div></td>
            <td role="cell" class="numeric"><span class="cell-label" aria-hidden="true">Maturity</span><span class="cell-text">{{ r.answers.digitalMaturity }}/5</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Budget</span><span class="cell-text" :title="String(r.answers.budgetRange)">{{ r.answers.budgetRange }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Connectivity</span><span class="cell-text" :title="String(r.answers.connectivity)">{{ r.answers.connectivity }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Challenges</span><span class="cell-text" :title="String(r.answers.productionChallenges.join(', ') || '—')">{{ r.answers.productionChallenges.join(', ') || '—' }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Details</span>
              <button v-if="r.answers.guided" class="btn ghost" type="button" :aria-expanded="selected?.id === r.id" @click="openDetails(r)">{{ selected?.id === r.id ? 'Close' : 'View' }}</button>
              <span v-else class="muted">—</span>
            </td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Submitted</span><span class="cell-text">{{ recordDate(r.submittedAt) }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
    <section v-if="selected?.answers.guided" class="mp-detail" aria-labelledby="guided-detail-heading">
      <h3 id="guided-detail-heading" ref="detailHeading" tabindex="-1">{{ selected.businessName }} assessment details</h3>
      <assessment-facts :assessment="selected.answers.guided" :budget-label="budgetLabels[selected.answers.budgetRange]" />
    </section>
  </div>
</template>
<script setup lang="ts">
import AssessmentFacts from '@/components/AssessmentFacts.vue';
import SortHeader from './SortHeader.vue';
import { recordDate, recordTime, useRecordSort } from './recordSort';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { computed, nextTick, onMounted, ref } from 'vue';
import { listAssessments } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AssessmentRecord } from '@/types/workspace';
const rows = ref<AssessmentRecord[]>([]); const loading = ref(true); const error = ref('');
const selected = ref<AssessmentRecord | null>(null);
const detailHeading = ref<HTMLHeadingElement | null>(null);
const budgetLabels: Record<string, string> = { low: 'Below ₱10,000', medium: '₱10,000–₱50,000', high: 'Above ₱50,000' };
async function openDetails(row: AssessmentRecord) {
  selected.value = selected.value?.id === row.id ? null : row;
  if (selected.value) {
    await nextTick();
    detailHeading.value?.focus();
  }
}
const { direction, select, sort } = useRecordSort<'name' | 'readiness' | 'submitted'>('submitted', 'descending');
const sortedRows = computed(() => sort(rows.value, (row, key) => {
  if (key === 'submitted') return recordTime(row.submittedAt);
  return key === 'readiness' ? row.overallScore : row.businessName;
}));
onMounted(async () => { try { rows.value = await listAssessments(); } catch (e) { error.value = asError(e); } finally { loading.value = false; } });
</script>
<style scoped src="./panel.css"></style>
