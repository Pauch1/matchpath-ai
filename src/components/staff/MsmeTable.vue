<template>
  <div class="panel">
    <div class="bar"><input v-model="q" class="search" placeholder="Search business, owner, industry or address" /><span class="muted">{{ filtered.length }} of {{ rows.length }}</span></div>
    <p v-if="error" class="err">{{ error }}</p>
    <div v-if="loading" class="empty">Loading…</div>
    <div v-else-if="!filtered.length" class="empty card">No business profiles found.</div>
    <div v-else class="card scroll">
      <table>
        <thead><tr><th>Business</th><th>Owner</th><th>Industry</th><th>Employees</th><th>Address</th><th>Contact</th></tr></thead>
        <tbody>
          <tr v-for="r in filtered" :key="r.id">
            <td><b>{{ r.businessName }}</b><div class="muted">{{ r.annualRevenueRange }}</div></td>
            <td>{{ r.ownerName }}</td>
            <td>{{ r.industry || '—' }}</td>
            <td>{{ r.employeeCount }}</td>
            <td>{{ r.address || '—' }}</td>
            <td>{{ r.phone || r.email }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { listBusinesses } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
const rows = ref<Awaited<ReturnType<typeof listBusinesses>>>([]);
const q = ref(''); const loading = ref(true); const error = ref('');
const filtered = computed(() => {
  const s = q.value.trim().toLowerCase();
  return rows.value.filter((r) => !s || [r.businessName, r.ownerName, r.industry, r.address].join(' ').toLowerCase().includes(s));
});
onMounted(async () => { try { rows.value = await listBusinesses(); } catch (e) { error.value = asError(e); } finally { loading.value = false; } });
</script>
<style scoped src="./panel.css"></style>
