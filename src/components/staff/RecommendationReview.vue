<template>
  <div class="panel">
    <div class="bar">
      <div class="row">
        <button v-for="f in filters" :key="f.value" class="btn" :class="{ ghost: filter !== f.value }" :aria-pressed="filter === f.value" @click="filter = f.value">{{ f.label }} ({{ count(f.value) }})</button>
      </div>
    </div>
    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <p v-if="msg" role="status" class="okmsg">{{ msg }}</p>
    <workspace-skeleton v-if="loading" label="Loading recommendations" :cards="2" />
    <div v-else-if="!visible.length" class="empty card">Nothing in this list.</div>

    <div v-for="{ recommendation: r, assessment, facts } in visible" :key="r.id" class="card">
      <div class="row" style="justify-content: space-between">
        <h4>{{ r.title }}</h4>
        <span class="chip" :class="r.reviewStatus === 'approved' ? 'green' : r.reviewStatus === 'rejected' ? 'red' : 'amber'">{{ r.reviewStatus ?? 'pending' }}</span>
      </div>
      <p class="muted">{{ assessment?.businessName || 'Business' }} · {{ r.category }} · Fit {{ r.fitScore ?? '—' }}/100 · {{ r.priority }} priority · {{ r.estimatedCost }}</p>
      <p>{{ r.description }}</p>
      <details class="recommendation-details">
        <summary>View assessment evidence and fit</summary>
        <div class="review-evidence">
          <section>
            <h5>What the business reported</h5>
            <dl v-if="facts.length" class="fact-list">
              <div v-for="[label, value] in facts" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div>
            </dl>
            <p v-else class="muted">No assessment details are available for this recommendation.</p>
            <details v-if="assessment?.answers.guided?.followUps?.length" class="follow-ups">
              <summary>Follow-up answers</summary>
              <dl class="fact-list">
                <div v-for="answer in assessment.answers.guided.followUps" :key="answer.id">
                  <dt>{{ answer.question }}</dt><dd>{{ answer.answer }}</dd>
                </div>
              </dl>
            </details>
          </section>
          <section>
            <h5>Why it was recommended</h5>
            <ul v-if="r.reasons?.length">
              <li v-for="reason in r.reasons" :key="reason">{{ reason }}</li>
            </ul>
            <p v-else class="muted">No matching reasons were recorded.</p>
            <template v-if="r.benefits?.length">
              <h5>Potential benefits</h5>
              <ul><li v-for="benefit in r.benefits" :key="benefit">{{ benefit }}</li></ul>
            </template>
          </section>
          <section v-if="r.feasibility">
            <h5>What to verify before recommending</h5>
            <dl class="fact-list">
              <div><dt>Budget fit</dt><dd>{{ budgetLabels[r.feasibility.budget] }}</dd></div>
              <div v-if="r.feasibility.infrastructure"><dt>Infrastructure</dt><dd>{{ r.feasibility.infrastructure }}</dd></div>
              <div v-if="r.feasibility.skills"><dt>Skills</dt><dd>{{ r.feasibility.skills }}</dd></div>
              <div v-if="r.feasibility.maintenance"><dt>Maintenance</dt><dd>{{ r.feasibility.maintenance }}</dd></div>
            </dl>
            <ul v-if="r.feasibility.warnings?.length">
              <li v-for="warning in r.feasibility.warnings" :key="warning">{{ warning }}</li>
            </ul>
          </section>
          <section v-if="r.dostProgram || r.prerequisites || r.weeks">
            <h5>Implementation and support</h5>
            <dl class="fact-list">
              <div v-if="r.dostProgram"><dt>Suggested DOST program</dt><dd>{{ r.dostProgram }}</dd></div>
              <div v-if="r.prerequisites"><dt>Prerequisites</dt><dd>{{ r.prerequisites }}</dd></div>
              <div v-if="r.weeks"><dt>Estimated timeline</dt><dd>{{ r.weeks }} {{ r.weeks === 1 ? 'week' : 'weeks' }}</dd></div>
            </dl>
          </section>
        </div>
      </details>
      <label>Review note (shown to the MSME)
        <textarea aria-label="Review notes" v-model="notes[r.id!]" rows="2" placeholder="Optional guidance, conditions or reasons" />
      </label>
      <div class="row" style="margin-top: 10px">
        <button class="btn ok" :disabled="Boolean(busy)" @click="decide(r, 'approved')">Approve</button>
        <button class="btn no" :disabled="Boolean(busy)" @click="decide(r, 'rejected')">Not recommended</button>
        <button v-if="r.reviewStatus && r.reviewStatus !== 'pending'" class="btn ghost" :disabled="Boolean(busy)" @click="decide(r, 'pending')">Reset to pending</button>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';

