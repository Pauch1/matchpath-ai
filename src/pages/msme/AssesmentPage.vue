<template>
  <ion-page>
    <workspace-header :title="copy.headerTitle" back-href="/msme/dashboard" :show-msme-nav="true" />
    <ion-content class="ion-padding">
      <div class="assessment">
        <header class="mp-intro intro-with-lang">
          <div>
            <h1>{{ copy.pageTitle }}</h1>
            <p>{{ copy.pageSubtitle }}</p>
          </div>
          <div class="lang-switch" role="group" aria-label="Assessment language">
            <button
              type="button"
              class="lang-btn"
              :class="{ active: lang === 'en' }"
              :aria-pressed="lang === 'en'"
              @click="setLang('en')"
            >
              English
            </button>
            <button
              type="button"
              class="lang-btn"
              :class="{ active: lang === 'tl' }"
              :aria-pressed="lang === 'tl'"
              @click="setLang('tl')"
            >
              Tagalog
            </button>
          </div>
        </header>

        <workspace-skeleton v-if="loadingProfile" :label="copy.loadingProfile" :cards="1" layout="stack" />
        <section v-else-if="!profile" class="mp-detail">
          <h2>{{ profileError ? copy.profileUnavailable : copy.setupProfileTitle }}</h2>
          <p v-if="profileError" role="alert">{{ profileError }}</p>
          <p v-else>{{ copy.setupProfileDesc }}</p>
          <ion-button v-if="profileError" @click="loadProfile">{{ copy.tryAgain }}</ion-button>
          <ion-button v-else router-link="/msme/business-profile">{{ copy.setupProfileBtn }}</ion-button>
        </section>

        <template v-else>
          <div v-if="draftRestored" role="status" class="draft-banner">
            <span>{{ copy.draftRestored }}</span>
            <button type="button" class="draft-reset" @click="clearDraft">{{ copy.startOver }}</button>
          </div>

          <ol class="steps" :aria-label="copy.progressLabel">
            <li v-for="({ title, index }, position) in visibleSteps" :key="index" :aria-current="stage === index ? 'step' : undefined">
              <button
                v-if="index < maxVisitedStage && index !== stage"
                type="button"
                class="step-jump"
                @click="moveTo(index)"
              >
                <span aria-hidden="true">{{ position + 1 }}</span> {{ title }}
              </button>
              <template v-else>
                <span aria-hidden="true">{{ position + 1 }}</span> {{ title }}
              </template>
            </li>
          </ol>

          <form class="assessment-form" novalidate @submit.prevent="advance">
            <section v-if="stage === 0" class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">{{ copy.stage0Title }}</h2>
              <p class="context">{{ profile.businessName }} · {{ industry }}</p>
              <div class="fields">
                <fieldset class="checks assistance-checks">
                  <legend>{{ copy.qAssistanceTypes }}</legend>
                  <label v-for="item in assistanceOptions" :key="item.value">
                    <input v-model="base.assistanceTypes" type="checkbox" :value="item.value"> {{ item.label }}
                  </label>
                </fieldset>
                <fieldset v-for="group in serviceQuestionGroups" :key="group.kind" class="follow-up-section">
                  <legend>{{ group.label }}</legend>
                  <label v-for="item in group.questions.slice(0, 1)" :key="item.id">
                    {{ item.question }}
                    <small :id="'reason-' + item.id">{{ group.kind === 'patent-ip' ? copy.ipScopeNote : item.reason }}</small>
                    <textarea v-model.trim="followUpAnswers[item.id]" required maxlength="300" rows="2"
                      :aria-describedby="'reason-' + item.id"
                      :aria-invalid="triedStage0 && !followUpAnswers[item.id]?.trim() ? 'true' : undefined" />
                  </label>
                </fieldset>
                <template v-if="needsPhysicalEquipment">
                  <label>{{ copy.qProduct }}
                    <input
                      v-model.trim="base.product"
                      required
                      maxlength="120"
                      :placeholder="copy.phProduct"
                      :aria-invalid="triedStage0 && !base.product ? 'true' : undefined"
                    >
                  </label>
                  <label>{{ copy.qProcess }}
                    <textarea
                      v-model.trim="base.process"
                      required
                      maxlength="240"
                      rows="3"
                      :placeholder="copy.phProcess"
                      :aria-invalid="triedStage0 && !base.process ? 'true' : undefined"
                    />
                  </label>
                  <label>{{ copy.qBottleneck }}
                    <textarea
                      v-model.trim="base.bottleneck"
                      required
                      maxlength="220"
                      rows="3"
                      :placeholder="copy.phBottleneck"
                      :aria-invalid="triedStage0 && !base.bottleneck ? 'true' : undefined"
                    />
                  </label>
                  <fieldset class="checks">
                    <legend>{{ copy.qChallenges }}</legend>
                    <label v-for="item in challenges" :key="item.value">
                      <input v-model="readiness.productionChallenges" type="checkbox" :value="item.value"> {{ item.label }}
                    </label>
                  </fieldset>
                  <fieldset class="checks">
                    <legend>{{ copy.qGoals }}</legend>
                    <label v-for="item in goals" :key="item.value">
                      <input v-model="readiness.goals" type="checkbox" :value="item.value"> {{ item.label }}
                    </label>
                  </fieldset>
                </template>
              </div>
            </section>

            <section v-else-if="stage === 1" class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">{{ needsPhysicalEquipment ? copy.stage1Title : copy.serviceDetailsTitle }}</h2>
              <p class="context">{{ copy.stage1Context }}</p>
              <div class="fields">
                <fieldset v-for="group in serviceQuestionGroups" :key="group.kind" class="follow-up-section">
                  <legend>{{ group.label }}</legend>
                  <label v-for="item in group.questions.slice(1)" :key="item.id">
                    {{ item.question }}
                    <small :id="'reason-' + item.id">{{ item.reason }}</small>
                    <textarea v-model.trim="followUpAnswers[item.id]" :aria-describedby="'reason-' + item.id" maxlength="300" rows="2" />
                  </label>
                </fieldset>

                <template v-if="needsPhysicalEquipment">
                  <label>{{ copy.qEquipment }}
                    <input v-model.trim="base.equipment" maxlength="160" :placeholder="copy.phEquipment">
                  </label>
                  <fieldset class="capacity">
                    <legend>{{ copy.qCapacity }}</legend>
                    <div>
                      <label>{{ copy.amount }}<input v-model.number="base.capacityAmount" type="number" min="0" step="any" :placeholder="copy.phAmount"></label>
                      <label>{{ copy.unit }}<input v-model.trim="base.capacityUnit" maxlength="24" :placeholder="copy.phUnit"></label>
                      <label>{{ copy.timePeriod }}
                        <select v-model="base.capacityPeriod">
                          <option value="">{{ copy.selectPeriod }}</option>
                          <option v-for="period in periodOptions" :key="period.value" :value="period.value">{{ period.label }}</option>
                        </select>
                      </label>
                    </div>
                  </fieldset>
                  <div class="field-grid">
                    <label>{{ copy.qPower }}
                      <select v-model="base.availablePower">
                        <option v-for="option in powerOptionItems" :key="option.value" :value="option.value">{{ option.label }}</option>
                      </select>
                    </label>
                    <label>{{ copy.qSpace }}
                      <select v-model="base.workspace">
                        <option v-for="option in spaceOptionItems" :key="option.value" :value="option.value">{{ option.label }}</option>
                      </select>
                    </label>
                  </div>
                  <label v-if="!climateRelevant" class="condition-toggle">
                    <input v-model="showSiteConditions" type="checkbox"> {{ copy.weatherToggle }}
                  </label>
                  <fieldset v-if="climateRelevant || showSiteConditions" class="checks">
                    <legend>{{ copy.qSiteConditions }}</legend>
                    <label v-for="item in siteConditionItems" :key="item.value">
                      <input v-model="base.environmentalConditions" type="checkbox" :value="item.value"> {{ item.label }}
                    </label>
                  </fieldset>
                </template>

                <div v-if="needsPhysicalEquipment || needsDigitalDetails" class="field-grid">
                  <label>{{ copy.qBudgetPhp }}
                    <input v-model.number="base.budgetPhp" type="number" min="0" step="1" :placeholder="copy.phBudgetPhp">
                  </label>
                  <label v-if="base.budgetPhp === ''">{{ copy.qBudgetRange }}
                    <select v-model="readiness.budgetRange">
                      <option v-for="option in budgetOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                    </select>
                  </label>
                </div>
                <div v-if="needsPhysicalEquipment" class="field-grid rtec-grid">
                  <label>{{ copy.qRawSupply }}
                    <select v-model="base.rawMaterialSupply">
                      <option value="">{{ copy.selectSupply }}</option>
                      <option value="stable">{{ copy.supplyStable }}</option>
                      <option value="seasonal">{{ copy.supplySeasonal }}</option>
                      <option value="constrained">{{ copy.supplyConstrained }}</option>
                    </select>
                  </label>
                  <label>{{ copy.qWaste }}
                    <select v-model="base.wasteDisposalReady">
                      <option value="">{{ copy.selectWaste }}</option>
                      <option value="compliant">{{ copy.wasteCompliant }}</option>
                      <option value="needs-plan">{{ copy.wasteNeedsPlan }}</option>
                      <option value="na">{{ copy.notApplicable }}</option>
                    </select>
                  </label>
                  <label>{{ copy.qCounterpart }}
                    <select v-model="base.counterpartEquityReady">
                      <option value="">{{ copy.selectCapital }}</option>
                      <option value="yes">{{ copy.capitalYes }}</option>
                      <option value="partial">{{ copy.capitalPartial }}</option>
                      <option value="no">{{ copy.capitalNo }}</option>
                    </select>
                  </label>
                </div>
                <fieldset v-if="needsPhysicalEquipment || needsDigitalDetails" class="readiness">
                  <legend>{{ copy.digitalLegend }}</legend>
                  <div class="field-grid">
                    <label>{{ copy.qDigitalReadiness }}
                      <select
                        v-model.number="readiness.digitalMaturity"
                        required
                        :aria-invalid="triedStage1 && !readiness.digitalMaturity ? 'true' : undefined"
                      >
                        <option :value="0">{{ copy.selectLevel }}</option>
                        <option v-for="(label, index) in maturityLevels" :key="index" :value="index + 1">{{ label }}</option>
                      </select>
                    </label>
                    <label v-for="field in digitalFields" :key="field.key">{{ field.label }}
                      <select
                        v-model="readiness[field.key]"
                        required
                        :aria-invalid="triedStage1 && !readiness[field.key] ? 'true' : undefined"
                      >
                        <option value="">{{ copy.selectOption }}</option>
                        <option v-for="option in field.options" :key="option.value" :value="option.value">{{ option.label }}</option>
                      </select>
                    </label>
                  </div>
                </fieldset>
                <div>
                  <label class="condition-toggle"><input v-model="useDeepSeek" type="checkbox" aria-describedby="ai-question-note"> {{ copy.aiToggle }}</label>
                  <p id="ai-question-note" class="context">{{ copy.aiToggleNote }}</p>
                </div>
              </div>
            </section>

            <section v-else-if="stage === 2" class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">{{ copy.stage2Title }}</h2>
              <p class="context">{{ copy.stage2Context }}</p>
              <div v-if="guidedQuestions.length" class="follow-up-section">
                <h3>
                  {{
                    !needsPhysicalEquipment
                      ? copy.nonEquipFollowUpHeading
                      : lang === 'tl'
                        ? `Mga tanong para sa ${industry}`
                        : `${industry} questions`
                  }}
                </h3>
                <label v-for="item in guidedQuestions" :key="item.id">
                  {{ item.question }}
                  <small :id="'reason-' + item.id">{{ item.reason }}</small>
                  <textarea v-model.trim="followUpAnswers[item.id]" :aria-describedby="'reason-' + item.id" maxlength="300" rows="2" />
                </label>
              </div>
              <div v-if="useDeepSeek" class="follow-up-section">
                <h3>{{ copy.aiFollowUpsTitle }}</h3>
                <p v-if="aiStatus === 'loading'" role="status">{{ copy.aiLoading }}</p>
                <div v-else-if="!aiQuestions.length" class="ai-fallback-row">
                  <p role="status">{{ copy.aiFallback }}</p>
                  <button type="button" class="draft-reset" @click="retryFollowUps">{{ copy.tryAgain }}</button>
                </div>
                <label v-for="item in aiQuestions" :key="item.id">
                  {{ item.question }}
                  <small :id="'reason-' + item.id">{{ item.reason }}</small>
                  <textarea v-model.trim="followUpAnswers[item.id]" :aria-describedby="'reason-' + item.id" maxlength="300" rows="2" />
                </label>
              </div>
            </section>

            <section v-else class="mp-detail">
              <h2 ref="stageHeading" tabindex="-1">{{ copy.stage3Title }}</h2>
              <p class="context">{{ copy.stage3Context }}</p>
              <assessment-facts :assessment="draftGuided" :budget-label="budgetLabel" :lang="lang" />
              <div class="next-guide-box">
                <strong>{{ copy.unlockTitle }}</strong>
                <ul>
                  <li><b>{{ copy.unlock1Title }}</b> {{ copy.unlock1Desc }}</li>
                  <li><b>{{ copy.unlock2Title }}</b> {{ copy.unlock2Desc }}</li>
                  <li v-if="needsPhysicalEquipment"><b>{{ copy.unlock3Title }}</b> {{ copy.unlock3Desc }}</li>
                </ul>
              </div>
            </section>

            <p v-if="error" class="mp-feedback" role="alert">{{ error }}</p>
            <footer class="actions">
              <ion-button v-if="stage > 0" type="button" fill="outline" :disabled="saving" @click="moveTo(stage === 3 && skipFollowUps ? 1 : stage - 1)">{{ copy.backBtn }}</ion-button>
              <ion-button type="submit" :disabled="saving">{{ stage < 3 ? copy.continueBtn : saving ? copy.submittingBtn : copy.submitBtn }}</ion-button>
            </footer>
          </form>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, onIonViewWillEnter, onIonViewWillLeave } from '@ionic/vue';
