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
            <philippine-address-picker v-model="form.address" v-model:location-pending="addressSelectionPending" />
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

          <section class="mp-detail section-card" aria-labelledby="profile-eligibility-heading">
            <h2 id="profile-eligibility-heading">DOST SETUP eligibility and registration</h2>
            <div class="field-grid">
              <label class="mp-field">
                Business registration
                <select v-model="form.registrationType">
                  <option value="">Select registration type</option>
                  <option value="DTI">DTI (Sole Proprietorship)</option>
                  <option value="SEC">SEC (Corporation / Partnership)</option>
                  <option value="CDA">CDA (Cooperative)</option>
                  <option value="Unregistered">Not yet registered</option>
                </select>
              </label>
              <label class="mp-field">
                FDA-LTO / Product clearance (if food or health)
                <select v-model="form.hasFdaLto">
                  <option value="">Select FDA-LTO status</option>
                  <option value="yes">Active FDA-LTO / clearance</option>
                  <option value="in-progress">In progress / planning</option>
                  <option value="na">Not applicable</option>
                </select>
              </label>
            </div>
            <div class="check-grid">
              <label>
                <input v-model="form.filipinoOwned" type="checkbox" />
                <span>100% wholly owned by Filipino citizen(s)</span>
              </label>
              <label>
                <input v-model="form.hasLguPermit" type="checkbox" />
                <span>Valid LGU Business Permit (Mayor’s Permit)</span>
              </label>
              <label>
                <input v-model="form.priorDostAssistance" type="checkbox" />
                <span>Previously assisted under DOST SETUP (Phase 2+ renewal)</span>
              </label>
            </div>

            <p v-if="form.priorDostAssistance" class="phase-carry-note" role="status">
              <strong>Phase 2+ renewal carry-over:</strong> Permanent Phase 1 registrations (DTI/SEC/CDA and BIR Form 2303)
              carry over; upload your updated annual Mayor’s Permit and latest Financial Statements below.
            </p>

            <!-- Interview-Verified Requirement Proof Uploads (carried straight into SETUP Application) -->
            <div class="proof-upload-panel" aria-labelledby="proof-upload-heading">
              <div class="proof-head">
                <div>
                  <h3 id="proof-upload-heading">Upload DOST registration &amp; permit requirements</h3>
                  <p class="proof-sub">
                    Upload PDF or image copies (max 2.5 MB each). Files uploaded here carry over automatically into your DOST SETUP application checklist.
                  </p>
                </div>
                <span class="mp-pill" :class="uploadedCount > 0 ? 'ok' : ''">
                  {{ uploadedCount }}/{{ requirementSlots.length }} uploaded
                </span>
              </div>

              <p v-if="uploadNotice" role="status" class="upload-ok">{{ uploadNotice }}</p>
              <p v-if="uploadError" role="alert" class="mp-feedback">{{ uploadError }}</p>

              <div class="proof-rows">
                <article v-for="slot in requirementSlots" :key="slot.key" class="proof-row">
                  <div class="proof-meta">
                    <div class="proof-title-line">
                      <strong>{{ slot.label }}</strong>
                      <span v-if="form.priorDostAssistance && slot.permanent" class="mp-pill ok">Carry-over eligible</span>
                      <span v-else-if="profileDocs[slot.key]" class="mp-pill ok">Uploaded</span>
                    </div>
                    <small>{{ slot.hint }}</small>
                    <div v-if="profileDocs[slot.key]" class="proof-file-line">
                      <span>File: <b>{{ profileDocs[slot.key].fileName }}</b></span>
                      <a :href="proofHref(profileDocs[slot.key].fileUrl)" target="_blank" rel="noopener">View proof</a>
                    </div>
                  </div>
                  <label class="upload-trigger" :class="{ disabled: uploadingKey === slot.key }">
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      :disabled="uploadingKey === slot.key"
                      @change="onProofSelect(slot.key, $event)"
                    />
                    <span>
                      {{ uploadingKey === slot.key ? 'Uploading…' : profileDocs[slot.key] ? 'Replace file' : 'Upload PDF / Image' }}
                    </span>
                  </label>
                </article>
              </div>
            </div>

            <!-- Show DOST SETUP Pre-Screen only once the user starts entering eligibility/profile facts -->
            <div v-if="hasEligibilityInput" class="eligibility-box" :class="eligibilityPreview.status" role="status">
              <div class="eligibility-head">
                <strong>DOST SETUP Pre-Screen</strong>
                <span
                  class="mp-pill"
                  :class="eligibilityPreview.status === 'eligible' ? 'ok' : eligibilityPreview.status === 'conditional' ? 'warn' : 'danger'"
                >
                  {{
                    eligibilityPreview.status === 'eligible'
                      ? 'SETUP-Eligible'
                      : eligibilityPreview.status === 'conditional'
                        ? 'Conditional · PSTO Check'
                        : 'Alternative Program Recommended'
                  }}
                </span>
              </div>
              <p>{{ eligibilityPreview.summary }}</p>
              <ul v-if="eligibilityPreview.checks.length" class="eligibility-checks">
                <li v-for="c in eligibilityPreview.checks" :key="c.key" :class="{ passed: c.passed }">
                  <span>{{ c.passed ? 'Pass' : 'Check' }}</span>
                  <div>
                    <strong>{{ c.label }}</strong>
                    <small>{{ c.detail }}</small>
                  </div>
                </li>
              </ul>
              <p class="recommended-programs">
                <b>Suggested DOST track:</b> {{ eligibilityPreview.recommendedPrograms.join(' · ') }}
              </p>
            </div>
            <p v-else class="prescreen-placeholder">
              Select your registration type, ownership, permits, and industry above to preview your live DOST SETUP pre-screen.
            </p>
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
import { computed, reactive, ref } from 'vue';
import PhilippineAddressPicker from '@/components/PhilippineAddressPicker.vue';

