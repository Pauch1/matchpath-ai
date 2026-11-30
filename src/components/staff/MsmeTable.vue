<template>
  <div class="panel">
    <div class="bar"><input v-model="q" class="search" aria-label="Search businesses" placeholder="Search business, owner, industry or address" /><span class="muted">{{ filtered.length }} of {{ rows.length }}</span></div>
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <workspace-skeleton v-if="loading" label="Loading businesses" :cards="2" />
    <div v-else-if="!filtered.length" class="empty card">No business profiles found.</div>
    <div v-else class="card scroll">
      <table class="record-table" role="table" aria-label="Businesses">
        <thead role="rowgroup"><tr role="row"><sort-header label="Business" :direction="direction('name')" @sort="select('name')" /><th scope="col" role="columnheader">Owner</th><th scope="col" role="columnheader">Industry</th><sort-header label="Employees" :direction="direction('employees')" @sort="select('employees', 'descending')" numeric /><th scope="col" role="columnheader">Address</th><th scope="col" role="columnheader">Contact</th><sort-header label="Updated" :direction="direction('updated')" @sort="select('updated', 'descending')" /></tr></thead>
        <tbody role="rowgroup">
          <tr role="row" v-for="r in sortedRows" :key="r.id">
            <td role="cell"><span class="cell-label" aria-hidden="true">Business</span><span class="cell-text" :title="[r.businessName, r.annualRevenueRange].filter(Boolean).join(' · ')"><b>{{ r.businessName }}</b><span v-if="r.annualRevenueRange" class="muted"> · {{ r.annualRevenueRange }}</span></span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Owner</span><span class="cell-text" :title="String(r.ownerName)">{{ r.ownerName }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Industry</span><span class="cell-text" :title="String(r.industry || '—')">{{ r.industry || '—' }}</span></td>
            <td role="cell" class="numeric"><span class="cell-label" aria-hidden="true">Employees</span><span class="cell-text" :title="String(r.employeeCount)">{{ r.employeeCount }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Address</span><span class="cell-text" :title="String(r.address || '—')">{{ r.address || '—' }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Contact</span><span class="cell-text" :title="String(r.phone || r.email)">{{ r.phone || r.email }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Updated</span><span class="cell-text">{{ recordDate(r.updatedAt) }}</span></td>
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
import { listBusinesses } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
const rows = ref<Awaited<ReturnType<typeof listBusinesses>>>([]);
const q = ref(''); const loading = ref(true); const error = ref('');
const filtered = computed(() => {
  const s = q.value.trim().toLowerCase();
  return rows.value.filter((r) => !s || [r.businessName, r.ownerName, r.industry, r.address].join(' ').toLowerCase().includes(s));
});
const { direction, select, sort } = useRecordSort<'name' | 'employees' | 'updated'>('updated', 'descending');
const sortedRows = computed(() => sort(filtered.value, (row, key) => {
  if (key === 'updated') return recordTime(row.updatedAt);
  return key === 'employees' ? row.employeeCount : row.businessName;
}));
onMounted(async () => { try { rows.value = await listBusinesses(); } catch (e) { error.value = asError(e); } finally { loading.value = false; } });
</script>
<style scoped src="./panel.css"></style>