import { computed, nextTick, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import AssessmentFacts from '@/components/AssessmentFacts.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { auth } from '@/services/apiClient';
import { suggestAssessmentFollowUps } from '@/services/assessmentFollowUps';
import {
  getAssessmentQuestions,
  getServiceQuestions,
  type AssessmentFollowUp,
  type AssessmentLang
} from '@/services/assessmentQuestionBank';
import { asError, getBusinessProfile, submitAssessment } from '@/services/workspaceService';
import type { AssessmentAnswers, AssistanceNeedType, BusinessProfile, GuidedAssessment } from '@/types/workspace';

const LANG_STORAGE_KEY = 'matchpath_assessment_lang';

function readInitialLang(): AssessmentLang {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(LANG_STORAGE_KEY) === 'tl' ? 'tl' : 'en';
  } catch {
    return 'en';
  }
}

const lang = ref<AssessmentLang>(readInitialLang());
const options = (items: [string, string][]) => items.map(([value, label]) => ({ value, label }));

const copy = computed(() =>
  lang.value === 'tl'
    ? {
        headerTitle: 'Pagsusuri ng negosyo',
        pageTitle: 'Pagsusuri ng teknolohiya ng negosyo',
        pageSubtitle: 'Sabihin sa amin ang inyong produkto o serbisyo, paano kayo nagtatrabaho ngayon, at ano ang gusto ninyong mapabuti.',
        loadingProfile: 'Kinukuha ang profile ng negosyo',
        profileUnavailable: 'Hindi makuha ang profile ng negosyo',
        setupProfileTitle: 'I-set up muna ang profile ng negosyo',
        setupProfileDesc: 'I-save muna ang pangunahing impormasyon ng inyong negosyo bago simulan ang pagsusuri.',
        tryAgain: 'Subukan muli',
        setupProfileBtn: 'I-set up ang business profile',
        draftRestored: 'Naibalik ang naka-save na draft.',
        startOver: 'Magsimula ulit',
        progressLabel: 'Progreso ng pagsusuri',
        stage0Title: 'Negosyo at mga layunin',
        qAssistanceTypes: 'Anong uri ng tulong mula sa DOST ang kailangan ninyo? (Piliin lahat ng angkop — kahit hindi makina)',
        serviceDetailsTitle: 'Mga detalye ng serbisyo',
        ipScopeNote: 'Banggitin lamang ang uri ng proteksiyong kailangan. Huwag ilagay ang kumpidensiyal na disenyo o pormula.',
        missingServiceAnswer: 'Sagutin ang unang tanong para sa bawat napiling serbisyo.',
        nonEquipFollowUpHeading: 'Mga tanong para sa hinihiling ninyong tulong sa DOST',
        qProduct: 'Ano ang inyong pangunahing produkto o serbisyo?',
        phProduct: 'hal. Pinatuyong mangga (dried mango packs)',
        qProcess: 'Paano ninyo ito ginagawa o inihahatid sa ngayon?',
        phProcess: 'hal. Hinihiwa, binibilad o pinapatuyo, at binabalot nang paisa-isang batch.',
        qBottleneck: 'Ano ang pinakamalaking problemang gusto ninyong masolusyunan?',
        phBottleneck: 'hal. Nag-iiba-iba ang tagal ng pagkatuyo kapag pabago-bago ang panahon.',
        qChallenges: 'Aling mga bahagi ng operasyon ang apektado?',
        qGoals: 'Anong mga resulta ang gusto ninyong makita?',
        stage1Title: 'Operasyon at mga kagamitan',
        stage1Context: 'Gumamit ng tantya kung makakatulong. Puwedeng iwang blangko ang mga opsyonal na detalye.',
        qEquipment: 'Anong mga kagamitan o makina ang gamit ninyo ngayon?',
        phEquipment: 'hal. Biladan sa araw at manual na sealer',
        qCapacity: 'Gaano karami ang kaya ninyong gawin o ihatid sa ngayon?',
        amount: 'Dami',
        phAmount: 'hal. 12',
        unit: 'Yunit',
        phUnit: 'hal. kilo',
        timePeriod: 'Panahon',
        selectPeriod: 'Pumili ng panahon',
        qPower: 'Kuryenteng magagamit sa lugar ng negosyo',
        qSpace: 'Espasyong magagamit para sa bagong kagamitan',
        weatherToggle: 'Naaapektuhan ng panahon o kondisyon ng lugar ang aming operasyon',
        qSiteConditions: 'Aling mga kondisyon ng lugar o panahon ang nakakaapekto sa operasyon?',
        qBudgetPhp: 'Tantyang badyet sa piso (₱)',
        phBudgetPhp: 'Iwang blangko kung hindi pa tiyak',
        qBudgetRange: 'Saklaw ng badyet, kung alam',
        qRawSupply: 'Suplay ng hilaw na materyales',
        selectSupply: 'Pumili ng kalagayan ng suplay (opsyonal)',
        supplyStable: 'Matatag buong taon',
        supplySeasonal: 'Pana-panahon lang',
        supplyConstrained: 'Limitado o hindi tiyak',
        qWaste: 'Kahandaan sa pagtatapon ng basura',
        selectWaste: 'Pumili ng kahandaan sa basura (opsyonal)',
        wasteCompliant: 'Handa / may plano na',
        wasteNeedsPlan: 'Kailangan pa ng plano sa pagtatapon ng basura',
        notApplicable: 'Hindi angkop',
        qCounterpart: 'Counterpart at pondo sa operasyon',
        selectCapital: 'Pumili ng kahandaan sa pondo (opsyonal)',
        capitalYes: 'Handa (instalasyon at materyales)',
        capitalPartial: 'May bahagyang pondo',
        capitalNo: 'Hindi pa handa',
        digitalLegend: 'Kasalukuyang digital na kasanayan',
        qDigitalReadiness: 'Antas ng kahandaang digital',
        selectLevel: 'Pumili ng antas',
        selectOption: 'Pumili ng opsyon',
        aiToggle: 'Gumamit ng AI para sa angkop na karagdagang tanong',
        aiToggleNote: 'Produkto, proseso, problema, at kondisyon ng lugar lang ang gagamitin ng AI para magmungkahi ng tanong. Huwag maglagay ng kumpidensyal na detalye.',
        stage2Title: 'Mga karagdagang tanong',
        stage2Context: 'Ang mga opsyonal na tanong na ito ay makakatulong sa DOST na mas maunawaan ang inyong kailangan. Huwag maglagay ng personal na detalye o password.',
        aiFollowUpsTitle: 'Mga angkop na tanong mula sa AI',
        aiLoading: 'Naghahanap ng makabuluhang karagdagang tanong…',
        aiFallback: 'Maaari na kayong magpatuloy gamit ang mga tanong sa itaas.',
        stage3Title: 'Suriin at isumite',
        stage3Context: 'Suriin ang mga impormasyong isasama sa inyong pagsusuri.',
        unlockTitle: 'Ano ang mabubuksan pagkatapos magsumite:',
        unlock1Title: 'Technical Classification & DOST Pathway:',
        unlock1Desc: 'Itinutugma ang inyong pangangailangan sa tamang DOST sector, domain, at programa.',
        unlock2Title: 'Device Research & Market Scoping:',
        unlock2Desc: 'Nagbibigay ng mga beripikadong supplier sa Pilipinas, web links para sa paghahambing ng makina, at gabay sa epekto sa negosyo.',
        unlock3Title: 'AI-Guided DOST SETUP Form 001 Proposal:',
        unlock3Desc: 'Gagabay sa inyo nang hakbang-hakbang sa pagbuo ng pormal na DOST SETUP Project Proposal.',
        backBtn: 'Bumalik',
        continueBtn: 'Magpatuloy',
        submittingBtn: 'Isinusumite…',
        submitBtn: 'Isumite ang pagsusuri',
        errStage0: 'Ilagay ang inyong produkto o serbisyo, kasalukuyang proseso, at pangunahing problema. Pumili ng kahit isang apektadong bahagi.',
        errCapacity: 'Ilagay ang dami, yunit, at panahon ng kapasidad, o iwang blangko ang tatlo.',
        errBudget: 'Maglagay ng buong numero para sa badyet sa piso, o iwang blangko.',
        errDigital: 'Pumili ng sagot para sa bawat kasalukuyang digital na kasanayan.'
      }
    : {
        headerTitle: 'Business assessment',
        pageTitle: 'Business technology assessment',
        pageSubtitle: 'Tell us what you make or offer, how you work, and what you want to improve.',
        loadingProfile: 'Loading business profile',
        profileUnavailable: 'Business profile unavailable',
        setupProfileTitle: 'Set up your business profile',
        setupProfileDesc: 'Save your basic business information before starting the assessment.',
        tryAgain: 'Try again',
        setupProfileBtn: 'Set up business profile',
        draftRestored: 'Saved draft restored.',
        startOver: 'Start over',
        progressLabel: 'Assessment progress',
        stage0Title: 'Business and goals',
        qAssistanceTypes: 'What kind of DOST support are you looking for? (Select all that apply — equipment or non-equipment)',
        serviceDetailsTitle: 'Service details',
        ipScopeNote: 'Share the type of protection you need. Keep confidential designs and formulas private.',
        missingServiceAnswer: 'Answer the first question for each selected service.',
        nonEquipFollowUpHeading: 'Questions for your requested DOST support',
        qProduct: 'What is your main product or service?',
        phProduct: 'e.g. Dried mango packs',
        qProcess: 'How do you make or deliver it today?',
        phProcess: 'e.g. We slice, dry and pack the fruit in small batches.',
        qBottleneck: 'What is the biggest problem you want to solve?',
        phBottleneck: 'e.g. Drying times vary when the weather changes.',
        qChallenges: 'Which areas are affected?',
        qGoals: 'What results would you like to see?',
        stage1Title: 'Operations and resources',
        stage1Context: 'Use estimates where helpful. Optional details can be left blank.',
        qEquipment: 'What equipment or tools do you use now?',
        phEquipment: 'e.g. Sun-drying racks and a manual sealer',
        qCapacity: 'How much can you produce or serve today?',
        amount: 'Amount',
        phAmount: 'e.g. 12',
        unit: 'Unit',
        phUnit: 'e.g. kilograms',
        timePeriod: 'Time period',
        selectPeriod: 'Select a period',
        qPower: 'Power available at the site',
        qSpace: 'Space available for a new setup',
        weatherToggle: 'Site or weather conditions affect my operations',
        qSiteConditions: 'Which site or seasonal conditions affect operations?',
        qBudgetPhp: 'Estimated budget in pesos',
        phBudgetPhp: 'Leave blank if undecided',
        qBudgetRange: 'Budget range, if known',
        qRawSupply: 'Raw material supply',
        selectSupply: 'Select supply status (optional)',
        supplyStable: 'Stable year-round',
        supplySeasonal: 'Seasonal availability',
        supplyConstrained: 'Constrained or uncertain',
        qWaste: 'Waste disposal readiness',
        selectWaste: 'Select waste readiness (optional)',
        wasteCompliant: 'Compliant / plan in place',
        wasteNeedsPlan: 'Needs waste disposal plan',
        notApplicable: 'Not applicable',
        qCounterpart: 'Counterpart & working capital',
        selectCapital: 'Select capital readiness (optional)',
        capitalYes: 'Ready (installation & materials)',
        capitalPartial: 'Partial buffer available',
        capitalNo: 'Not yet ready',
        digitalLegend: 'Current digital practices',
        qDigitalReadiness: 'Digital readiness',
        selectLevel: 'Select a level',
        selectOption: 'Select an option',
        aiToggle: 'Use AI for tailored follow-up questions',
        aiToggleNote: 'The AI helper uses only your product, process, problem, and site conditions to suggest questions. Leave confidential details out of those fields.',
        stage2Title: 'Follow-up questions',
        stage2Context: 'These optional questions help DOST understand your needs. Leave out personal details, passwords, and confidential information.',
        aiFollowUpsTitle: 'Tailored AI follow-up questions',
        aiLoading: 'Looking for useful follow-up questions…',
        aiFallback: 'You can continue with the questions above.',
        stage3Title: 'Review and submit',
        stage3Context: 'Review the information that will be included in your assessment.',
        unlockTitle: 'What unlocks next after submission:',
        unlock1Title: 'Technical Classification & DOST Pathway:',
        unlock1Desc: 'Matches your concern to the right DOST sector, domain, and program track.',
        unlock2Title: 'Web Market Research & Impact Guide:',
        unlock2Desc: 'Explains how each recommended machine helps your specific workflow and provides verified Philippine supplier leads & web links for canvassing.',
        unlock3Title: 'AI-Guided DOST SETUP Proposal Builder:',
        unlock3Desc: 'Guides you step-by-step to draft your formal DOST SETUP Form 001 proposal (Profit, Employment, Community Impact, Technical, Waste).',
        backBtn: 'Back',
        continueBtn: 'Continue',
        submittingBtn: 'Submitting…',
        submitBtn: 'Submit assessment',
        errStage0: 'Enter your product or service, current process, and main problem. Select at least one affected area.',
        errCapacity: 'Enter an amount, unit, and time period for capacity, or leave all three blank.',
        errBudget: 'Enter a whole-number budget in pesos, or leave it blank.',
        errDigital: 'Choose an answer for each current digital practice.'
      }
);