import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getSessionToken } from '@/services/apiClient';
import { getCurrentProfile } from '@/services/authService';
import { evaluateSetupEligibility } from '@/services/dostWorkflow';
import {
  asError,
  getBusinessProfile,
  saveBusinessProfile,
  uploadProfileDocumentProof
} from '@/services/workspaceService';
import type { ProfileDocumentProof } from '@/types/workspace';

const industries = [
  'Agriculture',
  'Food Processing',
  'Marine and Aquaculture',
  'Manufacturing',
  'Metals and Engineering',
  'Furniture',
  'Gifts, Decors, and Handicrafts',
  'Health and Wellness',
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

const requirementSlots = [
  {
    key: 'business-registration',
    label: 'DTI / SEC / CDA Registration Certificate',
    hint: 'Core DOST SETUP legal registration requirement (reused across Phase 2+ renewals).',
    permanent: true
  },
  {
    key: 'bir-registration',
    label: 'BIR Certificate of Registration (Form 2303)',
    hint: 'Validated in DOST-MIMAROPA SETUP beneficiary interviews (reused across Phase 2+ renewals).',
    permanent: true
  },
  {
    key: 'lgu-permit',
    label: 'Valid LGU Business Permit (Mayor’s Permit)',
    hint: 'Current-year municipal/city business permit (refreshed annually for renewals).',
    permanent: false
  },
  {
    key: 'barangay-permit',
    label: 'Barangay Business Clearance / Permit',
    hint: 'Helpful initial proof for solo/micro workshops transitioning into full SETUP registration.',
    permanent: false
  },
  {
    key: 'historical-fs-3yr',
    label: 'Financial Statements (3-Year Historical FS / Latest ITR)',
    hint: 'Used during DOST financial screening & 3-year payback review (refreshed for Phase 2+).',
    permanent: false
  },
  {
    key: 'board-res-or-fda',
    label: 'FDA-LTO / Product Clearance or Board Resolution',
    hint: 'Optional if non-food sole proprietorship; upload FDA-LTO (food/health) or Board Resolution (SEC/CDA).',
    permanent: false
  }
] as const;

const addressSelectionPending = ref(false);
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
  technologyUsed: [] as string[],
  filipinoOwned: false,
  registrationType: '' as '' | 'DTI' | 'SEC' | 'CDA' | 'Unregistered',
  hasLguPermit: false,
  hasFdaLto: '' as '' | 'yes' | 'in-progress' | 'na',
  priorDostAssistance: false
});

