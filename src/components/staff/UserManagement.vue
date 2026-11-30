<template>
  <div class="panel">
    <p class="muted">New sign-ups are MSME accounts. Promote DOST personnel and experts here. You cannot change your own access.</p>
    <p v-if="error" class="err">{{ error }}</p>
    <p v-if="msg" class="okmsg">{{ msg }}</p>
    <div v-if="loading" class="empty">Loading…</div>
    <div v-else class="card scroll">
      <table>
        <thead><tr><th>Name</th><th>Organization</th><th>Role</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.uid">
            <td><b>{{ u.fullName }}</b><div class="muted">{{ u.email }}</div></td>
            <td>{{ u.organization }}</td>
            <td><select v-model="edits[u.uid].role" :disabled="u.uid === me"><option v-for="r in roles" :key="r" :value="r">{{ r }}</option></select></td>
            <td><select v-model="edits[u.uid].status" :disabled="u.uid === me"><option v-for="s in statuses" :key="s" :value="s">{{ s }}</option></select></td>
            <td><button class="btn" :disabled="u.uid === me || busy === u.uid || !changed(u)" @click="save(u)">Save</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { auth } from '@/firebase';
import { listUsersByRole, updateUserAccess } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';

const roles: UserRole[] = ['msme', 'expert', 'dost', 'admin'];
const statuses: AccountStatus[] = ['active', 'pending', 'disabled'];
const users = ref<UserProfile[]>([]); const edits = reactive<Record<string, { role: UserRole; status: AccountStatus }>>({});
const loading = ref(true); const busy = ref(''); const error = ref(''); const msg = ref('');
const me = auth.currentUser?.uid;
const changed = (u: UserProfile) => edits[u.uid].role !== u.role || edits[u.uid].status !== u.status;

onMounted(async () => {
  try {
    users.value = (await listUsersByRole()).sort((a, b) => a.fullName.localeCompare(b.fullName));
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