const stepTitles = computed(() =>
  lang.value === 'tl'
    ? ['Negosyo', needsPhysicalEquipment.value ? 'Operasyon' : 'Mga detalye', 'Mga Tanong', 'Suriin']
    : ['Business', needsPhysicalEquipment.value ? 'Operations' : 'Service details', 'Follow-ups', 'Review']
);

const maturityLevels = computed(() =>
  lang.value === 'tl'
    ? ['Baguhan', 'Pangunahin (Basic)', 'Umuunlad', 'Abante', 'Lubos na digital']
    : ['Beginner', 'Basic', 'Developing', 'Advanced', 'Highly digital']
);

// Canonical English values kept intact for matching/classification; only labels switch on Tagalog
const periodOptions = computed(() =>
  lang.value === 'tl'
    ? options([['Batch', 'Batch'], ['Day', 'Araw'], ['Week', 'Linggo'], ['Month', 'Buwan'], ['Season', 'Panahon (Season)']])
    : options([['Batch', 'Batch'], ['Day', 'Day'], ['Week', 'Week'], ['Month', 'Month'], ['Season', 'Season']])
);

const powerOptionItems = computed(() =>
  lang.value === 'tl'
    ? options([
        ['Power supply not verified', 'Hindi pa nasusuri ang kuryente'],
        ['Standard outlet available', 'May karaniwang saksakan (standard outlet)'],
        ['Dedicated supply available', 'May nakalaang linya ng kuryente'],
        ['Power supply is unreliable', 'Madalas mawalan o hindi matatag ang kuryente'],
        ['No mains power', 'Walang pangunahing linya ng kuryente'],
        ['Power is not relevant', 'Hindi kailangan ng kuryente']
      ])
    : options([
        ['Power supply not verified', 'Power supply not verified'],
        ['Standard outlet available', 'Standard outlet available'],
        ['Dedicated supply available', 'Dedicated supply available'],
        ['Power supply is unreliable', 'Power supply is unreliable'],
        ['No mains power', 'No mains power'],
        ['Power is not relevant', 'Power is not relevant']
      ])
);

