<template>
  <ion-page>
    <workspace-header title="Directory" :back-href="backHref" :show-msme-nav="isMsme" />

    <ion-content class="ion-padding">
      <div class="content">
        <header class="mp-intro"><h1>Find experts and institutions</h1>
        <p>Experts, institutions and support programs. Entries marked “Verified” were confirmed by DOST.</p></header>

        <div class="filters mp-detail">
          <ion-searchbar aria-label="Search the directory" v-model="search" placeholder="Search name, organization, province or expertise" />
          <div class="filter-bar">
            <ion-segment v-model="type" aria-label="Entry type" :scrollable="true">
              <ion-segment-button value="all"><ion-label>All</ion-label></ion-segment-button>
              <ion-segment-button value="expert"><ion-label>Experts</ion-label></ion-segment-button>
              <ion-segment-button value="institution"><ion-label>Institutions</ion-label></ion-segment-button>
              <ion-segment-button value="program"><ion-label>Programs</ion-label></ion-segment-button>
            </ion-segment>
            <label class="province-filter">
              <span>Province / Office</span>
              <select v-model="province">
                <option value="all">All MIMAROPA / National</option>
                <option v-for="p in provinces" :key="p" :value="p">{{ p }}</option>
              </select>
            </label>
          </div>
        </div>

        <div v-if="error" class="mp-error-box">
          <p class="mp-feedback" role="alert">{{ error }}</p>
          <ion-button fill="outline" @click="load">Try again</ion-button>
        </div>
        <workspace-skeleton v-if="loading" label="Loading directory entries" />

        <div class="directory-grid">
        <ion-card v-for="e in filtered" :key="e.id">
          <ion-card-header>
            <p class="dir-meta">
              <span class="dir-type">{{ e.type }}</span>
              <template v-if="e.officeLevel">
                <span aria-hidden="true">·</span>
                <span>{{ e.officeLevel }}</span>
              </template>
              <template v-if="e.province">
                <span aria-hidden="true">·</span>
                <span>{{ e.province }}</span>
              </template>
              <span aria-hidden="true">·</span>
              <span :class="e.verified ? 'dir-verified' : ''">{{ e.verified ? 'Verified' : 'Unverified' }}</span>
            </p>
            <ion-card-title>{{ e.name }}</ion-card-title>
            <ion-card-subtitle>{{ e.organization }}<template v-if="e.department"> · {{ e.department }}</template> · {{ e.location }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <ul v-if="e.expertise?.length" class="expertise" aria-label="Areas of expertise"><li v-for="tag in e.expertise" :key="tag">{{ tag }}</li></ul>
            <p><b>Contact:</b> {{ e.contact }}</p>
          </ion-card-content>
        </ion-card>

        </div>
        <ion-card v-if="!loading && !error && !filtered.length">
          <ion-card-content>
            <p class="empty-copy">No entries found. {{ isAdmin ? 'Add the first one below.' : 'DOST has not published matching entries yet.' }}</p>
            <ion-button v-if="search || type !== 'all'" fill="outline" size="small" @click="clearFilters">Clear filters</ion-button>
          </ion-card-content>
        </ion-card>

        <!-- Admin-only: manage the directory -->
        <ion-card v-if="isAdmin">
          <ion-card-header><ion-card-title>Add directory entry</ion-card-title></ion-card-header>
          <ion-card-content>
            <ion-item><ion-select label="Type" label-placement="stacked" v-model="form.type">
              <ion-select-option value="expert">Expert</ion-select-option>
              <ion-select-option value="institution">Institution</ion-select-option>
              <ion-select-option value="program">Program</ion-select-option>
            </ion-select></ion-item>
            <ion-item><ion-input label="Name" label-placement="stacked" v-model="form.name" /></ion-item>
            <ion-item><ion-input label="Organization" label-placement="stacked" v-model="form.organization" /></ion-item>
            <ion-item><ion-input label="Expertise (comma-separated)" label-placement="stacked" v-model="expertiseText" /></ion-item>
            <ion-item><ion-input label="Location" label-placement="stacked" v-model="form.location" /></ion-item>
            <ion-item><ion-input label="Contact (email / phone)" label-placement="stacked" v-model="form.contact" /></ion-item>
            <ion-item><ion-checkbox v-model="form.verified" label-placement="end">Verified by DOST</ion-checkbox></ion-item>
            <ion-button :disabled="saving || !form.name.trim() || !form.contact.trim()" @click="add">{{ saving ? 'Saving…' : 'Add entry' }}</ion-button>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { computed, onMounted, reactive, ref } from 'vue';
import {
  IonPage, IonContent, IonSearchbar,
  IonSegment, IonSegmentButton, IonLabel, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle,
  IonCardContent, IonItem, IonInput, IonSelect, IonSelectOption, IonCheckbox, IonButton
} from '@ionic/vue';
import { getCurrentProfile } from '@/services/authService';
import { addDirectoryEntry, listDirectory } from '@/services/knowledgeService';
import { asError } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { DirectoryEntry, DirectoryType } from '@/types/workspace';

const entries = ref<DirectoryEntry[]>([]);
const search = ref('');
const type = ref<'all' | DirectoryType>('all');
const province = ref('all');
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const isAdmin = ref(false);
const isMsme = ref(false);
const backHref = ref('/home');
const expertiseText = ref('');
const form = reactive({ type: 'expert' as DirectoryType, name: '', organization: '', location: '', contact: '', verified: false });

const provinces = computed(() =>
  [...new Set(entries.value.map((e) => e.province).filter((p): p is string => Boolean(p)))].sort()
);

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return entries.value.filter(
    (e) =>
      (type.value === 'all' || e.type === type.value) &&
      (province.value === 'all' || e.province === province.value) &&
      (!q || [e.name, e.organization, e.location, e.province, e.department, ...(e.expertise ?? [])].join(' ').toLowerCase().includes(q))
  );
});

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const profile = await getCurrentProfile();
    if (profile) {
      isAdmin.value = profile.role === 'admin';
      isMsme.value = profile.role === 'msme';
      backHref.value = DASHBOARD_ROUTES[profile.role];
    }
    entries.value = await listDirectory();
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

