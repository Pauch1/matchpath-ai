<template>
  <div class="intake-grid">
    <section class="intake-card" aria-label="Requirements match">
      <div class="score-head">
        <div>
          <h4>Requirements match</h4>
          <p>{{ progress.submitted }} of {{ progress.totalRequired }} applicable documents submitted · {{ progress.verified }} verified by DOST</p>
        </div>
        <strong class="score">{{ progress.totalRequired ? progress.percentReady + '/100' : '—' }}</strong>
      </div>
      <p role="status">{{ screeningStatus }}</p>
      <ul class="requirements">
        <li v-for="doc in required" :key="doc.key">
          <span>{{ doc.label }}</span>
          <small>{{ doc.status === 'verified' ? 'Verified' : doc.fileUrl ? 'Proof attached' : doc.status === 'submitted' ? 'Marked submitted' : 'Missing' }}</small>
          <small v-if="evidenceLabel(doc.key, doc.fileUrl)">{{ evidenceLabel(doc.key, doc.fileUrl) }}</small>
        </li>
      </ul>
    </section>
    <section class="intake-card" aria-label="Pathway referrals">
      <h4>Pathway referrals</h4>
      <ul v-if="application.classification?.candidatePrograms.length" class="routes">
        <li v-for="route in application.classification.candidatePrograms" :key="route.program">
          <strong>{{ route.program }}</strong> · {{ route.reason }}
        </li>
      </ul>
      <p v-if="application.classification?.referralReason">{{ application.classification.referralReason }}</p>
      <ul v-if="referrals.length" class="routes">
        <li v-for="referral in referrals" :key="referral.id">
          <strong>{{ referral.category }}</strong> · {{ recipientName(referral.expertUid) }} · {{ referral.status }}
        </li>
      </ul>
      <button v-if="!editing" class="btn" type="button" @click="openReferral">Prepare referral</button>
      <form v-else @submit.prevent="send">
        <p v-if="!recipients.length">An administrator can assign the Expert role to a receiving account in User Management.</p>
        <label>Pathway
          <select v-model="pathway" aria-label="Referral pathway" required>
            <option v-for="option in pathways" :key="option">{{ option }}</option>
          </select>
        </label>
        <label>Receiving account
          <select v-model="recipientUid" aria-label="Receiving account" required>
            <option value="">Select a recipient</option>
            <option v-for="recipient in recipients" :key="recipient.uid" :value="recipient.uid">
              {{ recipient.fullName }} · {{ recipient.organization }}
            </option>
          </select>
        </label>
        <fieldset v-if="shareable.length">
          <legend>Proofs to share</legend>
          <label v-for="doc in shareable" :key="doc.key" class="checkbox">
            <input v-model="sharedKeys" type="checkbox" :value="doc.key" /> {{ doc.label }}
          </label>
        </fieldset>
        <button class="btn" type="submit" :disabled="sending || !recipientUid">{{ sending ? 'Sending…' : 'Send referral' }}</button>
        <button class="btn ghost" type="button" :disabled="sending" @click="editing = false">Cancel</button>
      </form>
      <p v-if="notice" role="status">{{ notice }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { applicationTrack, checklistProgress } from '@/services/dostWorkflow';
import { listApplicationReferrals, sendApplicationReferral } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { UserProfile } from '@/types/auth';
import type { ExpertCase, SetupApplication } from '@/types/workspace';

const props = defineProps<{ application: SetupApplication }>();
const required = computed(() => props.application.documents.filter((doc) => doc.required && doc.status !== 'not-applicable'));
const shareable = computed(() => props.application.documents.filter((doc) => doc.fileUrl));
const progress = computed(() => checklistProgress(required.value));
const screeningStatus = computed(() => {
  if (props.application.screening?.status === 'failed') return 'Screening needs attention. Retry from Evidence or RTEC Review.';
  if (props.application.screening?.status === 'queued') return 'Automatic screening in progress';
  if (props.application.aiScreening) return 'Screening complete · Advisory score ' + props.application.aiScreening.overallScore + '/100';
  return 'Awaiting automatic screening';
});
function evidenceLabel(key: string, url?: string) {
  const finding = props.application.aiScreening?.evidenceFindings?.find((entry) => entry.documentKey === key && entry.proofUrl === url);
  if (!finding) return '';
  if (finding.result === 'unreadable') return 'Text unreadable · manual check';
  if (finding.result === 'needs-review') return 'Document type needs a manual check';
  return 'Expected text found · page ' + finding.matchedPage;
}

const pathways = ['Technology upgrading', 'Training', 'Technical consultation', 'Laboratory testing', 'IP assistance', 'Packaging', 'oneStore.ph'];
const servicePathway = { 'patent-ip': 'IP assistance', 'lab-testing': 'Laboratory testing', training: 'Training', packaging: 'Packaging', consultancy: 'Technical consultation', 'onestore-digital': 'oneStore.ph' } as const;
const pathway = ref(pathways[0]);
const recipientUid = ref('');
const sharedKeys = ref<string[]>([]);
const recipients = ref<UserProfile[]>([]);
const referrals = ref<ExpertCase[]>([]);
const editing = ref(false);
const sending = ref(false);
const error = ref('');
const notice = ref('');

function recipientName(uid: string) {
  return recipients.value.find((recipient) => recipient.uid === uid)?.fullName ?? 'Receiving account';
}
async function load() {
  error.value = '';
  try {
    const result = await listApplicationReferrals(props.application.id);
    recipients.value = result.recipients;
    referrals.value = result.referrals;
  } catch (e) {
    error.value = asError(e);
  }
}
function openReferral() {
  const intervention = props.application.classification?.interventionType;
  const track = applicationTrack(props.application);
  if (track !== 'setup-ifund') pathway.value = servicePathway[track];
  else if (intervention === 'Laboratory testing') pathway.value = 'Laboratory testing';
  else if (intervention === 'Skills or productivity support') pathway.value = 'Training';
  else if (intervention === 'Specialist assessment' || intervention === 'Packaging support') pathway.value = 'Technical consultation';
  editing.value = true;
  void load();
}
async function send() {
  if (!recipientUid.value || sending.value) return;
  sending.value = true;
  error.value = '';
  notice.value = '';
  try {
    const referral = await sendApplicationReferral(props.application.id, {
      pathway: pathway.value,
      recipientUid: recipientUid.value,
      sharedKeys: sharedKeys.value
    });
    referrals.value = [referral, ...referrals.value];
    sharedKeys.value = [];
    recipientUid.value = '';
    editing.value = false;
    notice.value = 'Referral sent to the receiving account.';
  } catch (e) {
    error.value = asError(e);
  } finally {
    sending.value = false;
  }
}
onMounted(load);
</script>

<style scoped src="./panel.css"></style>
<style scoped>
.intake-grid { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1rem; margin: 1rem 0; }
.intake-card { border: 1px solid var(--mp-glass-border); background: var(--mp-glass-tint); border-radius: var(--mp-radius-md); padding: 1rem; min-width: 0; }
.score-head { display: flex; align-items: flex-start; justify-content: space-between; gap: .5rem; }
.score { color: var(--mp-ink); font-size: 1.6rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
.intake-card h4, .intake-card p { margin: 0 0 .65rem; }
.requirements { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; list-style: none; padding: 0; margin: 0; }
.requirements li { display: grid; gap: .25rem; padding: .5rem; border: 1px solid var(--mp-glass-border); border-radius: .5rem; }
.requirements small { font-weight: 650; }
.routes { padding-left: 1.2rem; }
.routes li + li { margin-top: .4rem; }
form, fieldset { display: grid; gap: .6rem; }
.checkbox { display: flex; align-items: center; gap: .4rem; }
@media (max-width: 900px) { .intake-grid { grid-template-columns: 1fr; } }
@media (max-width: 420px) { .requirements { grid-template-columns: 1fr; } }
</style>