const spaceOptionItems = computed(() =>
  lang.value === 'tl'
    ? options([
        ['Space not yet confirmed', 'Hindi pa tiyak ang espasyo'],
        ['Dedicated space available', 'May nakalaang espasyo'],
        ['Shared workspace', 'Pinagsasaluhang lugar ng trabaho'],
        ['Limited space', 'Limitado ang espasyo'],
        ['No physical setup needed', 'Hindi kailangan ng pisikal na puwesto']
      ])
    : options([
        ['Space not yet confirmed', 'Space not yet confirmed'],
        ['Dedicated space available', 'Dedicated space available'],
        ['Shared workspace', 'Shared workspace'],
        ['Limited space', 'Limited space'],
        ['No physical setup needed', 'No physical setup needed']
      ])
);

const siteConditionItems = computed(() =>
  lang.value === 'tl'
    ? options([
        ['High humidity', 'Mataas ang halumigmig (humidity)'],
        ['Extreme heat', 'Matinding init'],
        ['Heavy rain or flooding', 'Malakas na ulan o baha'],
        ['Seasonal supply or demand', 'Pana-panahong suplay o demand'],
        ['Limited water supply', 'Limitado ang suplay ng tubig']
      ])
    : options([
        ['High humidity', 'High humidity'],
        ['Extreme heat', 'Extreme heat'],
        ['Heavy rain or flooding', 'Heavy rain or flooding'],
        ['Seasonal supply or demand', 'Seasonal supply or demand'],
        ['Limited water supply', 'Limited water supply']
      ])
);