function clearFilters(): void {
  search.value = '';
  type.value = 'all';
  province.value = 'all';
}

async function add() {
  saving.value = true;
  error.value = '';
  try {
    await addDirectoryEntry({
      ...form,
      name: form.name.trim(),
      organization: form.organization.trim(),
      location: form.location.trim(),
      contact: form.contact.trim(),
      expertise: expertiseText.value.split(',').map((x) => x.trim()).filter(Boolean)
    });
    Object.assign(form, { name: '', organization: '', location: '', contact: '', verified: false });
    expertiseText.value = '';
    entries.value = await listDirectory();
  } catch (e) {
    error.value = asError(e);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.content { max-width: 920px; margin: 20px auto; }
.content > p { color: var(--mp-muted); }
.filters { display: grid; gap: 10px; margin: 12px 0; min-width: 0; }
.filter-bar { display: grid; gap: 10px; min-width: 0; }
.filter-bar ion-segment { max-width: 100%; min-width: 0; }
.province-filter { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-muted); min-width: 0; }
.province-filter select { flex: 1; min-width: 0; max-width: 100%; min-height: 40px; padding: 6px 10px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface); color: var(--mp-ink); font: inherit; }
ion-card { margin: 14px 0; }
.dir-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 6px; font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-muted); }
.dir-type { color: var(--mp-accent); text-transform: capitalize; }
.dir-verified { color: var(--mp-ok-ink); }
.directory-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 14px; margin-block: 16px; }
.directory-grid ion-card { margin: 0; }
.expertise { display: flex; flex-wrap: wrap; gap: 6px 12px; list-style: none; margin: 0 0 12px; padding: 10px 0; border-block: 1px solid var(--mp-border); }
.expertise li { color: var(--mp-ink); font-size: var(--mp-text-sm); font-weight: 600; }
.expertise li + li::before { content: '·'; margin-right: 12px; color: var(--mp-muted); font-weight: 400; }
.empty-copy { margin: 0 0 10px; }
</style>
