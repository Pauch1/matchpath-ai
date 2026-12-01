<template>
  <div class="intake-grid">
    <section class="intake-card" aria-label="Requirements match">
      <h4>Requirements match</h4>
      <p v-if="progress.totalRequired"><strong>{{ progress.submitted }} of {{ progress.totalRequired }} submitted</strong> · {{ progress.verified }} verified</p>
      <p v-else>No documents required</p>
      <p class="muted" role="status">{{ screeningStatus }}</p>
      <details v-if="required.length">
        <summary>View requirements</summary>
        <ul class="requirements">
          <li v-for="doc in required" :key="doc.key">
            <span>{{ doc.label }}</span>
            <small>{{ doc.status === 'verified' ? 'Verified' : doc.fileUrl ? 'Proof attached' : doc.status === 'submitted' ? 'Marked submitted' : 'Missing' }}</small>
            <small v-if="evidenceLabel(doc.key, doc.fileUrl)">{{ evidenceLabel(doc.key, doc.fileUrl) }}</small>
          </li>
        </ul>
      </details>
    </section>
    <section class="intake-card" aria-label="Pathway referrals">
      <h4>Automatic referral</h4>
      <p v-if="automatic?.pathway"><strong>{{ automatic.pathway }}</strong><template v-if="automatic.agency"> · {{ automatic.agency }}</template></p>
      <p v-if="!error" role="status">{{ routingStatus }}</p>
      <details v-if="automatic?.reason || application.classification?.candidatePrograms.length">
        <summary>Why this pathway?</summary>
        <p v-if="automatic?.reason">{{ automatic.reason }}</p>
        <ul v-if="application.classification?.candidatePrograms.length" class="routes">
          <li v-for="route in application.classification.candidatePrograms" :key="route.program">
            <strong>{{ route.program }}</strong> · {{ route.reason }}
          </li>
        </ul>
      </details>
      <details v-if="referrals.length">
        <summary>Referral history ({{ referrals.length }})</summary>
        <ul class="routes">
          <li v-for="referral in referrals" :key="referral.id">
            <strong>{{ referral.category }}</strong> · {{ recipientName(referral.expertUid) }} · {{ referral.status }}
          </li>
        </ul>
      </details>
      <p v-if="error" role="alert">{{ error }}</p>
      <button v-if="error" class="btn ghost" type="button" @click="load">Retry loading referral</button>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { checklistProgress } from '@/services/dostWorkflow';
import { listApplicationReferrals } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { UserProfile } from '@/types/auth';
import type { AutomaticReferral, ExpertCase, SetupApplication } from '@/types/workspace';

const props = defineProps<{ application: SetupApplication }>();
const required = computed(() => props.application.documents.filter((doc) => doc.required && doc.status !== 'not-applicable'));
const progress = computed(() => checklistProgress(required.value));
const screeningStatus = computed(() => {
  if (props.application.screening?.status === 'failed') return 'Screening needs attention. Retry from Evidence or RTEC Review.';
  if (props.application.screening?.status === 'queued') return 'Automatic screening in progress';
  if (props.application.aiScreening) return 'Screening complete';
  return 'Awaiting automatic screening';
});
function evidenceLabel(key: string, url?: string) {
  const finding = props.application.aiScreening?.evidenceFindings?.find((entry) => entry.documentKey === key && entry.proofUrl === url);
  if (!finding) return '';
  if (finding.result === 'unreadable') return 'Text unreadable · manual check';
  if (finding.result === 'needs-review') return 'Document type needs a manual check';
  return 'Expected text found · page ' + finding.matchedPage;
}

const automatic = ref<AutomaticReferral>();
const recipients = ref<UserProfile[]>([]);
const referrals = ref<ExpertCase[]>([]);
const error = ref('');

const routingStatus = computed(() => {
  switch (automatic.value?.status) {
    case 'assigned': return 'Assigned to ' + (automatic.value.recipientName || 'the receiving expert') + '.';
    case 'closed': return 'Referral closed.';
    case 'waiting-for-agency': return 'Waiting for a verified DOST agency that covers this location.';
    case 'waiting-for-account': return 'Waiting for a matching active Expert account at the receiving agency.';
    case 'needs-classification': return 'Waiting for the assistance need to be identified.';
    case 'screening': return 'Identifying the assistance needed…';
    default: return 'Loading referral…';
  }
});

function recipientName(uid: string) {
  return recipients.value.find((recipient) => recipient.uid === uid)?.fullName ?? 'Receiving account';
}

let loadRevision = 0;
async function load() {
  const revision = ++loadRevision;
  error.value = '';
  try {
    const result = await listApplicationReferrals(props.application.id);
    if (revision !== loadRevision) return;
    automatic.value = result.automatic;
    recipients.value = result.recipients;
    referrals.value = result.referrals;
  } catch (e) {
    if (revision === loadRevision) error.value = asError(e);
  }
}

watch(() => [props.application.id, props.application.screening?.status, props.application.screening?.revision, props.application.stage, props.application.classification], load, { immediate: true });

</script>

<style scoped src="./panel.css"></style>
<style scoped>
.intake-grid { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1rem; margin: 1rem 0; }
.intake-card { border: 1px solid var(--mp-glass-border); background: var(--mp-glass-tint); border-radius: var(--mp-radius-md); padding: 1rem; min-width: 0; }
.intake-card h4, .intake-card p { margin: 0 0 .65rem; }
.requirements { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .4rem; list-style: none; padding: 0; margin: 0; }
.requirements li { display: grid; gap: .25rem; padding: .5rem; border: 1px solid var(--mp-glass-border); border-radius: .5rem; }
.requirements small { font-weight: 650; }
.routes { padding-left: 1.2rem; }
.routes li + li { margin-top: .4rem; }
details { margin-top: .5rem; }
details > summary { cursor: pointer; font-weight: 650; }
details[open] > summary { margin-bottom: .6rem; }
@media (max-width: 900px) { .intake-grid { grid-template-columns: 1fr; } }
@media (max-width: 420px) { .requirements { grid-template-columns: 1fr; } }
</style>
