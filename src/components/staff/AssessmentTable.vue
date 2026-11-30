<template>
  <div class="panel">
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <workspace-skeleton v-if="loading" label="Loading assessments" :cards="2" />
    <div v-else-if="!rows.length" class="empty card">No assessments have been submitted yet.</div>
    <div v-else class="card scroll">
      <table class="record-table" role="table" aria-label="Assessments">
        <thead role="rowgroup"><tr role="row"><sort-header label="Business" :direction="direction('name')" @sort="select('name')" /><sort-header label="Readiness" :direction="direction('readiness')" @sort="select('readiness', 'descending')" numeric /><th scope="col" role="columnheader" class="numeric">Maturity</th><th scope="col" role="columnheader">Budget</th><th scope="col" role="columnheader">Connectivity</th><th scope="col" role="columnheader">Challenges</th><sort-header label="Submitted" :direction="direction('submitted')" @sort="select('submitted', 'descending')" /></tr></thead>
        <tbody role="rowgroup">
          <tr role="row" v-for="r in sortedRows" :key="r.id">
            <td role="cell"><span class="cell-label" aria-hidden="true">Business</span><span class="cell-text" :title="[r.businessName, r.industry].filter(Boolean).join(' · ')"><b>{{ r.businessName }}</b><span v-if="r.industry" class="muted"> · {{ r.industry }}</span></span></td>
            <td role="cell" class="numeric"><span class="cell-label" aria-hidden="true">Readiness</span><div><span class="chip" :class="r.overallScore >= 70 ? 'green' : r.overallScore >= 40 ? 'amber' : 'red'">{{ r.overallScore }}%</span></div></td>
            <td role="cell" class="numeric"><span class="cell-label" aria-hidden="true">Maturity</span><span class="cell-text">{{ r.answers.digitalMaturity }}/5</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Budget</span><span class="cell-text" :title="String(r.answers.budgetRange)">{{ r.answers.budgetRange }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Connectivity</span><span class="cell-text" :title="String(r.answers.connectivity)">{{ r.answers.connectivity }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Challenges</span><span class="cell-text" :title="String(r.answers.productionChallenges.join(', ') || '—')">{{ r.answers.productionChallenges.join(', ') || '—' }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Submitted</span><span class="cell-text">{{ recordDate(r.submittedAt) }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script setup lang="ts">
import SortHeader from './SortHeader.vue';
import { recordDate, recordTime, useRecordSort } from './recordSort';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { computed, onMounted, ref } from 'vue';
import { listAssessments } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AssessmentRecord } from '@/types/workspace';
const rows = ref<AssessmentRecord[]>([]); const loading = ref(true); const error = ref('');
const { direction, select, sort } = useRecordSort<'name' | 'readiness' | 'submitted'>('submitted', 'descending');
const sortedRows = computed(() => sort(rows.value, (row, key) => {
  if (key === 'submitted') return recordTime(row.submittedAt);
  return key === 'readiness' ? row.overallScore : row.businessName;
}));
onMounted(async () => { try { rows.value = await listAssessments(); } catch (e) { error.value = asError(e); } finally { loading.value = false; } });
</script>
<style scoped src="./panel.css"></style>