const assistanceOptions = computed(() =>
  lang.value === 'tl'
    ? options([
        ['equipment', 'Makina, kagamitan, o pag-upgrade ng proseso (SETUP)'],
        ['lab-testing', 'Pagsusuri sa laboratoryo at shelf-life test (RSTL / OneLab)'],
        ['packaging', 'Disenyo ng packaging at FDA-compliant na label (ITDI)'],
        ['training-food-safety', 'Pagsasanay sa food safety (cGMP / HACCP) o kasanayan'],
        ['consultancy', 'Teknikal o productivity na konsultasyon (MPEX / CAPE)'],
        ['patent-ip', 'Patent, utility model, trademark, o IP filing (DOST-TAPI)'],
        ['digital-tools', 'Digital na gamit at online benta (oneStore.ph, POS, imbentaryo)']
      ])
    : options([
        ['equipment', 'Machines, equipment, or process upgrade (SETUP)'],
        ['lab-testing', 'Laboratory testing & shelf-life analysis (RSTL / OneLab)'],
        ['packaging', 'Packaging & FDA-compliant labeling design (ITDI)'],
        ['training-food-safety', 'Food safety (cGMP / HACCP) or skills training'],
        ['consultancy', 'Technical or productivity consultancy (MPEX / CAPE)'],
        ['patent-ip', 'Patent, utility model, trademark, or IP filing (DOST-TAPI)'],
        ['digital-tools', 'Digital tools & e-commerce (oneStore.ph, POS, inventory)']
      ])
);

const challenges = computed(() =>
  lang.value === 'tl'
    ? options([
        ['inventory', 'Pagsubaybay ng imbentaryo'],
        ['quality', 'Kalidad o pagkakapare-pareho'],
        ['slow', 'Mabagal o paulit-ulit na trabaho'],
        ['marketing', 'Paghahanap ng mga mamimili'],
        ['records', 'Pamamahala ng mga tala'],
        ['other', 'Ibang bahagi']
      ])
    : options([
        ['inventory', 'Inventory tracking'],
        ['quality', 'Quality or consistency'],
        ['slow', 'Slow or repetitive work'],
        ['marketing', 'Finding customers'],
        ['records', 'Managing records'],
        ['other', 'Another area']
      ])
);

const goals = computed(() =>
  lang.value === 'tl'
    ? options([
        ['productivity', 'Pataasin ang produksyon'],
        ['sales', 'Palaguin ang benta'],
        ['quality', 'Pahusayin ang kalidad'],
        ['data', 'Ayusin ang mga tala ng negosyo'],
        ['online', 'Magpalawak online']
      ])
    : options([
        ['productivity', 'Improve productivity'],
        ['sales', 'Increase sales'],
        ['quality', 'Improve quality'],
        ['data', 'Improve business records'],
        ['online', 'Expand online']
      ])
);

const budgetOptions = computed(() =>
  lang.value === 'tl'
    ? options([
        ['unknown', 'Hindi pa tiyak'],
        ['low', 'Mas mababa sa ₱10,000'],
        ['medium', '₱10,000–₱50,000'],
        ['high', 'Higit sa ₱50,000']
      ])
    : options([
        ['unknown', 'Not yet determined'],
        ['low', 'Below ₱10,000'],
        ['medium', '₱10,000–₱50,000'],
        ['high', 'Above ₱50,000']
      ])
);

const digitalFields = computed<
  { key: 'inventoryManagement' | 'accountingMethod' | 'onlinePresence' | 'connectivity'; label: string; options: ReturnType<typeof options> }[]
