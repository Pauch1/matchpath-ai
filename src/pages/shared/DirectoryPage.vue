<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="backHref" /></ion-buttons>
        <ion-title>Experts and Institutions</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="content">
        <h1>Directory</h1>
        <p>Experts, institutions and support programs. Entries marked “Verified” were confirmed by DOST.</p>

        <div class="filters">
          <ion-searchbar v-model="search" placeholder="Search name, organization or expertise" />
          <ion-segment v-model="type">
            <ion-segment-button value="all"><ion-label>All</ion-label></ion-segment-button>
            <ion-segment-button value="expert"><ion-label>Experts</ion-label></ion-segment-button>
            <ion-segment-button value="institution"><ion-label>Institutions</ion-label></ion-segment-button>
            <ion-segment-button value="program"><ion-label>Programs</ion-label></ion-segment-button>
          </ion-segment>
        </div>

        <ion-text color="danger" v-if="error"><p>{{ error }}</p></ion-text>

        <ion-card v-for="e in filtered" :key="e.id">
          <ion-card-header>
            <div class="badges">
              <ion-badge color="primary">{{ e.type }}</ion-badge>
              <ion-badge :color="e.verified ? 'success' : 'medium'">{{ e.verified ? 'Verified' : 'Unverified' }}</ion-badge>
            </div>
            <ion-card-title>{{ e.name }}</ion-card-title>
            <ion-card-subtitle>{{ e.organization }} · {{ e.location }}</ion-card-subtitle>
          </ion-card-header>
          <ion-card-content>
            <p v-if="e.expertise?.length"><b>Expertise:</b> {{ e.expertise.join(', ') }}</p>
            <p><b>Contact:</b> {{ e.contact }}</p>
          </ion-card-content>
        </ion-card>

        <ion-card v-if="!loading && !filtered.length">
          <ion-card-content>No entries found. {{ isAdmin ? 'Add the first one below.' : 'DOST has not published matching entries yet.' }}</ion-card-content>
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
import { computed, onMounted, reactive, ref } from 'vue';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonSearchbar,
  IonSegment, IonSegmentButton, IonLabel, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle,
  IonCardContent, IonBadge, IonText, IonItem, IonInput, IonSelect, IonSelectOption, IonCheckbox, IonButton
} from '@ionic/vue';
import { getCurrentProfile } from '@/services/authService';
import { addDirectoryEntry, listDirectory } from '@/services/knowledgeService';
import { asError } from '@/services/workspaceService';
import { DASHBOARD_ROUTES } from '@/types/auth';
import type { DirectoryEntry, DirectoryType } from '@/types/workspace';

const entries = ref<DirectoryEntry[]>([]);
const search = ref('');
const type = ref<'all' | DirectoryType>('all');
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const isAdmin = ref(false);
const backHref = ref('/home');
const expertiseText = ref('');
const form = reactive({ type: 'expert' as DirectoryType, name: '', organization: '', location: '', contact: '', verified: false });

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase();
  return entries.value.filter(
    (e) =>
      (type.value === 'all' || e.type === type.value) &&
      (!q || [e.name, e.organization, e.location, ...(e.expertise ?? [])].join(' ').toLowerCase().includes(q))
  );
});

async function load() {
  try {
    const profile = await getCurrentProfile();
    if (profile) {
      isAdmin.value = profile.role === 'admin';
      backHref.value = DASHBOARD_ROUTES[profile.role];
    }
    entries.value = await listDirectory();
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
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
.content { max-width: 900px; margin: 20px auto; }
.content > p { color: var(--ion-color-medium); }
.filters { display: grid; gap: 8px; margin: 12px 0; }
ion-card { margin: 14px 0; }
.badges { display: flex; gap: 6px; margin-bottom: 8px; }
</style>
