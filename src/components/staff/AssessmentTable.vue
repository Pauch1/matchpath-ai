<template>
  <div class="panel">
    <p v-if="error" class="err">{{ error }}</p>
    <div v-if="loading" class="empty">Loading…</div>
    <div v-else-if="!rows.length" class="empty card">No assessments have been submitted yet.</div>
    <div v-else class="card scroll">
      <table>
        <thead><tr><th>Business</th><th>Readiness</th><th>Maturity</th><th>Budget</th><th>Connectivity</th><th>Challenges</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <td><b>{{ r.businessName }}</b><div class="muted">{{ r.industry }}</div></td>
            <td><span class="chip" :class="r.overallScore >= 70 ? 'green' : r.overallScore >= 40 ? 'amber' : 'red'">{{ r.overallScore }}%</span></td>
            <td>{{ r.answers.digitalMaturity }}/5</td>
            <td>{{ r.answers.budgetRange }}</td>
            <td>{{ r.answers.connectivity }}</td>
            <td>{{ r.answers.productionChallenges.join(', ') || '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { listAssessments } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AssessmentRecord } from '@/types/workspace';
const rows = ref<AssessmentRecord[]>([]); const loading = ref(true); const error = ref('');
onMounted(async () => { try { rows.value = await listAssessments(); } catch (e) { error.value = asError(e); } finally { loading.value = false; } });
</script>
<style scoped src="./panel.css"></style>