>(() =>
  lang.value === 'tl'
    ? [
        {
          key: 'inventoryManagement',
          label: 'Pagsubaybay ng imbentaryo',
          options: options([
            ['manual', 'Papel o mano-mano'],
            ['spreadsheet', 'Spreadsheet (Excel / Sheets)'],
            ['software', 'Nakalaang software'],
            ['na', 'Hindi angkop']
          ])
        },
        {
          key: 'accountingMethod',
          label: 'Mga tala sa pananalapi',
          options: options([
            ['manual', 'Papel o mano-mano'],
            ['spreadsheet', 'Spreadsheet (Excel / Sheets)'],
            ['software', 'Accounting software']
          ])
        },
        {
          key: 'onlinePresence',
          label: 'Presensya online',
          options: options([
            ['none', 'Wala'],
            ['social', 'Social media'],
            ['website', 'Website'],
            ['ecommerce', 'E-commerce store']
          ])
        },
        {
          key: 'connectivity',
          label: 'Koneksyon sa internet',
          options: options([
            ['limited', 'Limitado o hindi matatag'],
            ['reliable', 'Matatag at maaasahan'],
            ['none', 'Walang koneksyon']
          ])
        }
      ]
    : [
        {
          key: 'inventoryManagement',
          label: 'Inventory tracking',
          options: options([
            ['manual', 'Paper or manual'],
            ['spreadsheet', 'Spreadsheet'],
            ['software', 'Dedicated software'],
            ['na', 'Not applicable']
          ])
        },
        {
          key: 'accountingMethod',
          label: 'Financial records',
          options: options([
            ['manual', 'Paper or manual'],
            ['spreadsheet', 'Spreadsheet'],
            ['software', 'Accounting software']
          ])
        },
        {
          key: 'onlinePresence',
          label: 'Online presence',
          options: options([
            ['none', 'None'],
            ['social', 'Social media'],
            ['website', 'Website'],
            ['ecommerce', 'E-commerce store']
          ])
        },
        {
          key: 'connectivity',
          label: 'Internet connectivity',
          options: options([
            ['limited', 'Limited or unreliable'],
            ['reliable', 'Reliable'],
            ['none', 'No connection']
          ])
        }
      ]
);

const router = useRouter();
const profile = ref<BusinessProfile | null>(null);
const profileError = ref('');
const loadingProfile = ref(true);
const saving = ref(false);
const error = ref('');
const stage = ref(0);
const maxVisitedStage = ref(0);
const triedStage0 = ref(false);
const triedStage1 = ref(false);
const draftRestored = ref(false);
const stageHeading = ref<HTMLHeadingElement | null>(null);
const showSiteConditions = ref(false);
const useDeepSeek = ref(true);
const base = reactive({
  assistanceTypes: [] as AssistanceNeedType[],
  product: '', process: '', bottleneck: '', equipment: '',
  capacityAmount: '' as number | '', capacityUnit: '', capacityPeriod: '',
  availablePower: 'Power supply not verified', workspace: 'Space not yet confirmed',
  environmentalConditions: [] as string[], budgetPhp: '' as number | '',
  rawMaterialSupply: '' as '' | 'stable' | 'seasonal' | 'constrained',
  wasteDisposalReady: '' as '' | 'compliant' | 'needs-plan' | 'na',
  counterpartEquityReady: '' as '' | 'yes' | 'partial' | 'no'
});
const readiness = reactive<AssessmentAnswers>({
  digitalMaturity: 0, inventoryManagement: '', accountingMethod: '', onlinePresence: '',
  productionChallenges: [], connectivity: '', budgetRange: 'unknown', goals: []
});
const followUpAnswers = reactive<Record<string, string>>({});
const aiQuestions = ref<AssessmentFollowUp[]>([]);
const aiStatus = ref<'idle' | 'loading' | 'ready'>('idle');
let request: AbortController | undefined;
let lastContext = '';
let submitted = false;

const industry = computed(() => profile.value?.industry?.trim() || 'Other');
const needsPhysicalEquipment = computed(
  () => base.assistanceTypes.length === 0 || base.assistanceTypes.includes('equipment')
);
const skipFollowUps = computed(() => !needsPhysicalEquipment.value && !useDeepSeek.value);
const visibleSteps = computed(() =>
  stepTitles.value.map((title, index) => ({ title, index })).filter(({ index }) => index !== 2 || !skipFollowUps.value)
);
const needsDigitalDetails = computed(() => base.assistanceTypes.includes('digital-tools'));
const serviceQuestionGroups = computed(() =>
  assistanceOptions.value.filter((option) => base.assistanceTypes.some((kind) => kind === option.value) && option.value !== 'equipment')
    .map((option) => ({ kind: option.value, label: option.label, questions: getServiceQuestions(option.value, lang.value) }))
);
const serviceQuestions = computed(() => serviceQuestionGroups.value.flatMap(({ questions }) => questions));

const climateRelevant = computed(() => /agriculture|food processing|manufacturing|tourism/i.test(industry.value));
const environment = computed(() => climateRelevant.value || showSiteConditions.value ? base.environmentalConditions : []);
const guidedQuestions = computed(() =>
  needsPhysicalEquipment.value
    ? getAssessmentQuestions(industry.value, readiness.productionChallenges, lang.value, ['equipment'])
    : []
);
const capacity = computed<GuidedAssessment['capacity']>(() =>
  typeof base.capacityAmount === 'number' && base.capacityUnit && base.capacityPeriod
    ? { amount: base.capacityAmount, unit: base.capacityUnit, period: base.capacityPeriod }
    : null
);
const budgetRange = computed(() => typeof base.budgetPhp !== 'number' ? readiness.budgetRange :
  base.budgetPhp < 10_000 ? 'low' : base.budgetPhp <= 50_000 ? 'medium' : 'high'
);
const budgetLabel = computed(() => budgetOptions.value.find((option) => option.value === readiness.budgetRange)?.label);
const answeredFollowUps = computed<GuidedAssessment['followUps']>(() =>
  [
    ...[...serviceQuestions.value, ...guidedQuestions.value].map((item) => ({ ...item, origin: 'question-bank' as const })),
    ...aiQuestions.value.map((item) => ({ ...item, origin: 'deepseek' as const }))
  ].filter((item) => followUpAnswers[item.id]?.trim()).map(({ id, question, origin }) =>
    ({ id, question, origin, answer: followUpAnswers[id].trim() })
  )
);
const draftGuided = computed<GuidedAssessment>(() => ({
  version: 1,
  ...(base.assistanceTypes.length ? { assistanceTypes: [...base.assistanceTypes] } : {}),
  product: needsPhysicalEquipment.value ? base.product : '',
  process: needsPhysicalEquipment.value ? base.process : '',
  bottleneck: needsPhysicalEquipment.value ? base.bottleneck : '',
  equipment: needsPhysicalEquipment.value ? base.equipment : '',
  capacity: needsPhysicalEquipment.value ? capacity.value : null,
  availablePower: needsPhysicalEquipment.value ? base.availablePower : '',
  workspace: needsPhysicalEquipment.value ? base.workspace : '',
  environmentalConditions: needsPhysicalEquipment.value ? [...environment.value] : [],
  budgetPhp: (needsPhysicalEquipment.value || needsDigitalDetails.value) && typeof base.budgetPhp === 'number' ? base.budgetPhp : null,
  rawMaterialSupply: needsPhysicalEquipment.value ? base.rawMaterialSupply || undefined : undefined,
  wasteDisposalReady: needsPhysicalEquipment.value ? base.wasteDisposalReady || undefined : undefined,
  counterpartEquityReady: needsPhysicalEquipment.value ? base.counterpartEquityReady || undefined : undefined,
  followUps: answeredFollowUps.value
}));

