<template>
  <div class="panel">
    <div class="bar"><input v-model="q" class="search" aria-label="Search businesses" placeholder="Search business, owner, industry or address" /><span class="muted">{{ filtered.length }} of {{ rows.length }}</span></div>
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <workspace-skeleton v-if="loading" label="Loading businesses" :cards="2" />
    <div v-else-if="!filtered.length" class="empty card">No business profiles found.</div>
    <div v-else class="card scroll">
      <table class="record-table" role="table" aria-label="Businesses">
        <thead role="rowgroup"><tr role="row"><sort-header label="Business" :direction="direction('name')" @sort="select('name')" /><th scope="col" role="columnheader">Owner</th><th scope="col" role="columnheader">Industry</th><sort-header label="Employees" :direction="direction('employees')" @sort="select('employees', 'descending')" numeric /><th scope="col" role="columnheader">Address</th><th scope="col" role="columnheader">Contact</th><th scope="col" role="columnheader">Permits &amp; Docs</th><sort-header label="Updated" :direction="direction('updated')" @sort="select('updated', 'descending')" /></tr></thead>
        <tbody role="rowgroup">
          <tr role="row" v-for="r in sortedRows" :key="r.id">
            <td role="cell"><span class="cell-label" aria-hidden="true">Business</span><span class="cell-text" :title="[r.businessName, r.annualRevenueRange].filter(Boolean).join(' · ')"><b>{{ r.businessName }}</b><span v-if="r.annualRevenueRange" class="muted"> · {{ r.annualRevenueRange }}</span></span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Owner</span><span class="cell-text" :title="String(r.ownerName)">{{ r.ownerName }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Industry</span><span class="cell-text" :title="String(r.industry || '—')">{{ r.industry || '—' }}</span></td>
            <td role="cell" class="numeric"><span class="cell-label" aria-hidden="true">Employees</span><span class="cell-text" :title="String(r.employeeCount)">{{ r.employeeCount }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Address</span><span class="cell-text" :title="String(r.address || '—')">{{ r.address || '—' }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Contact</span><span class="cell-text" :title="String(r.phone || r.email)">{{ r.phone || r.email }}</span></td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Permits &amp; Docs</span>
              <button
                type="button"
                class="btn ghost"
                :aria-expanded="selected?.id === r.id"
                @click="toggleDocs(r)"
              >
                {{ selected?.id === r.id ? 'Hide' : `${docCount(r)} uploaded` }}
              </button>
            </td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Updated</span><span class="cell-text">{{ recordDate(r.updatedAt) }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <section v-if="selected" class="card docs-drawer" aria-labelledby="msme-docs-heading">
      <div class="row" style="justify-content: space-between; align-items: flex-start">
        <div>
          <h4 id="msme-docs-heading" style="margin: 0">{{ selected.businessName }} — DOST registration &amp; permit proofs</h4>
          <p class="muted" style="margin: 4px 0 0">
            Registration: <b>{{ selected.registrationType || 'Not stated' }}</b> ·
            Mayor’s Permit: <b>{{ selected.hasLguPermit ? 'Declared valid' : 'Not confirmed' }}</b> ·
            Filipino-owned: <b>{{ selected.filipinoOwned ? 'Confirmed' : 'Unconfirmed' }}</b> ·
            Phase 2+ renewal: <b>{{ selected.priorDostAssistance ? 'Yes' : 'No' }}</b>
          </p>
        </div>
        <button type="button" class="btn ghost" @click="selected = null">Close</button>
      </div>

      <div class="proof-grid">
        <div v-for="slot in docSlots" :key="slot.key" class="proof-item">
          <div>
            <strong>{{ slot.label }}</strong>
            <small class="muted" style="display: block">
              {{ selected.profileDocuments?.[slot.key] ? selected.profileDocuments[slot.key].fileName : 'Not yet uploaded on profile' }}
            </small>
          </div>
          <a
            v-if="selected.profileDocuments?.[slot.key]"
            :href="proofHref(selected.profileDocuments[slot.key].fileUrl)"
            target="_blank"
            rel="noopener"
            class="btn ok"
          >
            View proof
          </a>
          <span v-else class="chip amber">Missing</span>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getSessionToken } from '@/services/apiClient';
import { listBusinesses } from '@/services/staffService';
import { asError } from '@/services/workspaceService';

import SortHeader from './SortHeader.vue';
import { recordDate, recordTime, useRecordSort } from './recordSort';

type BusinessRow = Awaited<ReturnType<typeof listBusinesses>>[number];

const docSlots = [
  { key: 'business-registration', label: 'DTI / SEC / CDA Certificate' },
  { key: 'bir-registration', label: 'BIR Form 2303 Registration' },
  { key: 'lgu-permit', label: 'Valid LGU / Mayor’s Permit' },
  { key: 'barangay-permit', label: 'Barangay Business Clearance' },
  { key: 'historical-fs-3yr', label: 'Financial Statements (3-Yr FS / ITR)' },
  { key: 'board-res-or-fda', label: 'FDA-LTO / Board Resolution' }
];

const rows = ref<BusinessRow[]>([]);
const selected = ref<BusinessRow | null>(null);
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

function docCount(row: BusinessRow): number {
  return Object.keys(row.profileDocuments ?? {}).length;
}

function toggleDocs(row: BusinessRow): void {
  selected.value = selected.value?.id === row.id ? null : row;
}

function proofHref(url: string): string {
  const token = getSessionToken();
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

onMounted(async () => { try { rows.value = await listBusinesses(); } catch (e) { error.value = asError(e); } finally { loading.value = false; } });
</script>
<style scoped src="./panel.css"></style>
<style scoped>
.docs-drawer {
  display: grid;
  gap: 12px;
}
.proof-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 10px;
}
.proof-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
}
.proof-item strong {
  font-size: var(--mp-text-sm);
  color: var(--mp-ink);
}
</style>