import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { listAssessments, listRecommendations, reviewRecommendation } from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type { AssessmentRecord, BudgetFit, ReviewStatus, TechnologyRecommendation } from '@/types/workspace';

const rows = ref<TechnologyRecommendation[]>([]);
const assessmentsById = ref(new Map<string, AssessmentRecord>());
const notes = reactive<Record<string, string>>({});
const filter = ref<ReviewStatus | 'all'>('pending');
const loading = ref(true); const busy = ref(''); const error = ref(''); const msg = ref('');
const filters = [
  { value: 'pending' as const, label: 'Pending' }, { value: 'approved' as const, label: 'Approved' },
  { value: 'rejected' as const, label: 'Not recommended' }, { value: 'all' as const, label: 'All' }
];
const status = (r: TechnologyRecommendation) => r.reviewStatus ?? 'pending';
const count = (f: ReviewStatus | 'all') => rows.value.filter((r) => f === 'all' || status(r) === f).length;
type AssessmentFact = [label: string, value: string];

function assessmentFacts(assessment?: AssessmentRecord): AssessmentFact[] {
  if (!assessment?.answers) return [];
  const { answers } = assessment;
  const guided = answers.guided;
  const capacity = guided?.capacity;
  const budget = guided?.budgetPhp;
  const facts: AssessmentFact[] = [
    ['Industry', assessment.industry ?? ''],
    ['Product or service', guided?.product ?? ''],
    ['Current process', guided?.process ?? ''],
    ['Main bottleneck', guided?.bottleneck ?? ''],
    ['Current equipment', guided?.equipment ?? ''],
    ['Production capacity', capacity ? [capacity.amount, capacity.unit, capacity.period && 'per ' + capacity.period.toLowerCase()].filter(Boolean).join(' ') : ''],
    ['Power supply', guided?.availablePower ?? ''],
    ['Workspace', guided?.workspace ?? ''],
    ['Working conditions', guided?.environmentalConditions?.join(', ') ?? ''],
    ['Reported budget', typeof budget === 'number' && Number.isFinite(budget) ? '₱' + budget.toLocaleString('en-PH') : ''],
    ['Production challenges', answers.productionChallenges?.join(', ') ?? ''],
    ['Business goals', answers.goals?.join(', ') ?? '']
  ];
  return facts.filter(([, value]) => value.trim());
}

const budgetLabels: Record<BudgetFit, string> = {
  within: 'Within the reported budget',
  stretch: 'Slightly above the reported budget',
  beyond: 'Above the reported budget',
  unknown: 'Confirm the available budget'
};

const visible = computed(() =>
  rows.value.filter((r) => filter.value === 'all' || status(r) === filter.value).map((r) => {
    const assessment = assessmentsById.value.get(r.assessmentId);
    return { recommendation: r, assessment, facts: assessmentFacts(assessment) };
  })
);

async function load() {
  try {
    const [recs, assessments] = await Promise.all([listRecommendations(), listAssessments()]);
    assessmentsById.value = new Map(assessments.filter((a) => a.id).map((a) => [a.id!, a]));
    rows.value = recs;
    recs.forEach((r) => (notes[r.id!] = r.reviewNote ?? ''));
  } catch (e) { error.value = asError(e); } finally { loading.value = false; }
}
async function decide(r: TechnologyRecommendation, s: ReviewStatus) {
  if (busy.value || !r.id) return;
  busy.value = r.id!; error.value = ''; msg.value = '';
  try {
    await reviewRecommendation(r.id!, s, notes[r.id!] ?? '');
    r.reviewStatus = s; r.reviewNote = notes[r.id!];
    msg.value = `“${r.title}” marked ${s}.`;
  } catch (e) { error.value = asError(e); } finally { busy.value = ''; }
}
onMounted(load);
</script>
<style scoped src="./panel.css"></style>
<style scoped>
.recommendation-details { margin-block: 12px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); }
.recommendation-details > summary { padding: 12px; color: var(--mp-accent); font-weight: 650; }
.recommendation-details summary { cursor: pointer; }
.review-evidence { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 0 12px 12px; }
.review-evidence section { padding: 12px; min-width: 0; overflow-wrap: anywhere; background: var(--mp-surface-subtle); border-radius: var(--mp-radius-md); }
.review-evidence h5 { margin: 0 0 8px; font-size: var(--mp-text-body); }
.review-evidence ul { margin: 0 0 12px; padding-inline-start: 20px; }
.review-evidence li + li { margin-top: 5px; }
.fact-list { display: grid; gap: 8px; margin: 0 0 10px; }
.fact-list dt { font-weight: 650; }
.fact-list dd { margin: 2px 0 0; color: var(--mp-muted); }
.follow-ups summary { margin-block: 8px; color: var(--mp-accent); }
@container (max-width: 620px) {
  .review-evidence { grid-template-columns: 1fr; }
}
</style>
