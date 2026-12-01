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
            <td role="cell"><span class="cell-label" aria-hidden="true">Role</span><div><select :aria-label="'Role for ' + u.fullName" v-model="edits[u.uid].role" :disabled="u.uid === me || Boolean(busy)"><option v-for="r in roles" :key="r" :value="r">{{ r }}</option></select></div></td>
            <td role="cell"><span class="cell-label" aria-hidden="true">Status</span><div><select :aria-label="'Status for ' + u.fullName" v-model="edits[u.uid].status" :disabled="u.uid === me || Boolean(busy)"><option v-for="s in statuses" :key="s" :value="s">{{ s }}</option></select></div></td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Actions</span>
              <div class="user-actions">
                <button class="btn" :disabled="u.uid === me || Boolean(busy) || !changed(u)" @click="save(u)">
                  {{ busy === u.uid ? 'Saving…' : 'Save' }}
                </button>
                <button
                  type="button"
                  class="btn btn-quiet"
                  :disabled="u.uid === me || Boolean(busy)"
                  @click="openReset(u)"
                >
                  Reset password
                </button>
              </div>
              <div v-if="resetTargetUid === u.uid" class="reset-inline">
                <input
                  v-model.trim="tempPassword"
                  type="text"
                  minlength="8"
                  maxlength="64"
                  placeholder="Temp password (8+ chars)"
                  :aria-label="'New temporary password for ' + u.fullName"
                />
                <button
                  type="button"
                  class="btn"
                  :disabled="Boolean(busy) || tempPassword.length < 8"
                  @click="confirmReset(u)"
                >
                  {{ busy === 'pw:' + u.uid ? 'Resetting…' : 'Apply' }}
                </button>
                <button type="button" class="btn btn-quiet" :disabled="Boolean(busy)" @click="resetTargetUid = ''">
                  Cancel
                </button>
              </div>
            </td>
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
import { listUsersByRole, resetUserPassword, updateUserAccess } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';

const roles: UserRole[] = ['msme', 'expert', 'dost', 'admin'];
const statuses: AccountStatus[] = ['active', 'pending', 'disabled'];
const users = ref<UserProfile[]>([]); const edits = reactive<Record<string, { role: UserRole; status: AccountStatus }>>({});
const loading = ref(true); const busy = ref(''); const error = ref(''); const msg = ref('');
const resetTargetUid = ref(''); const tempPassword = ref('');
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
  if (busy.value || u.uid === me || !changed(u)) return;
  const { role, status } = edits[u.uid];
  busy.value = u.uid; error.value = ''; msg.value = '';
  try {
    await updateUserAccess(u.uid, role, status);
    u.role = role; u.status = status; msg.value = `Updated ${u.fullName}.`;
  } catch (e) { error.value = asError(e); } finally { busy.value = ''; }
}
function openReset(u: UserProfile) {
  error.value = '';
  msg.value = '';
  resetTargetUid.value = resetTargetUid.value === u.uid ? '' : u.uid;
  tempPassword.value = '';
}
async function confirmReset(u: UserProfile) {
  if (busy.value || u.uid === me || tempPassword.value.length < 8) return;
  busy.value = `pw:${u.uid}`; error.value = ''; msg.value = '';
  try {
    await resetUserPassword(u.uid, tempPassword.value);
    msg.value = `Password reset for ${u.fullName}. Share the temporary password securely.`;
    resetTargetUid.value = '';
    tempPassword.value = '';
  } catch (e) { error.value = asError(e); } finally { busy.value = ''; }
}
</script>
<style scoped src="./panel.css"></style>
<style scoped>
.user-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.btn-quiet { background: var(--mp-surface); color: var(--mp-ink); border: 1px solid var(--mp-border); }
.reset-inline { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; }
.reset-inline input { min-height: 36px; padding: 6px 10px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); font: inherit; font-size: var(--mp-text-sm); width: 235px; max-width: 100%; }
</style>
