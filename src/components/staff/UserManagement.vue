<template>
  <div class="panel">
    <p class="muted">New sign-ups are MSME accounts. Promote DOST personnel and experts here. You cannot change your own access.</p>
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <p v-if="msg" role="status" class="okmsg">{{ msg }}</p>
    <workspace-skeleton v-if="loading" label="Loading accounts" :cards="2" />
    <div v-else class="card scroll">
      <table class="record-table" role="table" aria-label="Accounts">
        <thead role="rowgroup"><tr role="row"><sort-header label="Name" :direction="direction('name')" @sort="select('name')" /><sort-header label="Organization" :direction="direction('organization')" @sort="select('organization')" /><th scope="col" role="columnheader">Role</th><th scope="col" role="columnheader">Status</th><th scope="col" role="columnheader">Actions</th></tr></thead>
        <tbody role="rowgroup">
          <tr role="row" v-for="u in sortedRows" :key="u.uid">
            <td role="cell"><span class="cell-label" aria-hidden="true">Name</span><span class="cell-text" :title="[u.fullName, u.email].filter(Boolean).join(' · ')"><b>{{ u.fullName }}</b><span v-if="u.email" class="muted"> · {{ u.email }}</span></span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Organization</span><span class="cell-text" :title="String(u.organization)">{{ u.organization }}</span></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Role</span><div><select :aria-label="'Role for ' + u.fullName" v-model="edits[u.uid].role" :disabled="u.uid === me"><option v-for="r in roles" :key="r" :value="r">{{ r }}</option></select></div></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Status</span><div><select :aria-label="'Status for ' + u.fullName" v-model="edits[u.uid].status" :disabled="u.uid === me"><option v-for="s in statuses" :key="s" :value="s">{{ s }}</option></select></div></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Actions</span><div><button class="btn" :disabled="u.uid === me || busy === u.uid || !changed(u)" @click="save(u)">Save</button></div></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script setup lang="ts">
import SortHeader from './SortHeader.vue';
import { useRecordSort } from './recordSort';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { auth } from '@/services/apiClient';
import { listUsersByRole, updateUserAccess } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';

const roles: UserRole[] = ['msme', 'expert', 'dost', 'admin'];
const statuses: AccountStatus[] = ['active', 'pending', 'disabled'];
const users = ref<UserProfile[]>([]); const edits = reactive<Record<string, { role: UserRole; status: AccountStatus }>>({});
const loading = ref(true); const busy = ref(''); const error = ref(''); const msg = ref('');
const me = auth.currentUser?.uid;
const changed = (u: UserProfile) => edits[u.uid].role !== u.role || edits[u.uid].status !== u.status;

const { direction, select, sort } = useRecordSort<'name' | 'organization'>('name', 'ascending');
const sortedRows = computed(() => sort(users.value, (row, key) => key === 'name' ? row.fullName : row.organization));

onMounted(async () => {
  try {
    users.value = await listUsersByRole();
    users.value.forEach((u) => (edits[u.uid] = { role: u.role, status: u.status }));
  } catch (e) { error.value = asError(e); } finally { loading.value = false; }
});
async function save(u: UserProfile) {
  busy.value = u.uid; error.value = ''; msg.value = '';
  try {
    await updateUserAccess(u.uid, edits[u.uid].role, edits[u.uid].status);
    u.role = edits[u.uid].role; u.status = edits[u.uid].status; msg.value = `Updated ${u.fullName}.`;
  } catch (e) { error.value = asError(e); } finally { busy.value = ''; }
}
</script>
<style scoped src="./panel.css"></style>
