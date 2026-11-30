<template>
  <dl class="facts">
    <div>
      <dt>Product or service</dt>
      <dd>{{ assessment.product }}</dd>
    </div>
    <div>
      <dt>Current process</dt>
      <dd>{{ assessment.process }}</dd>
    </div>
    <div>
      <dt>Main problem</dt>
      <dd>{{ assessment.bottleneck }}</dd>
    </div>
    <div v-if="assessment.equipment">
      <dt>Equipment and tools</dt>
      <dd>{{ assessment.equipment }}</dd>
    </div>
    <div v-if="assessment.capacity">
      <dt>Current capacity</dt>
      <dd>{{ assessment.capacity.amount }} {{ assessment.capacity.unit }} per {{ assessment.capacity.period.toLowerCase() }}</dd>
    </div>
    <div>
      <dt>Power and space</dt>
      <dd>{{ assessment.availablePower }} · {{ assessment.workspace }}</dd>
    </div>
    <div v-if="assessment.environmentalConditions.length">
      <dt>Site conditions</dt>
      <dd>{{ assessment.environmentalConditions.join(', ') }}</dd>
    </div>
    <div>
      <dt>Budget</dt>
      <dd>{{ budget }}</dd>
    </div>
    <div v-for="item in assessment.followUps" :key="item.id">
      <dt>{{ item.question }}<small>{{ item.origin === 'deepseek' ? 'DeepSeek follow-up' : 'Guided follow-up' }}</small></dt>
      <dd>{{ item.answer }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { GuidedAssessment } from '@/types/workspace';

const props = defineProps<{ assessment: GuidedAssessment; budgetLabel?: string }>();
const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const budget = computed(() => props.assessment.budgetPhp === null
  ? props.budgetLabel || 'Not yet determined'
  : pesos.format(props.assessment.budgetPhp)
);
</script>

<style scoped>
.facts { display: grid; gap: 10px; margin: 0; }
.facts > div { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.2fr); gap: 10px; border-top: 1px solid var(--mp-border); padding: 10px 0; }
.facts dt { font-weight: 650; }
.facts dt small { display: block; margin-top: 4px; color: var(--mp-muted); font-weight: 400; }
.facts dd { margin: 0; color: var(--mp-muted); }
@media (max-width: 570px) {
  .facts > div { grid-template-columns: minmax(0, 1fr); }
}
</style>