function setLang(nextLang: AssessmentLang) {
  if (lang.value === nextLang) return;
  lang.value = nextLang;
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
  } catch {
    // Ignore storage errors
  }
  if (stage.value === 2 && useDeepSeek.value && profile.value) {
    lastContext = '';
    void loadFollowUps();
  }
}

async function loadProfile() {
  loadingProfile.value = true;
  profileError.value = '';
  try {
    profile.value = await getBusinessProfile();
  } catch (e) {
    profile.value = null;
    profileError.value = asError(e);
  } finally {
    loadingProfile.value = false;
  }
}

function draftKey(): string | null {
  const uid = auth.currentUser?.uid;
  return uid ? `matchpath-assessment-draft:${uid}` : null;
}

function saveDraft(): void {
  const key = draftKey();
  if (!key || !profile.value || submitted) return;
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        stage: stage.value,
        maxVisitedStage: maxVisitedStage.value,
        showSiteConditions: showSiteConditions.value,
        useDeepSeek: useDeepSeek.value,
        base: { ...base },
        readiness: { ...readiness },
        followUpAnswers: { ...followUpAnswers }
      })
    );
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function restoreDraft(): void {
  const key = draftKey();
  if (!key) return;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const saved = JSON.parse(raw) as Record<string, any>;
    if (saved.base) Object.assign(base, saved.base);
    if (saved.readiness) Object.assign(readiness, saved.readiness);
    if (saved.followUpAnswers) Object.assign(followUpAnswers, saved.followUpAnswers);
    if (typeof saved.showSiteConditions === 'boolean') showSiteConditions.value = saved.showSiteConditions;
    if (typeof saved.useDeepSeek === 'boolean') useDeepSeek.value = saved.useDeepSeek;
    if (typeof saved.stage === 'number' && saved.stage >= 0 && saved.stage <= 3) stage.value = saved.stage;
    if (stage.value === 2 && skipFollowUps.value) stage.value = 3;
    if (typeof saved.maxVisitedStage === 'number') maxVisitedStage.value = Math.max(stage.value, saved.maxVisitedStage);
    draftRestored.value = Boolean(base.product || base.process || base.bottleneck || base.assistanceTypes.length);
  } catch {
    // Ignore malformed draft payload.
  }
}

function resetForm() {
  stage.value = 0;
  maxVisitedStage.value = 0;
  triedStage0.value = false;
  triedStage1.value = false;
  draftRestored.value = false;
  error.value = '';
  showSiteConditions.value = false;
  useDeepSeek.value = true;
  Object.assign(base, {
    assistanceTypes: [],
    product: '', process: '', bottleneck: '', equipment: '', capacityAmount: '',
    capacityUnit: '', capacityPeriod: '', availablePower: 'Power supply not verified',
    workspace: 'Space not yet confirmed', environmentalConditions: [], budgetPhp: '',
    rawMaterialSupply: '', wasteDisposalReady: '', counterpartEquityReady: ''
  });
  Object.assign(readiness, {
    digitalMaturity: 0, inventoryManagement: '', accountingMethod: '', onlinePresence: '',
    productionChallenges: [], connectivity: '', budgetRange: 'unknown', goals: []
  });
  Object.keys(followUpAnswers).forEach((id) => delete followUpAnswers[id]);
  aiQuestions.value = [];
  aiStatus.value = 'idle';
  lastContext = '';
}

function clearDraft(): void {
  const key = draftKey();
  if (key) {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  }
  resetForm();
}

watch(
  [stage, showSiteConditions, useDeepSeek, base, readiness, followUpAnswers],
  () => {
    saveDraft();
  },
  { deep: true }
);

onIonViewWillEnter(() => {
  if (submitted) {
    clearDraft();
    submitted = false;
  }
  void loadProfile().then(() => {
    if (profile.value && !base.product && !base.process && !base.bottleneck) restoreDraft();
    if (profile.value && stage.value === 2 && useDeepSeek.value) void loadFollowUps();
  });
});
onIonViewWillLeave(() => {
  request?.abort();
  if (aiStatus.value === 'loading') aiStatus.value = 'idle';
});

function retryFollowUps() {
  lastContext = '';
  void loadFollowUps();
}

async function loadFollowUps() {
  const context = {
    industry: industry.value,
    product: needsPhysicalEquipment.value ? base.product : industry.value,
    process: draftGuided.value.process.slice(0, 200),
    challenge: needsPhysicalEquipment.value
      ? [base.bottleneck.slice(0, 115), environment.value.slice(0, 2).join(', '), base.availablePower].filter(Boolean).join('. ').slice(0, 200)
      : serviceQuestions.value.filter((item) => !item.id.startsWith('assist-ip-')).map((item) => followUpAnswers[item.id]).filter(Boolean).join('. ').slice(0, 200),
    coveredQuestions: [
      ...(needsPhysicalEquipment.value
        ? ['Main product or service', 'Current process', 'Main bottleneck', 'Current equipment', 'Production or service volume', 'Available power', 'Space for equipment', 'Budget range']
        : []),
      ...serviceQuestions.value.map((item) => item.question),
      ...guidedQuestions.value.map((item) => item.question)
    ].slice(0, 16).map((question) => question.slice(0, 160)),
    ...(base.assistanceTypes.length ? { assistanceTypes: [...base.assistanceTypes] } : {}),
    ...(lang.value === 'tl' ? { language: 'tl' as const } : {})
  };
  const key = JSON.stringify(context);
  if (key === lastContext) return;

  request?.abort();
  const current = new AbortController();
  request = current;
  for (const item of aiQuestions.value) delete followUpAnswers[item.id];
  aiQuestions.value = [];
  aiStatus.value = 'loading';
  const suggestions = await suggestAssessmentFollowUps(context, current.signal);
  if (current.signal.aborted) return;

  const seen = new Set(guidedQuestions.value.map((item) => item.question.trim().toLowerCase()));
  aiQuestions.value = suggestions.filter((item) => {
    const label = item.question.trim().toLowerCase();
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  });
  aiStatus.value = 'ready';
  lastContext = key;
}

async function moveTo(next: number) {
  if (stage.value === 2 && aiStatus.value === 'loading') {
    request?.abort();
    aiStatus.value = 'idle';
  }
  error.value = '';
  stage.value = next;
  maxVisitedStage.value = Math.max(maxVisitedStage.value, next);
  await nextTick();
  stageHeading.value?.focus();
  if (next !== 2) return;
  if (useDeepSeek.value) {
    void loadFollowUps();
  } else {
    for (const item of aiQuestions.value) delete followUpAnswers[item.id];
    aiQuestions.value = [];
    lastContext = '';
    aiStatus.value = 'idle';
  }
}

