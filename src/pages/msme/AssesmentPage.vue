<template>
<ion-page><workspace-header title="Business assessment" back-href="/msme/dashboard" />
<ion-content class="ion-padding"><div class="form-wrap"><header class="mp-intro"><h1>Digital readiness assessment</h1><p>Answer based on your current business practices. Your answers are used to calculate a readiness indicator and suggest possible technologies.</p></header>
<fieldset class="mp-form-section"><legend>Current practices</legend><ion-list>
<ion-item><ion-select label="How would you rate your digital maturity?" label-placement="stacked" v-model="a.digitalMaturity"><ion-select-option :value="1">1 — Beginner</ion-select-option><ion-select-option :value="2">2 — Basic</ion-select-option><ion-select-option :value="3">3 — Developing</ion-select-option><ion-select-option :value="4">4 — Advanced</ion-select-option><ion-select-option :value="5">5 — Highly digital</ion-select-option></ion-select></ion-item>
<ion-item><ion-select label="How do you manage inventory?" label-placement="stacked" v-model="a.inventoryManagement"><ion-select-option value="manual">Manual / paper</ion-select-option><ion-select-option value="spreadsheet">Spreadsheet</ion-select-option><ion-select-option value="software">Dedicated software</ion-select-option><ion-select-option value="na">Not applicable</ion-select-option></ion-select></ion-item>
<ion-item><ion-select label="How do you record finances?" label-placement="stacked" v-model="a.accountingMethod"><ion-select-option value="manual">Manual records</ion-select-option><ion-select-option value="spreadsheet">Spreadsheet</ion-select-option><ion-select-option value="software">Accounting software</ion-select-option></ion-select></ion-item>
<ion-item><ion-select label="What is your online presence?" label-placement="stacked" v-model="a.onlinePresence"><ion-select-option value="none">None</ion-select-option><ion-select-option value="social">Social media only</ion-select-option><ion-select-option value="website">Website</ion-select-option><ion-select-option value="ecommerce">E-commerce store</ion-select-option></ion-select></ion-item>
</ion-list></fieldset>
<fieldset class="mp-form-section"><legend>Resources and priorities</legend><ion-list>
<ion-item><ion-select label="Internet connectivity" label-placement="stacked" v-model="a.connectivity"><ion-select-option value="limited">Limited / unreliable</ion-select-option><ion-select-option value="reliable">Reliable</ion-select-option><ion-select-option value="none">No internet access</ion-select-option></ion-select></ion-item>
<ion-item><ion-select label="Available technology budget" label-placement="stacked" v-model="a.budgetRange"><ion-select-option value="low">Below ₱10,000</ion-select-option><ion-select-option value="medium">₱10,000–₱50,000</ion-select-option><ion-select-option value="high">Above ₱50,000</ion-select-option><ion-select-option value="unknown">Not yet determined</ion-select-option></ion-select></ion-item>
<ion-item><ion-select label="Business challenges (select multiple)" label-placement="stacked" v-model="a.productionChallenges" multiple interface="alert"><ion-select-option value="inventory">Inventory tracking</ion-select-option><ion-select-option value="quality">Product / service quality</ion-select-option><ion-select-option value="slow">Slow or repetitive processes</ion-select-option><ion-select-option value="marketing">Finding customers</ion-select-option><ion-select-option value="records">Managing records</ion-select-option></ion-select></ion-item>
<ion-item><ion-select label="Business goals (select multiple)" label-placement="stacked" v-model="a.goals" multiple interface="alert"><ion-select-option value="productivity">Improve productivity</ion-select-option><ion-select-option value="sales">Increase sales</ion-select-option><ion-select-option value="quality">Improve quality</ion-select-option><ion-select-option value="data">Improve business data</ion-select-option><ion-select-option value="online">Expand online</ion-select-option></ion-select></ion-item>
</ion-list></fieldset>
<ion-text color="danger" v-if="error">{{error}}</ion-text><ion-text color="success" v-if="success">{{success}}</ion-text>
<ion-button expand="block" :disabled="saving" @click="submit">{{saving?'Submitting...':'Submit assessment'}}</ion-button>
</div></ion-content></ion-page>
</template>
<script setup lang="ts">
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { reactive,ref } from 'vue';
import { useRouter } from 'vue-router';
import { getBusinessProfile,submitAssessment,asError } from '@/services/workspaceService';
import type { AssessmentAnswers } from '@/types/workspace';
import { IonPage,IonContent,IonList,IonItem,IonSelect,IonSelectOption,IonButton,IonText } from '@ionic/vue';
const a=reactive<AssessmentAnswers>({digitalMaturity:2,inventoryManagement:'manual',accountingMethod:'manual',onlinePresence:'none',productionChallenges:[],connectivity:'limited',budgetRange:'unknown',goals:[]});
const router=useRouter();const saving=ref(false),error=ref(''),success=ref('');
async function submit(){if(saving.value)return;saving.value=true;error.value='';success.value='';try{const profile=await getBusinessProfile();if(!profile)throw new Error('Please register your business profile first.');await submitAssessment({...a},profile.businessName,profile.industry);success.value='Assessment submitted. Opening your technology matches…';await router.push('/msme/technology-matching');}catch(e){error.value=asError(e)}finally{saving.value=false}}
</script>
<style scoped>.form-wrap{max-width:760px;margin:20px auto;display:grid;gap:14px}.form-wrap>p{color:var(--ion-color-medium)}ion-item{margin-bottom:6px;--border-radius:10px}</style>
