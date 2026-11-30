<template>
  <div class="panel">
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <p v-if="msg" role="status" class="okmsg">{{ msg }}</p>

    <div class="card">
      <h4>Refer an MSME to a technical expert</h4>
      <p class="muted">Creates a tracked case that the expert can update.</p>
      <p v-if="!experts.length && !loading" class="muted">No expert accounts exist yet. An administrator can assign the Expert role in User Management.</p>
      <div class="grid2">
        <label>MSME assessment
          <select v-model="form.assessmentId"><option value="">Select…</option>
            <option v-for="a in assessments" :key="a.id" :value="a.id">{{ a.businessName }} · {{ a.overallScore }}%</option></select>
        </label>
        <label>Expert
          <select v-model="form.expertUid"><option value="">Select…</option>
            <option v-for="e in experts" :key="e.uid" :value="e.uid">{{ e.fullName }} · {{ e.organization }}</option></select>
        </label>
        <label>Case title<input v-model="form.title" class="f" placeholder="e.g. Packaging line assessment" /></label>
        <label>Category<input v-model="form.category" class="f" placeholder="e.g. Food processing" /></label>
      </div>
      <label style="margin-top: 10px">Description<textarea v-model="form.description" rows="3" placeholder="What does the MSME need help with?" /></label>
      <div class="row" style="margin-top: 10px"><button class="btn" :disabled="!canCreate || saving" @click="create">{{ saving ? 'Creating…' : 'Create referral' }}</button></div>
    </div>

    <workspace-skeleton v-if="loading" label="Loading cases" :cards="2" />
    <div v-else-if="!cases.length" class="empty card">No cases yet.</div>
    <div v-for="c in cases" :key="c.id" class="card">
      <div class="row" style="justify-content: space-between"><h4>{{ c.title }}</h4>
        <span class="chip" :class="c.status === 'resolved' ? 'green' : c.status === 'in-progress' ? 'amber' : ''">{{ c.status }}</span></div>
      <p class="muted">{{ c.businessName }} · {{ c.category }} · Expert: {{ expertName(c.expertUid) }}</p>
      <p>{{ c.description }}</p>
      <p v-if="c.notes" class="muted"><b>Expert notes:</b> {{ c.notes }}</p>
    </div>
  </div>
</template>
<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { createCase, listAssessments, listCases, listUsersByRole } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { UserProfile } from '@/types/auth';
import type { AssessmentRecord, ExpertCase } from '@/types/workspace';

const cases = ref<ExpertCase[]>([]); const experts = ref<UserProfile[]>([]); const assessments = ref<AssessmentRecord[]>([]);
const loading = ref(true); const saving = ref(false); const error = ref(''); const msg = ref('');
const form = reactive({ assessmentId: '', expertUid: '', title: '', category: '', description: '' });
const canCreate = computed(() => form.assessmentId && form.expertUid && form.title.trim() && form.description.trim());
const expertName = (uid: string) => experts.value.find((e) => e.uid === uid)?.fullName ?? 'Unknown';

async function load() {
  try { [cases.value, experts.value, assessments.value] = await Promise.all([listCases(), listUsersByRole('expert'), listAssessments()]); }
  catch (e) { error.value = asError(e); } finally { loading.value = false; }
}
async function create() {
  const a = assessments.value.find((x) => x.id === form.assessmentId);
  if (!a) return;
  saving.value = true; error.value = ''; msg.value = '';
  try {
    await createCase({ businessName: a.businessName, ownerUid: a.ownerUid, expertUid: form.expertUid, assessmentId: a.id, title: form.title.trim(), description: form.description.trim(), category: form.category.trim() || 'General' });
    Object.assign(form, { assessmentId: '', expertUid: '', title: '', category: '', description: '' });
    msg.value = 'Referral created.';
    cases.value = await listCases();
  } catch (e) { error.value = asError(e); } finally { saving.value = false; }
}
onMounted(load);
</script>
<style scoped src="./panel.css"></style>
