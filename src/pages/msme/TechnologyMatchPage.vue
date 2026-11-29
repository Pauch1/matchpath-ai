<template>
<ion-page><ion-header><ion-toolbar><ion-buttons slot="start"><ion-back-button default-href="/msme/dashboard"/></ion-buttons><ion-title>Technology Matching</ion-title></ion-toolbar></ion-header>
<ion-content class="ion-padding"><div class="content"><h1>Recommended technologies</h1><p>Suggestions are generated from your latest submitted assessment. Review costs and suitability with a qualified provider before purchasing.</p>
<ion-button :disabled="loading || !latest" @click="generate">{{loading?'Generating...':'Generate recommendations from latest assessment'}}</ion-button>
<ion-text color="danger" v-if="error">{{error}}</ion-text>
<ion-card v-for="r in recommendations" :key="r.id"><ion-card-header><ion-badge :color="r.priority==='High'?'danger':r.priority==='Medium'?'warning':'success'">{{r.priority}} priority</ion-badge><ion-card-title>{{r.title}}</ion-card-title><ion-card-subtitle>{{r.category}} · Estimated cost: {{r.estimatedCost}}</ion-card-subtitle></ion-card-header><ion-card-content><p>{{r.description}}</p><b>Why this matched</b><ul><li v-for="reason in r.reasons" :key="reason">{{reason}}</li></ul><b>Potential benefits</b><ul><li v-for="benefit in r.benefits" :key="benefit">{{benefit}}</li></ul></ion-card-content></ion-card>
<ion-card v-if="!recommendations.length"><ion-card-content>No recommendations yet. Submit an assessment, then generate your technology matches.</ion-card-content></ion-card>
</div></ion-content></ion-page>
</template>
<script setup lang="ts">
import { onMounted,ref } from 'vue';
import { getMyAssessments,getMyRecommendations,generateTechnologyMatches,asError } from '@/services/workspaceService';
import type { AssessmentRecord,TechnologyRecommendation } from '@/types/workspace';
import { IonPage,IonHeader,IonToolbar,IonTitle,IonContent,IonButtons,IonBackButton,IonButton,IonText,IonCard,IonCardHeader,IonCardTitle,IonCardSubtitle,IonCardContent,IonBadge } from '@ionic/vue';
const latest=ref<AssessmentRecord|null>(null),recommendations=ref<TechnologyRecommendation[]>([]),loading=ref(false),error=ref('');
onMounted(async()=>{try{const [a,r]=await Promise.all([getMyAssessments(),getMyRecommendations()]);latest.value=a[0]||null;recommendations.value=r}catch(e){error.value=asError(e)}});
async function generate(){if(!latest.value)return;loading.value=true;error.value='';try{recommendations.value=await generateTechnologyMatches(latest.value.id!,latest.value.answers)}catch(e){error.value=asError(e)}finally{loading.value=false}}
</script>
<style scoped>.content{max-width:900px;margin:20px auto}.content>p{color:var(--ion-color-medium)}ion-card{margin:18px 0}li{margin:6px 0}</style>