const profileDocs = ref<Record<string, ProfileDocumentProof>>({});
const uploadingKey = ref('');
const uploadNotice = ref('');
const uploadError = ref('');

const uploadedCount = computed(() =>
  requirementSlots.filter((slot) => Boolean(profileDocs.value[slot.key])).length
);

const hasEligibilityInput = computed(() =>
  Boolean(
    hasSavedProfile.value ||
      form.registrationType ||
      form.hasFdaLto ||
      form.filipinoOwned ||
      form.hasLguPermit ||
      form.priorDostAssistance ||
      form.industry ||
      (typeof form.yearsOperating === 'number' && form.yearsOperating > 0)
  )
);

const eligibilityPreview = computed(() =>
  evaluateSetupEligibility({
    ownerUid: '',
    businessName: form.businessName,
    ownerName: form.ownerName,
    email: form.email,
    phone: form.phone,
    address: form.address,
    industry: form.industry,
    employeeCount: typeof form.employeeCount === 'number' ? form.employeeCount : 0,
    yearsOperating: typeof form.yearsOperating === 'number' ? form.yearsOperating : 0,
    annualRevenueRange: form.annualRevenueRange,
    description: form.description,
    technologyUsed: form.technologyUsed,
    filipinoOwned: form.filipinoOwned,
    registrationType: form.registrationType || undefined,
    hasLguPermit: form.hasLguPermit,
    hasFdaLto: form.hasFdaLto || undefined,
    priorDostAssistance: form.priorDostAssistance,
    createdAt: '',
    updatedAt: ''
  })
);

const initialLoading = ref(true);
const hasSavedProfile = ref(false);
const saving = ref(false);
const triedSave = ref(false);
const loadError = ref('');
const error = ref('');
const success = ref('');

function proofHref(url: string): string {
  const token = getSessionToken();
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

async function onProofSelect(docKey: string, event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploadingKey.value) return;
  if (file.size > 2_500_000) {
    uploadError.value = 'Selected file is larger than 2.5 MB. Please upload a smaller PDF or image.';
    return;
  }

  uploadingKey.value = docKey;
  uploadError.value = '';
  uploadNotice.value = '';
  try {
    const dataBase64 = await readFileAsBase64(file);
    const updated = await uploadProfileDocumentProof(docKey, {
      fileName: file.name,
      mimeType: file.type || 'application/pdf',
      dataBase64
    });
    profileDocs.value = { ...(updated.profileDocuments ?? {}) };
    if (docKey === 'lgu-permit') form.hasLguPermit = true;
    uploadNotice.value = `Uploaded "${file.name}". It will automatically attach to your DOST SETUP checklist.`;
  } catch (e) {
    uploadError.value = asError(e);
  } finally {
    uploadingKey.value = '';
  }
}

