<template>
<ion-page><ion-header><ion-toolbar><ion-title>Technical Expert Portal</ion-title><ion-buttons slot="end"><ion-button router-link="/assistant">Assistant</ion-button><ion-button router-link="/directory">Directory</ion-button><ion-button @click="load">Refresh</ion-button><sign-out-button /></ion-buttons></ion-toolbar></ion-header>
<ion-content class="ion-padding"><div class="content"><h1>My assigned cases</h1><p>Review assigned MSME support cases and update their progress.</p>
<ion-text color="danger" v-if="error">{{error}}</ion-text>
<ion-card v-for="c in cases.filter(x=>x.id&&edits[x.id])" :key="c.id"><ion-card-header><ion-card-title>{{c.title}}</ion-card-title><ion-card-subtitle>{{c.businessName}} · {{c.category}}</ion-card-subtitle></ion-card-header><ion-card-content><p>{{c.description}}</p><ion-item><ion-select label="Case status" label-placement="stacked" v-model="edits[c.id!].status"><ion-select-option value="pending">Pending</ion-select-option><ion-select-option value="in-progress">In progress</ion-select-option><ion-select-option value="resolved">Resolved</ion-select-option></ion-select></ion-item><ion-item><ion-textarea label="Expert notes" label-placement="stacked" v-model="edits[c.id!].notes" :auto-grow="true"/></ion-item><ion-button size="small" @click="save(c.id!)" :disabled="savingId===c.id">{{savingId===c.id?'Saving...':'Save update'}}</ion-button></ion-card-content></ion-card>
<ion-card v-if="!cases.length"><ion-card-content>No cases are currently assigned to your account.</ion-card-content></ion-card>
</div></ion-content></ion-page>
</template>
<script setup lang="ts">
import { onMounted,reactive,ref } from 'vue';
import SignOutButton from '@/components/SignOutButton.vue';
import { getExpertCases,updateExpertCase,asError } from '@/services/workspaceService';
import type { ExpertCase } from '@/types/workspace';
import { IonPage,IonHeader,IonToolbar,IonTitle,IonButtons,IonButton,IonContent,IonText,IonCard,IonCardHeader,IonCardTitle,IonCardSubtitle,IonCardContent,IonItem,IonSelect,IonSelectOption,IonTextarea } from '@ionic/vue';
const cases=ref<ExpertCase[]>([]),edits=reactive<Record<string,{status:ExpertCase['status'];notes:string}>>({}),error=ref(''),savingId=ref('');
async function load(){error.value='';try{cases.value=await getExpertCases();cases.value.forEach(c=>{if(c.id)edits[c.id]={status:c.status,notes:c.notes||''}})}catch(e){error.value=asError(e)}}
async function save(id:string){savingId.value=id;try{await updateExpertCase(id,edits[id].status,edits[id].notes);await load()}catch(e){error.value=asError(e)}finally{savingId.value=''}}
onMounted(load);
</script>
<style scoped>.content{max-width:950px;margin:20px auto}.content>p{color:var(--ion-color-medium)}ion-card{margin:16px 0}</style>
