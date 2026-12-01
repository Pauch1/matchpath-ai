<template>
  <ion-page>
    <workspace-header title="Business profile" back-href="/msme/dashboard" :show-msme-nav="true" />
    <ion-content class="ion-padding">
      <div class="form-wrap">
        <header class="mp-intro">
          <h1>Business profile</h1>
          <p>Provide accurate details so DOST matching and feasibility screening reflect your operations.</p>
          <div v-if="!initialLoading && !loadError" class="status-row">
            <span class="mp-pill" :class="hasSavedProfile ? 'ok' : 'warn'">
              {{ hasSavedProfile ? 'Profile saved' : 'Not yet saved — review details and save' }}
            </span>
          </div>
        </header>

        <workspace-skeleton v-if="initialLoading" label="Loading your business profile" :cards="2" layout="stack" />

        <div v-else-if="loadError" class="mp-error-box">
          <p role="alert" class="mp-feedback">{{ loadError }}</p>
          <ion-button fill="outline" @click="loadProfile">Try again</ion-button>
        </div>

        <form v-else class="profile-form" novalidate @submit.prevent="save">
          <section class="mp-detail section-card" aria-labelledby="profile-basic-heading">
            <h2 id="profile-basic-heading">Business and contact details</h2>
            <div class="field-grid">
              <label class="mp-field">
                Business name
                <input
                  v-model.trim="form.businessName"
                  required
                  maxlength="120"
                  placeholder="e.g. Romblon Dried Mango Co."
                  :aria-invalid="triedSave && !form.businessName.trim() ? 'true' : undefined"
                />
                <span v-if="triedSave && !form.businessName.trim()" class="mp-inline-error">Enter your business name.</span>
              </label>
              <label class="mp-field">
                Owner / contact person
                <input
                  v-model.trim="form.ownerName"
                  required
                  maxlength="120"
                  placeholder="e.g. Maria Santos"
                  :aria-invalid="triedSave && !form.ownerName.trim() ? 'true' : undefined"
                />
                <span v-if="triedSave && !form.ownerName.trim()" class="mp-inline-error">Enter the owner or contact person.</span>
              </label>
              <label class="mp-field">
                Email
                <input v-model.trim="form.email" type="email" maxlength="120" placeholder="owner@business.ph" />
              </label>
              <label class="mp-field">
                Phone number
                <input v-model.trim="form.phone" type="tel" maxlength="40" placeholder="e.g. 0917 123 4567" />
              </label>
            </div>
            <label class="mp-field">
              Business address
              <input
                v-model.trim="form.address"
                maxlength="200"
                placeholder="Barangay, Municipality, Province (e.g. Odiongan, Romblon)"
              />
            </label>
          </section>

          <section class="mp-detail section-card" aria-labelledby="profile-ops-heading">
            <h2 id="profile-ops-heading">Operations and technology</h2>
            <div class="field-grid">
              <label class="mp-field">
                Industry
                <select
                  v-model="form.industry"
                  required
                  :aria-invalid="triedSave && !form.industry ? 'true' : undefined"
                >
                  <option value="">Select your industry</option>
                  <option v-for="v in industries" :key="v" :value="v">{{ v }}</option>
                </select>
                <span v-if="triedSave && !form.industry" class="mp-inline-error">Choose your primary industry sector.</span>
              </label>
              <label class="mp-field">
                Annual revenue range
                <select v-model="form.annualRevenueRange">
                  <option value="">Select a range (optional)</option>
                  <option v-for="v in revenueRanges" :key="v" :value="v">{{ v }}</option>
                </select>
              </label>
              <label class="mp-field">
                Number of employees
                <input
                  v-model.number="form.employeeCount"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 6"
                />
              </label>
              <label class="mp-field">
                Years operating
                <input
                  v-model.number="form.yearsOperating"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 3"
                />
              </label>
            </div>

            <label class="mp-field">
              Business description
              <textarea
                v-model.trim="form.description"
                rows="3"
                maxlength="400"
                placeholder="Briefly describe what you produce, your main customers, and current production setup."
              />
            </label>

            <fieldset class="tech-checks">
              <legend>Technology currently used</legend>
              <div class="check-grid">
                <label v-for="v in technologies" :key="v">
                  <input v-model="form.technologyUsed" type="checkbox" :value="v" />
                  <span>{{ v }}</span>
                </label>
              </div>
            </fieldset>
          </section>

          <p v-if="error" role="alert" class="mp-feedback">{{ error }}</p>

          <div v-if="success" role="status" class="mp-banner-ok">
            <p><strong>{{ success }}</strong> Next: answer the guided assessment to get DOST-reviewed matches.</p>
            <ion-button router-link="/msme/assessment" size="small">Continue to assessment</ion-button>
          </div>

          <div class="form-actions">
            <ion-button type="submit" expand="block" :disabled="saving">
              {{ saving ? 'Saving…' : 'Save business profile' }}
            </ion-button>
          </div>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, onIonViewWillEnter } from '@ionic/vue';
