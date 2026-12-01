<template>
  <dl class="facts">
    <div v-if="assessment.assistanceTypes?.length">
      <dt>{{ t.assistanceTypes }}</dt>
      <dd>{{ assessment.assistanceTypes.map(assistanceLabel).join(', ') }}</dd>
    </div>
    <div v-if="assessment.product">
      <dt>{{ t.product }}</dt>
      <dd>{{ assessment.product }}</dd>
    </div>
    <div v-if="assessment.process">
      <dt>{{ t.process }}</dt>
      <dd>{{ assessment.process }}</dd>
    </div>
    <div v-if="assessment.bottleneck">
      <dt>{{ t.bottleneck }}</dt>
      <dd>{{ assessment.bottleneck }}</dd>
    </div>
    <div v-if="assessment.equipment">
      <dt>{{ t.equipment }}</dt>
      <dd>{{ assessment.equipment }}</dd>
    </div>
    <div v-if="assessment.capacity">
      <dt>{{ t.capacity }}</dt>
      <dd>{{ assessment.capacity.amount }} {{ assessment.capacity.unit }} {{ t.per }} {{ periodLabel(assessment.capacity.period) }}</dd>
    </div>
    <div v-if="assessment.availablePower || assessment.workspace">
      <dt>{{ t.powerAndSpace }}</dt>
      <dd>{{ powerLabel(assessment.availablePower) }} · {{ spaceLabel(assessment.workspace) }}</dd>
    </div>
    <div v-if="assessment.environmentalConditions.length">
      <dt>{{ t.siteConditions }}</dt>
      <dd>{{ assessment.environmentalConditions.map(conditionLabel).join(', ') }}</dd>
    </div>
    <div v-if="assessment.budgetPhp !== null || !assessment.assistanceTypes?.length || assessment.assistanceTypes.includes('equipment') || assessment.assistanceTypes.includes('digital-tools')">
      <dt>{{ t.budget }}</dt>
      <dd>{{ budget }}</dd>
    </div>
    <div v-if="assessment.rawMaterialSupply">
      <dt>{{ t.rawMaterial }}</dt>
      <dd>{{ supplyLabels[assessment.rawMaterialSupply] || assessment.rawMaterialSupply }}</dd>
    </div>
    <div v-if="assessment.wasteDisposalReady">
      <dt>{{ t.waste }}</dt>
      <dd>{{ wasteLabels[assessment.wasteDisposalReady] || assessment.wasteDisposalReady }}</dd>
    </div>
    <div v-if="assessment.counterpartEquityReady">
      <dt>{{ t.counterpart }}</dt>
      <dd>{{ counterpartLabels[assessment.counterpartEquityReady] || assessment.counterpartEquityReady }}</dd>
    </div>
    <div v-for="item in assessment.followUps" :key="item.id">
      <dt>{{ item.question }}<small>{{ item.origin === 'deepseek' ? t.aiFollowUp : t.guidedFollowUp }}</small></dt>
      <dd>{{ item.answer }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { AssessmentLang } from '@/services/assessmentQuestionBank';
import type { GuidedAssessment } from '@/types/workspace';

const props = defineProps<{ assessment: GuidedAssessment; budgetLabel?: string; lang?: AssessmentLang }>();
const isTl = computed(() => props.lang === 'tl');

const t = computed(() =>
  isTl.value
    ? {
        assistanceTypes: 'Hinihiling na tulong sa DOST',
        product: 'Produkto o serbisyo',
        process: 'Kasalukuyang proseso',
        bottleneck: 'Pangunahing problema',
        equipment: 'Mga kagamitan at makina',
        capacity: 'Kasalukuyang kapasidad',
        per: 'kada',
        powerAndSpace: 'Kuryente at espasyo',
        siteConditions: 'Kondisyon sa lugar o panahon',
        budget: 'Badyet',
        rawMaterial: 'Suplay ng hilaw na materyales',
        waste: 'Kahandaan sa pagtatapon ng basura',
        counterpart: 'Counterpart at pondo sa operasyon',
        aiFollowUp: 'Tanong mula sa AI',
        guidedFollowUp: 'Gabay na tanong',
        undetermined: 'Hindi pa tiyak'
      }
    : {
        assistanceTypes: 'DOST support requested',
        product: 'Product or service',
        process: 'Current process',
        bottleneck: 'Main problem',
        equipment: 'Equipment and tools',
        capacity: 'Current capacity',
        per: 'per',
        powerAndSpace: 'Power and space',
        siteConditions: 'Site conditions',
        budget: 'Budget',
        rawMaterial: 'Raw material supply',
        waste: 'Waste disposal readiness',
        counterpart: 'Counterpart & working capital',
        aiFollowUp: 'AI follow-up',
        guidedFollowUp: 'Guided follow-up',
        undetermined: 'Not yet determined'
      }
);

const supplyLabels = computed<Record<string, string>>(() =>
  isTl.value
    ? { stable: 'Matatag buong taon', seasonal: 'Pana-panahon lang', constrained: 'Limitado o hindi tiyak' }
    : { stable: 'Stable year-round', seasonal: 'Seasonal availability', constrained: 'Constrained or uncertain' }
);
const wasteLabels = computed<Record<string, string>>(() =>
  isTl.value
    ? { compliant: 'Handa / may plano na', 'needs-plan': 'Kailangan pa ng plano sa basura', na: 'Hindi angkop' }
    : { compliant: 'Compliant / plan in place', 'needs-plan': 'Needs waste disposal plan', na: 'Not applicable' }
);
const counterpartLabels = computed<Record<string, string>>(() =>
  isTl.value
    ? { yes: 'Handa (instalasyon at materyales)', partial: 'May bahagyang pondo', no: 'Hindi pa handa' }
    : { yes: 'Ready (installation & materials)', partial: 'Partial buffer available', no: 'Not yet ready' }
);

const periodTl: Record<string, string> = {
  batch: 'batch',
  day: 'araw',
  week: 'linggo',
  month: 'buwan',
  season: 'panahon'
};
const powerTl: Record<string, string> = {
  'Power supply not verified': 'Hindi pa nasusuri ang kuryente',
  'Standard outlet available': 'May karaniwang saksakan',
  'Dedicated supply available': 'May nakalaang linya ng kuryente',
  'Power supply is unreliable': 'Madalas mawalan o hindi matatag ang kuryente',
  'No mains power': 'Walang pangunahing linya ng kuryente',
  'Power is not relevant': 'Hindi kailangan ng kuryente'
};
const spaceTl: Record<string, string> = {
  'Space not yet confirmed': 'Hindi pa tiyak ang espasyo',
  'Dedicated space available': 'May nakalaang espasyo',
  'Shared workspace': 'Pinagsasaluhang lugar ng trabaho',
  'Limited space': 'Limitado ang espasyo',
  'No physical setup needed': 'Hindi kailangan ng pisikal na puwesto'
};
const conditionTl: Record<string, string> = {
  'High humidity': 'Mataas ang halumigmig (humidity)',
  'Extreme heat': 'Matinding init',
  'Heavy rain or flooding': 'Malakas na ulan o baha',
  'Seasonal supply or demand': 'Pana-panahong suplay o demand',
  'Limited water supply': 'Limitado ang suplay ng tubig'
};

const assistanceEn: Record<string, string> = {
  equipment: 'Equipment / Process Upgrade (SETUP)',
  'lab-testing': 'Lab Testing & Shelf-Life Analysis (RSTL / OneLab)',
  packaging: 'Packaging & Labeling Design (ITDI)',
  'training-food-safety': 'Food Safety / Skills Training',
  consultancy: 'Technical Consultancy (MPEX / CAPE)',
  'patent-ip': 'Patent / Utility Model / IP Filing (DOST-TAPI)',
  'digital-tools': 'Digital Tools & oneStore.ph'
};
const assistanceTl: Record<string, string> = {
  equipment: 'Makina / Pag-upgrade ng Proseso (SETUP)',
  'lab-testing': 'Laboratory Testing at Shelf-Life (RSTL / OneLab)',
  packaging: 'Disenyo ng Packaging at Label (ITDI)',
  'training-food-safety': 'Food Safety / Skills Training',
  consultancy: 'Teknikal na Konsultasyon (MPEX / CAPE)',
  'patent-ip': 'Patent / Utility Model / IP Filing (DOST-TAPI)',
  'digital-tools': 'Digital Tools at oneStore.ph'
};

const assistanceLabel = (v: string) => (isTl.value ? assistanceTl[v] ?? v : assistanceEn[v] ?? v);
const periodLabel = (p: string) => (isTl.value ? periodTl[p.toLowerCase()] ?? p.toLowerCase() : p.toLowerCase());
const powerLabel = (v: string) => (isTl.value ? powerTl[v] ?? v : v);
const spaceLabel = (v: string) => (isTl.value ? spaceTl[v] ?? v : v);
const conditionLabel = (v: string) => (isTl.value ? conditionTl[v] ?? v : v);

const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const budget = computed(() =>
  props.assessment.budgetPhp === null ? props.budgetLabel || t.value.undetermined : pesos.format(props.assessment.budgetPhp)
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
