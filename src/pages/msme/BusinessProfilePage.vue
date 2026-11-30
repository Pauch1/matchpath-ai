<template>
<ion-page><workspace-header title="Business profile" back-href="/msme/dashboard" />
<ion-content class="ion-padding"><div class="form-wrap"><header class="mp-intro"><h1>Business profile</h1><p>Provide accurate information so the assessment can identify relevant support.</p></header>
<workspace-skeleton v-if="initialLoading" label="Loading your business profile" :cards="2" />
<template v-else>
<fieldset class="mp-form-section"><legend>Business and contact details</legend>
<ion-item><ion-input label="Business name" label-placement="stacked" v-model="form.businessName" required/></ion-item>
<ion-item><ion-input label="Owner / contact person" label-placement="stacked" v-model="form.ownerName" required/></ion-item>
<ion-item><ion-input label="Email" type="email" label-placement="stacked" v-model="form.email"/></ion-item>
<ion-item><ion-input label="Phone number" label-placement="stacked" v-model="form.phone"/></ion-item>
<ion-item><ion-input label="Business address" label-placement="stacked" v-model="form.address"/></ion-item>
</fieldset>
<fieldset class="mp-form-section"><legend>Operations and technology</legend>
<ion-item><ion-select label="Industry" label-placement="stacked" v-model="form.industry" interface="popover"><ion-select-option v-for="v in industries" :key="v" :value="v">{{v}}</ion-select-option></ion-select></ion-item>
<ion-item><ion-input label="Number of employees" type="number" label-placement="stacked" v-model.number="form.employeeCount"/></ion-item>
<ion-item><ion-input label="Years operating" type="number" label-placement="stacked" v-model.number="form.yearsOperating"/></ion-item>
<ion-item><ion-select label="Annual revenue range" label-placement="stacked" v-model="form.annualRevenueRange" interface="popover"><ion-select-option v-for="v in revenueRanges" :key="v" :value="v">{{v}}</ion-select-option></ion-select></ion-item>
<ion-item><ion-textarea label="Business description" label-placement="stacked" v-model="form.description" :auto-grow="true"/></ion-item>
<ion-item><ion-select label="Technology currently used" label-placement="stacked" v-model="form.technologyUsed" multiple interface="alert"><ion-select-option v-for="v in technologies" :key="v" :value="v">{{v}}</ion-select-option></ion-select></ion-item>
</fieldset>
<ion-text color="danger" v-if="error">{{error}}</ion-text><ion-text color="success" v-if="success">{{success}}</ion-text>
<ion-button expand="block" :disabled="saving || !form.businessName.trim() || !form.ownerName.trim()" @click="save">{{saving?'Saving...':'Save business profile'}}</ion-button>
</template>
</div></ion-content></ion-page>
</template>
<script setup lang="ts">
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import { onMounted, reactive, ref } from 'vue';
import { getCurrentProfile } from '@/services/authService';
import { getBusinessProfile, saveBusinessProfile, asError } from '@/services/workspaceService';
import { IonPage,IonContent,IonItem,IonInput,IonSelect,IonSelectOption,IonTextarea,IonButton,IonText } from '@ionic/vue';
const industries=['Agriculture','Food Processing','Manufacturing','Retail','Tourism and Hospitality','Information Technology','Services','Other'];
const revenueRanges=['Below ₱300,000','₱300,001–₱3,000,000','₱3,000,001–₱15,000,000','Above ₱15,000,000','Prefer not to say'];
const technologies=['Smartphone','Computer / Laptop','Internet','POS system','Accounting software','Inventory software','E-commerce platform','Social media','Production equipment','None'];
const form=reactive({businessName:'',ownerName:'',email:'',phone:'',address:'',industry:'',employeeCount:0,yearsOperating:0,annualRevenueRange:'',description:'',technologyUsed:[] as string[]});
const initialLoading=ref(true);
const saving=ref(false),error=ref(''),success=ref('');
onMounted(async()=>{try{const [acct,p]=await Promise.all([getCurrentProfile(),getBusinessProfile()]);if(p){Object.assign(form,p)}else if(acct){form.ownerName=acct.fullName;form.businessName=acct.organization;form.email=acct.email}}catch(e){error.value=asError(e)}finally{initialLoading.value=false}});
async function save(){if(saving.value)return;saving.value=true;error.value='';success.value='';try{await saveBusinessProfile({...form});success.value='Business profile saved.'}catch(e){error.value=asError(e)}finally{saving.value=false}}
</script>
<style scoped>.form-wrap{max-width:760px;margin:20px auto;display:grid;gap:12px}.form-wrap>p{color:var(--ion-color-medium)}ion-item{--border-radius:10px;margin-bottom:4px}</style>