import { reactive, ref } from 'vue';

import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getCurrentProfile } from '@/services/authService';
import { asError, getBusinessProfile, saveBusinessProfile } from '@/services/workspaceService';

const industries = [
  'Agriculture',
  'Food Processing',
  'Manufacturing',
  'Retail',
  'Tourism and Hospitality',
  'Information Technology',
  'Services',
  'Other'
];
const revenueRanges = [
  'Below ₱300,000',
  '₱300,001–₱3,000,000',
  '₱3,000,001–₱15,000,000',
  'Above ₱15,000,000',
  'Prefer not to say'
];
const technologies = [
  'Smartphone',
  'Computer / Laptop',
  'Internet',
  'POS system',
  'Accounting software',
  'Inventory software',
  'E-commerce platform',
  'Social media',
  'Production equipment',
  'None'
];

const form = reactive({
  businessName: '',
  ownerName: '',
  email: '',
  phone: '',
  address: '',
  industry: '',
  employeeCount: '' as number | '',
  yearsOperating: '' as number | '',
  annualRevenueRange: '',
  description: '',
  technologyUsed: [] as string[]
});

const initialLoading = ref(true);
const hasSavedProfile = ref(false);
const saving = ref(false);
const triedSave = ref(false);
const loadError = ref('');
const error = ref('');
const success = ref('');

async function loadProfile(): Promise<void> {
  if (!hasSavedProfile.value && !form.businessName) initialLoading.value = true;
  loadError.value = '';
  try {
    const [acct, existing] = await Promise.all([getCurrentProfile(), getBusinessProfile()]);
    if (existing) {
      hasSavedProfile.value = true;
      Object.assign(form, {
        ...existing,
        employeeCount: existing.employeeCount ?? '',
        yearsOperating: existing.yearsOperating ?? '',
        technologyUsed: [...(existing.technologyUsed ?? [])]
      });
    } else if (acct) {
      hasSavedProfile.value = false;
      form.ownerName = form.ownerName || acct.fullName;
      form.businessName = form.businessName || acct.organization;
      form.email = form.email || acct.email;
    }
  } catch (e) {
    loadError.value = asError(e);
  } finally {
    initialLoading.value = false;
  }
}

async function save(): Promise<void> {
  if (saving.value) return;
  triedSave.value = true;
  error.value = '';
  success.value = '';

  if (!form.businessName.trim() || !form.ownerName.trim() || !form.industry) {
    error.value = 'Complete your business name, owner/contact person, and industry before saving.';
    return;
  }

  saving.value = true;
  try {
    await saveBusinessProfile({
      businessName: form.businessName.trim(),
      ownerName: form.ownerName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      industry: form.industry,
      employeeCount: typeof form.employeeCount === 'number' && Number.isFinite(form.employeeCount) ? form.employeeCount : 0,
      yearsOperating:
        typeof form.yearsOperating === 'number' && Number.isFinite(form.yearsOperating) ? form.yearsOperating : 0,
      annualRevenueRange: form.annualRevenueRange,
      description: form.description.trim(),
      technologyUsed: [...form.technologyUsed]
    });
    hasSavedProfile.value = true;
    triedSave.value = false;
    success.value = 'Business profile saved.';
  } catch (e) {
    error.value = asError(e);
  } finally {
    saving.value = false;
  }
}

onIonViewWillEnter(loadProfile);
</script>

<style scoped>
.form-wrap { max-width: 780px; margin: 12px auto 28px; display: grid; gap: 16px; }
.status-row { margin-top: 12px; }
.profile-form { display: grid; gap: 16px; }
.section-card { display: grid; gap: 14px; }
.section-card h2 { margin: 0; font-size: var(--mp-text-heading); }
.field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.tech-checks { margin: 0; padding: 14px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); }
.tech-checks legend { padding: 0 6px; font-weight: 600; font-size: var(--mp-text-sm); color: var(--mp-ink); }
.check-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 12px; }
.check-grid label { display: flex; align-items: center; gap: 9px; min-height: 44px; font-size: var(--mp-text-body); font-weight: 400; cursor: pointer; }
.check-grid input { width: 18px; height: 18px; flex: none; accent-color: var(--mp-accent); }
.form-actions { display: grid; }
@media (max-width: 600px) {
  .field-grid, .check-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
