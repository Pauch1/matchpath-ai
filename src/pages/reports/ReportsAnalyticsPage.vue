<template>
<ion-page><ion-header><ion-toolbar><ion-title>Reports and Analytics</ion-title><ion-buttons slot="end"><ion-button @click="load">Refresh</ion-button></ion-buttons></ion-toolbar></ion-header>
<ion-content class="ion-padding"><div class="content"><h1>Program overview</h1><p>Live totals from records your account is permitted to access.</p>
<ion-text color="danger" v-if="error">{{error}}</ion-text>
<ion-grid><ion-row>
<ion-col size="6" size-md="3"><ion-card><ion-card-content><p>Business profiles</p><h2>{{summary?.businessCount ?? '—'}}</h2></ion-card-content></ion-card></ion-col>
<ion-col size="6" size-md="3"><ion-card><ion-card-content><p>Assessments</p><h2>{{summary?.assessmentCount ?? '—'}}</h2></ion-card-content></ion-card></ion-col>
<ion-col size="6" size-md="3"><ion-card><ion-card-content><p>Recommendations</p><h2>{{summary?.recommendationCount ?? '—'}}</h2></ion-card-content></ion-card></ion-col>
<ion-col size="6" size-md="3"><ion-card><ion-card-content><p>Expert cases</p><h2>{{summary?.caseCount ?? '—'}}</h2></ion-card-content></ion-card></ion-col>
</ion-row></ion-grid>
<ion-card><ion-card-header><ion-card-title>Assessment readiness</ion-card-title></ion-card-header><ion-card-content><h2>{{summary ? summary.averageScore + '%' : '—'}}</h2><p>Average score of accessible assessment records.</p></ion-card-content></ion-card>
<ion-button :disabled="!summary" @click="exportCsv">Export summary CSV</ion-button>
</div></ion-content></ion-page>
</template>
<script setup lang="ts">
import { onMounted,ref } from 'vue';
import { getReportSummary,asError } from '@/services/workspaceService';
import { auth } from '@/firebase';
import { IonPage,IonHeader,IonToolbar,IonTitle,IonButtons,IonButton,IonContent,IonText,IonGrid,IonRow,IonCol,IonCard,IonCardContent,IonCardHeader,IonCardTitle } from '@ionic/vue';
const summary=ref<any>(null),error=ref('');
async function load(){error.value='';try{const user=auth.currentUser;if(!user)throw new Error('Please sign in again.');const {doc,getDoc}=await import('firebase/firestore');const {db}=await import('@/firebase');const snap=await getDoc(doc(db,'users',user.uid));const role=snap.data()?.role;summary.value=await getReportSummary(role==='admin'||role==='dost')}catch(e){error.value=asError(e)}}
function exportCsv(){if(!summary.value)return;const rows=[['Metric','Value'],['Business profiles',summary.value.businessCount],['Assessments',summary.value.assessmentCount],['Recommendations',summary.value.recommendationCount],['Expert cases',summary.value.caseCount],['Average assessment score',summary.value.averageScore+'%']];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='dost-techassist-report.csv';a.click();URL.revokeObjectURL(url)}
onMounted(load);
</script>
<style scoped>.content{max-width:1100px;margin:20px auto}.content>p{color:var(--ion-color-medium)}ion-card p{color:var(--ion-color-medium)}h2{font-size:30px}</style>
