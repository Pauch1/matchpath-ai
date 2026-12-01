<template>
  <fieldset class="address">
    <legend>Business address</legend>
    <div class="choices" v-if="regions.length">
      <label class="mp-field">Region
        <select v-model="region" @change="clearArea"><option value="">Select region</option><option v-for="r in regions" :key="r.code" :value="r.code">{{ r.name }}</option></select>
      </label>
      <label class="mp-field">Province or independent city
        <select v-model="area" :disabled="!region" @change="loadArea"><option value="">Select province or city</option><option v-for="a in areas" :key="a.code" :value="a.code">{{ a.name }}</option></select>
      </label>
      <label class="mp-field">City or municipality
        <select v-model="city" :disabled="!cities.length" @change="clearBarangay"><option value="">Select city or municipality</option><option v-for="c in cities" :key="c.code" :value="c.code">{{ c.name }}</option></select>
      </label>
      <label v-if="barangays.length" class="mp-field">Search barangays
        <input v-model="barangayQuery" type="search" placeholder="Type a barangay name" />
      </label>
      <label class="mp-field">Barangay
        <select v-model="barangay" :disabled="!city"><option value="">Select barangay</option><option v-for="b in filteredBarangays" :key="b[0]" :value="b[0]">{{ b[1] }}{{ b[2] ? ' · ' + b[2] : '' }}</option></select>
      </label>
    </div>
    <p v-if="error" role="status">{{ error }}</p>
    <p v-else-if="locationPending" class="address-hint">Select a city or municipality, or type the full address below.</p>
    <p v-if="barangayQuery && !hasBarangayResults" class="address-hint" role="status">No barangays match that search.</p>
    <label v-if="selectedCity" class="mp-field">Street, building, or address details
      <input v-model.trim="details" maxlength="100" placeholder="House number, street, building, or sitio" />
    </label>
    <label class="mp-field">Full business address
      <input :value="modelValue" @input="editAddress" maxlength="200" />
    </label>
  </fieldset>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';

type Place = { code: string; name: string };
type Region = Place & { provinces: Place[]; independent: Place[] };
type City = Place & { barangays: [string, string, string?][] };
defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string]; 'update:locationPending': [value: boolean] }>();
const regions = ref<Region[]>([]);
const region = ref('');
const area = ref('');
const city = ref('');
const barangay = ref('');
const barangayQuery = ref('');
const details = ref('');
const cities = ref<City[]>([]);
const error = ref('');
const selectedRegion = computed(() => regions.value.find((r) => r.code === region.value));
const areas = computed(() => [...(selectedRegion.value?.provinces ?? []), ...(selectedRegion.value?.independent ?? [])]
  .sort((a, b) => a.name.localeCompare(b.name)));
const selectedCity = computed(() => cities.value.find((item) => item.code === city.value));
const barangays = computed(() => selectedCity.value?.barangays ?? []);
const locationPending = computed(() => Boolean(region.value && !selectedCity.value));
const query = computed(() => barangayQuery.value.trim().toLocaleLowerCase());
const matchesSearch = (item: City['barangays'][number]) =>
  [item[1], item[2]].filter(Boolean).join(' ').toLocaleLowerCase().includes(query.value);
const filteredBarangays = computed(() => barangays.value.filter((item) =>
  item[0] === barangay.value || matchesSearch(item)
));
const hasBarangayResults = computed(() => barangays.value.some(matchesSearch));
watch(locationPending, (pending) => emit('update:locationPending', pending));

async function readLocations<T>(path: string): Promise<T> {
  const response = await fetch(import.meta.env.BASE_URL + 'psgc/' + path);
  if (!response.ok) throw new Error('Location data unavailable');
  return response.json();
}
function clearBarangay() {
  barangay.value = '';
  barangayQuery.value = '';
}
function clearArea() {
  area.value = '';
  cities.value = [];
  city.value = '';
  clearBarangay();
  error.value = '';
}
async function loadArea() {
  const code = area.value;
  cities.value = [];
  city.value = '';
  clearBarangay();
  error.value = '';
  if (!code) return;
  try {
    const result = await readLocations<{ cities: City[] }>('areas/' + code + '.json');
    if (area.value !== code) return;
    cities.value = result.cities;
    if (cities.value.length === 1 && cities.value[0].code === code) city.value = code;
  } catch {
    if (area.value === code) error.value = 'Location choices could not load. Enter the full address below.';
  }
}
function editAddress(event: Event) {
  clearArea();
  region.value = '';
  details.value = '';
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}
watch([city, barangay, details], () => {
  if (!selectedCity.value) return;
  const locality = areas.value.find((item) => item.code === area.value);
  const village = barangays.value.find((item) => item[0] === barangay.value);
  emit('update:modelValue', [
    details.value, village?.[1], village?.[2], selectedCity.value.name,
    locality?.code !== city.value ? locality?.name : selectedRegion.value?.name
  ].filter(Boolean).join(', '));
});
onMounted(async () => {
  try {
    regions.value = (await readLocations<{ regions: Region[] }>('index.json')).regions;
  } catch {
    error.value = 'Location choices could not load. Enter the full address below.';
  }
});
</script>
<style scoped>
.address { min-width: 0; margin: 0; border: 1px solid var(--mp-glass-border, #cad8ea); border-radius: 12px; padding: 14px; display: grid; gap: 12px; }
legend { font-weight: 650; padding-inline: 5px; }
.choices { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
select { min-width: 0; }
.address-hint { margin: 0; color: var(--mp-muted); font-size: 14px; }
@media (max-width: 560px) { .choices { grid-template-columns: minmax(0, 1fr); } }
</style>