async function loadProfile(): Promise<void> {
  if (!hasSavedProfile.value && !form.businessName) initialLoading.value = true;
  loadError.value = '';
  try {
    const [acct, existing] = await Promise.all([getCurrentProfile(), getBusinessProfile()]);
    if (existing) {
      hasSavedProfile.value = true;
      profileDocs.value = { ...(existing.profileDocuments ?? {}) };
      Object.assign(form, {
        ...existing,
        employeeCount: existing.employeeCount ?? '',
        yearsOperating: existing.yearsOperating ?? '',
        technologyUsed: [...(existing.technologyUsed ?? [])],
        filipinoOwned: existing.filipinoOwned ?? false,
        registrationType: existing.registrationType ?? '',
        hasLguPermit: existing.hasLguPermit ?? false,
        hasFdaLto: existing.hasFdaLto ?? '',
        priorDostAssistance: existing.priorDostAssistance ?? false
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

  if (addressSelectionPending.value) {
    error.value = 'Select a city or municipality, or enter the full business address, before saving.';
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
      technologyUsed: [...form.technologyUsed],
      filipinoOwned: form.filipinoOwned,
      registrationType: form.registrationType || undefined,
      hasLguPermit: form.hasLguPermit,
      hasFdaLto: form.hasFdaLto || undefined,
      priorDostAssistance: form.priorDostAssistance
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

.phase-carry-note {
  margin: 0;
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-accent-soft);
  color: var(--mp-ink);
  font-size: var(--mp-text-sm);
  line-height: 1.45;
}
.proof-upload-panel {
  padding: 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface-subtle);
  display: grid;
  gap: 12px;
}
.proof-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}
.proof-head h3 {
  margin: 0;
  font-size: var(--mp-text-body);
  font-weight: 700;
  color: var(--mp-ink);
}
.proof-sub {
  margin: 3px 0 0;
  font-size: var(--mp-text-sm);
  color: var(--mp-muted);
  line-height: 1.45;
}
.upload-ok {
  margin: 0;
  padding: 9px 12px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-ok-bg);
  color: var(--mp-ok-ink);
  font-size: var(--mp-text-sm);
  font-weight: 600;
}
.proof-rows {
  display: grid;
  gap: 8px;
}
.proof-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
}
.proof-meta {
  display: grid;
  gap: 3px;
  min-width: 0;
  flex: 1 1 260px;
}
.proof-title-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: var(--mp-text-sm);
  color: var(--mp-ink);
}
.proof-meta small {
  font-size: 0.8rem;
  color: var(--mp-muted);
  line-height: 1.4;
}
.proof-file-line {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.82rem;
  color: var(--mp-ink);
}
.proof-file-line a {
  color: var(--mp-accent);
  font-weight: 700;
}
.upload-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 0 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-accent);
  background: var(--mp-glass-strong);
  color: var(--mp-accent);
  font-size: var(--mp-text-sm);
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 180ms cubic-bezier(0.22, 1, 0.36, 1), color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.upload-trigger:hover {
  background: var(--mp-accent);
  color: #ffffff;
}
.upload-trigger input {
  display: none;
}
.upload-trigger.disabled {
  opacity: 0.55;
  pointer-events: none;
}
.prescreen-placeholder {
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--mp-radius-md);
  border: 1px dashed var(--mp-border);
  color: var(--mp-muted);
  font-size: var(--mp-text-sm);
}

.eligibility-box { padding: 14px; border-radius: var(--mp-radius-md); border: 1px solid var(--mp-border); background: var(--mp-surface-subtle); display: grid; gap: 10px; }
.eligibility-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.eligibility-box p { margin: 0; font-size: var(--mp-text-body); color: var(--mp-ink); line-height: 1.5; }
.eligibility-checks { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
.eligibility-checks li { display: flex; align-items: flex-start; gap: 10px; font-size: var(--mp-text-sm); }
.eligibility-checks li > span { flex: none; padding: 2px 8px; border-radius: var(--mp-radius-sm); font-weight: 700; background: var(--mp-warn-bg); color: var(--mp-warn-ink); }
.eligibility-checks li.passed > span { background: var(--mp-ok-bg); color: var(--mp-ok-ink); }
.eligibility-checks li strong { display: block; color: var(--mp-ink); }
.eligibility-checks li small { display: block; color: var(--mp-muted); }
.recommended-programs { font-size: var(--mp-text-sm); color: var(--mp-muted); }
.form-actions { display: grid; }
@media (max-width: 600px) {
  .field-grid, .check-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