async function advance() {
  if (saving.value || !profile.value) return;
  if (stage.value === 0 || stage.value === 3) {
    triedStage0.value = true;
    if (serviceQuestionGroups.value.some(({ questions }) => questions[0] && !followUpAnswers[questions[0].id]?.trim())) {
      if (stage.value === 3) await moveTo(0);
      error.value = copy.value.missingServiceAnswer;
      return;
    }
    if (needsPhysicalEquipment.value && (!base.product || !base.process || !base.bottleneck || (!readiness.productionChallenges.length && !base.assistanceTypes.length))) {
      if (stage.value === 3) await moveTo(0);
      error.value = copy.value.errStage0;
      return;
    }
  }
  if (stage.value === 1 || stage.value === 3) {
    triedStage1.value = true;
    const anyCapacity = base.capacityAmount !== '' || base.capacityUnit || base.capacityPeriod;
    if (needsPhysicalEquipment.value && anyCapacity && (!capacity.value || !Number.isFinite(capacity.value.amount) || capacity.value.amount < 0)) {
      if (stage.value === 3) await moveTo(1);
      error.value = copy.value.errCapacity;
      return;
    }
    if ((needsPhysicalEquipment.value || needsDigitalDetails.value) && base.budgetPhp !== '' && (!Number.isInteger(base.budgetPhp) || base.budgetPhp < 0)) {
      if (stage.value === 3) await moveTo(1);
      error.value = copy.value.errBudget;
      return;
    }
    if ((needsPhysicalEquipment.value || needsDigitalDetails.value) &&
      (!readiness.digitalMaturity || digitalFields.value.some((field) => !readiness[field.key]))) {
      if (stage.value === 3) await moveTo(1);
      error.value = copy.value.errDigital;
      return;
    }
  }
  if (stage.value < 3) {
    await moveTo(stage.value === 1 && skipFollowUps.value ? 3 : stage.value + 1);
    return;
  }

  saving.value = true;
  error.value = '';
  try {
    await submitAssessment(
      {
        ...readiness,
        ...(!needsPhysicalEquipment.value ? { productionChallenges: [], goals: [] } : {}),
        ...(!needsPhysicalEquipment.value && !needsDigitalDetails.value
          ? { digitalMaturity: 0, inventoryManagement: '', accountingMethod: '', onlinePresence: '', connectivity: '' }
          : {}),
        budgetRange: needsPhysicalEquipment.value || needsDigitalDetails.value ? budgetRange.value : 'unknown',
        guided: draftGuided.value
      },
      profile.value.businessName, profile.value.industry
    );
    submitted = true;
    clearDraft();
    await router.push('/msme/technology-matching');
  } catch (e) {
    error.value = asError(e);
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.assessment { max-width: 800px; margin-inline: auto; }
.intro-with-lang {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 18px;
}
.lang-switch {
  display: inline-flex;
  padding: 4px;
  border-radius: 999px;
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass);
  backdrop-filter: var(--mp-blur);
  -webkit-backdrop-filter: var(--mp-blur);
  box-shadow: var(--mp-glass-shadow);
  flex: none;
}
.lang-btn {
  min-height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--mp-muted);
  font: inherit;
  font-size: var(--mp-text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}
.lang-btn:hover {
  color: var(--mp-ink);
}
.lang-btn.active {
  background: var(--mp-accent);
  color: #ffffff;
}
.steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; padding: 0; margin: 0 0 16px; list-style: none; }
.steps li { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 10px; color: var(--mp-muted); background: var(--mp-glass); border: 1px solid var(--mp-glass-border); border-radius: var(--mp-radius-md); font-size: var(--mp-text-sm); font-weight: 600; backdrop-filter: var(--mp-blur); -webkit-backdrop-filter: var(--mp-blur); }
.steps span { display: grid; place-items: center; flex: 0 0 20px; height: 20px; border-radius: var(--mp-radius-sm); background: var(--mp-surface-subtle); font-variant-numeric: tabular-nums; }
.steps li[aria-current="step"] { color: var(--mp-ink); border-color: var(--mp-accent); background: var(--mp-glass-tint); }
.steps li[aria-current="step"] span { background: var(--mp-accent); color: #ffffff; }
.assessment-form { display: grid; gap: 14px; }
h2 { margin: 0 0 6px; font-size: clamp(1.5rem, 4vw, 2rem); }
.context { color: var(--mp-muted); margin: 0 0 16px; font-size: var(--mp-text-body); line-height: 1.55; }
.fields, .follow-up-section, .readiness, .capacity { display: grid; gap: 14px; min-width: 0; }
.follow-up-section + .follow-up-section { margin-top: 20px; padding-top: 14px; border-top: 1px solid var(--mp-border); }
.follow-up-section h3, .follow-up-section p { margin: 0; }
.follow-up-section small { color: var(--mp-muted); font-weight: 400; }
label { display: grid; gap: 6px; min-width: 0; font-size: var(--mp-text-sm); font-weight: 600; }
.draft-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; margin-bottom: 12px; border: 1px solid var(--mp-glass-border); border-radius: var(--mp-radius-md); background: var(--mp-glass-tint); backdrop-filter: var(--mp-blur); -webkit-backdrop-filter: var(--mp-blur); font-size: var(--mp-text-body); color: var(--mp-ink); }
.draft-reset { background: transparent; border: 1px solid var(--mp-accent); color: var(--mp-accent); border-radius: var(--mp-radius-md); padding: 6px 12px; min-height: 36px; font: inherit; font-size: var(--mp-text-sm); font-weight: 600; cursor: pointer; transition: background-color 160ms var(--mp-ease), color 160ms var(--mp-ease); }
.draft-reset:hover { background: var(--mp-accent); color: #ffffff; }
.non-equip-banner { margin: 0; padding: 12px 14px; border-radius: var(--mp-radius-md); border: 1px solid rgba(15, 76, 173, 0.24); border-left: 4px solid var(--mp-accent); background: var(--mp-glass-tint); color: var(--mp-ink); font-size: var(--mp-text-sm); line-height: 1.5; }
.ai-fallback-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.ai-fallback-row p { margin: 0; }
.step-jump { display: inline-flex; align-items: center; gap: 7px; border: 0; background: transparent; padding: 0; font: inherit; color: var(--mp-accent); cursor: pointer; text-align: left; }
input:not([type="checkbox"]), select, textarea { font: inherit; font-size: 16px; font-weight: 400; min-height: 44px; width: 100%; min-width: 0; padding: 9px 11px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface); color: var(--mp-ink); transition: border-color 160ms var(--mp-ease); }
:is(input:not([type="checkbox"]), select, textarea)[aria-invalid="true"] { border-color: var(--mp-danger-ink); background: #fff9f9; }
textarea { resize: vertical; }
.checks, .readiness, .capacity { margin: 0; padding: 14px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); }
legend { padding: 0 6px; color: var(--mp-ink); font-weight: 600; }
.checks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.checks label, .condition-toggle { display: flex; gap: 9px; align-items: center; min-height: 44px; }
.checks input, .condition-toggle input { width: 18px; height: 18px; flex: none; accent-color: var(--mp-accent); }
.field-grid, .capacity > div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.capacity > div { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.next-guide-box {
  margin-top: 14px;
  padding: 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  display: grid;
  gap: 8px;
  font-size: var(--mp-text-sm);
  color: var(--mp-ink);
}
.next-guide-box ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; line-height: 1.5; }
@media (max-width: 570px) {
  .steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .field-grid, .capacity > div { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 420px) {
  .checks { grid-template-columns: minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) {
  .lang-btn, .draft-reset, input, select, textarea { transition: none; }
}
</style>
