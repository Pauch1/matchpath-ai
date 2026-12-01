<template>
  <ion-page class="setup-app-page">
    <workspace-header
      :title="isSetupTrack ? 'SETUP application' : 'DOST service request'"
      back-href="/msme/dashboard"
      :show-msme-nav="true"
    />
    <ion-content class="ion-padding">
      <div class="page">
        <header class="mp-intro">
          <h1>
            {{
              isSetupTrack
                ? 'DOST SETUP application & requirements'
                : `DOST ${SERVICE_TRACKS[activeTrack].label} request & requirements`
            }}
          </h1>
          <p v-if="isSetupTrack">
            One-stop workspace to draft your SETUP Project Proposal with AI coaching, upload PDF/image proofs,
            and track every DOST stage from PSTO intake to MOA &amp; PDC release.
          </p>
          <p v-else>
            Submit starter requirements for <strong>{{ SERVICE_TRACKS[activeTrack].destination }}</strong>, upload supporting
            files, and track your request from PSTO intake to service fulfillment — no equipment loan, RTEC, MOA, or PDC required.
          </p>
        </header>

        <workspace-skeleton v-if="loading" label="Loading DOST request" :cards="2" />

        <div v-else-if="error" class="mp-error-box">
          <p role="alert" class="mp-feedback">{{ error }}</p>
          <ion-button fill="outline" @click="load">Try again</ion-button>
        </div>

        <section v-else-if="!app" class="mp-detail empty-state">
          <h2>
            {{
              newTrack === 'setup-ifund'
                ? 'No SETUP application started yet'
                : `No ${SERVICE_TRACKS[newTrack].label} request started yet`
            }}
          </h2>
          <p v-if="latestAssessment">
            Your latest assessment for <strong>{{ latestAssessment.businessName }}</strong> is ready.
            {{
              newTrack === 'setup-ifund'
                ? 'Choose your phase and refund term to unlock the AI Proposal Builder and 12-item proof checklist.'
                : `Start a lightweight ${SERVICE_TRACKS[newTrack].label} request routed to ${SERVICE_TRACKS[newTrack].destination}.`
            }}
          </p>
          <p v-else>
            Save your business profile and submit a guided assessment first so DOST can screen your technology needs.
          </p>
          <div v-if="latestAssessment" class="start-options">
            <label class="mp-field">
              DOST assistance track
              <select v-model="newTrack">
                <option v-for="t in trackOptions" :key="t.value" :value="t.value">
                  {{ t.label }} — {{ t.destination }}
                </option>
              </select>
            </label>
            <template v-if="newTrack === 'setup-ifund'">
              <label class="mp-field">
                SETUP Phase (unlimited phases for good payers)
                <select v-model.number="newPhase">
                  <option :value="1">Phase 1 · New SETUP Applicant</option>
                  <option :value="2">Phase 2 · Renewal / Expansion</option>
                  <option :value="3">Phase 3+ · Subsequent Upgrade</option>
                </select>
              </label>
              <label class="mp-field">
                Preferred 0% interest refund term
                <select v-model.number="newRefundMonths">
                  <option :value="36">3 Years (36 monthly PDCs)</option>
                  <option :value="60">5 Years (60 monthly PDCs)</option>
                </select>
              </label>
            </template>
          </div>
          <div class="cta-row">
            <ion-button v-if="latestAssessment" :disabled="creating" @click="startApplication(newTrack)">
              {{
                creating
                  ? 'Starting request…'
                  : newTrack === 'setup-ifund'
                    ? 'Start DOST SETUP application'
                    : `Start DOST ${SERVICE_TRACKS[newTrack].label} request`
              }}
            </ion-button>
            <ion-button v-else router-link="/msme/assessment">Go to assessment</ion-button>
            <ion-button fill="outline" router-link="/msme/business-profile">Review eligibility</ion-button>
          </div>
        </section>

        <template v-else>
          <!-- Track switcher & multi-service creator (one case per track per assessment) -->
          <section
            v-if="applications.length > 1 || (latestAssessment && availableAdditionalTracks.length)"
            class="mp-detail track-bar"
            aria-label="Your DOST cases"
          >
            <div class="track-bar-row">
              <div class="track-pills" role="tablist" aria-label="Active DOST service requests">
                <button
                  v-for="item in applications"
                  :key="item.id"
                  type="button"
                  role="tab"
                  class="track-pill"
                  :class="{ active: item.id === app.id }"
                  :aria-selected="item.id === app.id"
                  @click="selectApplication(item.id)"
                >
                  <strong>{{ SERVICE_TRACKS[applicationTrack(item)].label }}</strong>
                  <span>{{ applicationStageLabel(item) }}</span>
                </button>
              </div>
              <button
                v-if="latestAssessment && availableAdditionalTracks.length"
                type="button"
                class="add-track-toggle"
                :aria-expanded="showNewTrackForm"
                @click="toggleAdditionalTrackForm"
              >
                {{ showNewTrackForm ? 'Cancel' : '+ Request another DOST service' }}
              </button>
            </div>

            <div v-if="showNewTrackForm && latestAssessment" class="new-track-drawer">
              <p class="muted-sub">
                Create an additional service case under your <strong>{{ latestAssessment.businessName }}</strong> assessment
                (each assessment supports one case per DOST track).
              </p>
              <div class="start-options">
                <label class="mp-field">
                  Additional DOST track
                  <select v-model="additionalTrack">
                    <option v-for="t in availableAdditionalTracks" :key="t.value" :value="t.value">
                      {{ t.label }} — {{ t.destination }}
                    </option>
                  </select>
                </label>
                <template v-if="additionalTrack === 'setup-ifund'">
                  <label class="mp-field">
                    SETUP Phase
                    <select v-model.number="newPhase">
                      <option :value="1">Phase 1 · New SETUP Applicant</option>
                      <option :value="2">Phase 2 · Renewal / Expansion</option>
                      <option :value="3">Phase 3+ · Subsequent Upgrade</option>
                    </select>
                  </label>
                  <label class="mp-field">
                    Preferred 0% interest refund term
                    <select v-model.number="newRefundMonths">
                      <option :value="36">3 Years (36 monthly PDCs)</option>
                      <option :value="60">5 Years (60 monthly PDCs)</option>
                    </select>
                  </label>
                </template>
              </div>
              <div class="cta-row">
                <ion-button size="small" :disabled="creating" @click="startApplication(additionalTrack)">
                  {{
                    creating
                      ? 'Creating request…'
                      : additionalTrack === 'setup-ifund'
                        ? 'Create DOST SETUP application'
                        : `Create ${SERVICE_TRACKS[additionalTrack].label} request`
                  }}
                </ion-button>
              </div>
            </div>
          </section>

          <!-- Current stage summary (track-aware: hides iFund/MOA/PDC on non-SETUP tracks) -->
          <section class="stage-banner" aria-label="Application overview">
            <div>
              <p v-if="isSetupTrack" class="eyebrow">
                Phase {{ app.setupPhase ?? 1 }} · {{ app.programTrack }} · {{ app.officeLevel ?? 'PSTO' }} · {{ app.approvalTier }} tier
              </p>
              <p v-else class="eyebrow">
                {{ SERVICE_TRACKS[activeTrack].label }} · Receiving unit: {{ SERVICE_TRACKS[activeTrack].destination }} · {{ app.officeLevel ?? 'PSTO' }}
              </p>
              <h2>{{ activeStageLabel(app.stage) }}</h2>
              <p v-if="isSetupTrack" class="banner-sub">
                {{ app.businessName }} · {{ app.industry }} · Requested iFund:
                <b>₱{{ app.requestedAmount.toLocaleString('en-PH') }}</b>
                <template v-if="app.approvedAmount">
                  · DOST Approved / Recommended:
                  <b>₱{{ app.approvedAmount.toLocaleString('en-PH') }}</b>
                </template>
                (0% interest · {{ app.graceMonths }}-mo grace · est.
                <b>₱{{ refundEst.monthlyRefund36.toLocaleString('en-PH') }}/mo</b> × {{ app.refundMonths }} mos)
              </p>
              <p v-else class="banner-sub">
                {{ app.businessName }} · {{ app.industry }} · Non-funding DOST technical service &amp; referral pathway
              </p>
              <p v-if="app.classification" class="banner-class">
                Classification: <b>{{ app.classification.businessSector }}</b> · {{ app.classification.primaryDomain }}
                · Referral: <b>{{ app.classification.referralTier }}</b>
              </p>
            </div>
            <div class="banner-metrics">
              <div>
                <strong>{{ progress.submitted }}/{{ progress.totalRequired }}</strong>
                <span>{{ isSetupTrack ? 'Docs submitted' : 'Items submitted' }} ({{ progress.verified }} verified)</span>
              </div>
              <div v-if="isSetupTrack">
                <strong>{{ app.hardCopySubmitted ? 'Received' : 'Pending' }}</strong>
                <span>Hard copy at PSTO</span>
              </div>
              <div v-else>
                <strong>{{ screeningStatusLabel }}</strong>
                <span>Advisory pre-check</span>
              </div>
              <div v-if="isSetupTrack && app.moaNumber">
                <strong>{{ app.moaNumber }}</strong>
                <span>MOA · {{ app.pdcCount ?? 0 }} PDCs</span>
              </div>
            </div>
          </section>

          <section v-if="isSetupTrack" class="mp-detail next-action" aria-labelledby="next-action-heading">
            <h2 id="next-action-heading">Next action</h2>
            <p>{{ setupNextAction }}</p>
          </section>

          <section class="mp-detail" aria-label="Application stages">
            <component :is="isSetupTrack ? 'details' : 'div'" :key="app.id" class="pipeline-disclosure">
              <summary v-if="isSetupTrack">View all SETUP stages</summary>
              <div v-else class="sec-head">
                <h2>Service fulfillment stages</h2>
                <span class="mp-pill" :class="stagePillTone(app.stage)">{{ activeStageLabel(app.stage) }}</span>
              </div>
              <ol class="pipeline-steps">
                <li
                  v-for="(meta, idx) in activeStageMeta"
                  :key="meta.stage"
                  :class="{
                    done: isStagePassed(meta.stage),
                    current: app.stage === meta.stage
                  }"
                  :aria-current="app.stage === meta.stage ? 'step' : undefined"
                >
                  <div class="step-top">
                    <span class="step-num">{{ idx + 1 }}</span>
                    <small>{{ meta.timeline }}</small>
                  </div>
                  <strong>{{ meta.label }}</strong>
                  <p>{{ meta.description }}</p>
                </li>
              </ol>
            </component>
            <div v-if="app.stage === 'returned' || app.stage === 'disapproved'" class="return-alert" role="status">
              <template v-if="app.stage === 'returned' && app.returnDetails">
                <strong>{{ isSetupTrack ? 'Returned for revision' : 'Additional information requested' }} — action needed by {{ app.returnDetails.nextActor }}:</strong>
                <p style="margin: 4px 0 0;">{{ app.returnDetails.correctionNeeded }}</p>
                <small style="display: block; margin-top: 4px; opacity: 0.85;">
                  Logged by {{ app.returnDetails.returnedBy }} · {{ formatDate(app.returnDetails.returnedAt) }}
                </small>
              </template>
              <template v-else>
                <strong>{{ activeStageLabel(app.stage) }}:</strong>
                {{ latestHistoryNote || 'See DOST staff remarks in the timeline below.' }}
              </template>
            </div>
          </section>

          <!-- AI-Guided SETUP Project Proposal Builder (SETUP iFund ONLY) -->
          <section v-if="isSetupTrack" class="mp-detail proposal-section" aria-labelledby="proposal-heading">
            <div class="sec-head">
              <div>
                <h2 id="proposal-heading">AI-guided SETUP Project Proposal (Official DOST Form 001 format)</h2>
                <p class="muted-sub">
                  Aligned with the official DOST SETUP Project Proposal outline (Sections I–X: Project Title, Proponent &amp;
                  Cost, Objectives, Technical &amp; Canvassed Equipment, Marketing, Management, Financial/LIB &amp; 0% Refund,
                  Employment/Community Impact, and Waste Disposal).
                </p>
              </div>
              <span class="mp-pill" :class="proposalDraft.executiveSummary ? 'ok' : 'warn'">
                {{ proposalDraft.executiveSummary ? 'Proposal drafted' : 'Not yet drafted' }}
              </span>
            </div>

            <div class="cta-row">
              <ion-button :disabled="loadingQuestions" @click="loadAiProposalQuestions">
                {{ loadingQuestions ? 'Preparing tailored questions…' : proposalQuestions.length ? 'Refresh AI questions' : 'Ask AI for tailored proposal questions' }}
              </ion-button>
              <ion-button
                v-if="proposalDraft.executiveSummary"
                fill="outline"
                :disabled="downloadingPdf"
                @click="downloadProposalPdf"
              >
                {{ downloadingPdf ? 'Generating Form 001 PDF…' : 'Download Official DOST Form 001 (.pdf)' }}
              </ion-button>
              <ion-button
                v-if="proposalDraft.executiveSummary"
                fill="outline"
                :disabled="attachingPdf"
                @click="attachProposalPdf"
              >
                {{ attachingPdf ? 'Attaching PDF…' : 'Attach Form 001 PDF to Checklist' }}
              </ion-button>
            </div>

            <p v-if="proposalMsg" role="status" class="proposal-ok">{{ proposalMsg }}</p>

            <div v-if="proposalQuestions.length" class="question-coach">
              <div class="sec-head">
                <strong>Step 1 · Answer questions about your business</strong>
                <span class="mp-pill">{{ questionsMode === 'deepseek' ? 'DeepSeek AI coach' : 'Guided DOST template' }}</span>
              </div>
              <div class="coach-list">
                <label v-for="q in proposalQuestions" :key="q.id" class="mp-field">
                  <span>
                    <span class="pillar-tag">{{ q.pillar }}</span> {{ q.question }}
                  </span>
                  <small v-if="q.hint" class="muted-sub">{{ q.hint }}</small>
                  <textarea v-model.trim="q.answer" rows="2" maxlength="500" placeholder="Type your plain-language answer (English or Taglish)…" />
                </label>
              </div>
              <div class="cta-row">
                <ion-button :disabled="draftingProposal" @click="generateProposal">
                  {{ draftingProposal ? 'Drafting DOST SETUP Proposal…' : 'Generate DOST SETUP Proposal (Form 001)' }}
                </ion-button>
              </div>
            </div>

            <div v-if="proposalDraft.executiveSummary" class="proposal-editor">
              <div class="sec-head">
                <strong>Step 2 · Review, edit &amp; save your DOST SETUP Form 001 Proposal</strong>
                <span class="mp-pill">
                  {{ proposalDraft.generatedMode === 'deepseek' ? 'Drafted by DeepSeek AI' : 'Structured DOST Draft' }}
                </span>
              </div>

              <!-- Auto-populated Proponent & Cost Header (Sections II & III) -->
              <div class="form001-meta">
                <div><span>Proponent / Enterprise</span><strong>{{ app.businessName }} ({{ profile?.ownerName || 'Owner on file' }})</strong></div>
                <div><span>Production Site</span><strong>{{ profile?.address || 'Province / site from Business Profile' }}</strong></div>
                <div><span>DOST SETUP Requested</span><strong>₱{{ app.requestedAmount.toLocaleString('en-PH') }} (0% interest · {{ app.refundMonths || 36 }} mos)</strong></div>
                <div><span>Registration &amp; Workforce</span><strong>{{ profile?.registrationType || 'In progress' }} · {{ profile?.employeeCount ?? 0 }} staff</strong></div>
              </div>

              <div class="proposal-fields">
                <label class="mp-field">I. Project Title
                  <input v-model="proposalDraft.projectTitle" class="doc-input" maxlength="240" placeholder="Technology Upgrading of [Business Name]’s Production Line under DOST SETUP 4.0" />
                </label>
                <label class="mp-field">IV-A. Executive Summary
                  <textarea v-model="proposalDraft.executiveSummary" rows="3" />
                </label>
                <label class="mp-field">IV-B. General &amp; Specific Objectives
                  <textarea v-model="proposalDraft.objectives" rows="3" />
                </label>
                <label class="mp-field">V-A. Technical / Technological Aspect (Current Bottleneck, Proposed Equipment Specs &amp; Canvassed Suppliers)
                  <textarea v-model="proposalDraft.technicalAspect" rows="4" />
                </label>
                <label class="mp-field">V-B. Implementation Schedule of Activities
                  <textarea v-model="proposalDraft.scheduleOfActivities" rows="3" />
                </label>
                <label class="mp-field">VI. Marketing Aspect (Target Market, Outlets, Pricing, Competitors &amp; Packaging)
                  <textarea v-model="proposalDraft.marketingAspect" rows="2" />
                </label>
                <label class="mp-field">VII. Management / Administrative Aspect (Company Background, Org Roles &amp; Manpower)
                  <textarea v-model="proposalDraft.managementAspect" rows="2" />
                </label>
                <label class="mp-field">VIII-A. Financial Aspect &amp; Profit Impact
                  <textarea v-model="proposalDraft.financialImpact" rows="3" />
                </label>
                <label class="mp-field">VIII-B. Line-Item Budget (LIB — DOST Equipment Capital Outlay vs. Proponent Counterpart)
                  <textarea v-model="proposalDraft.lineItemBudget" rows="3" />
                </label>
                <label class="mp-field">VIII-C. Proponent Counterpart Contribution (Cash / In-Kind: Freight, Insurance, Space, Working Capital)
                  <textarea v-model="proposalDraft.proponentCounterpart" rows="2" />
                </label>
                <label class="mp-field">VIII-D. Proposed 0% Interest Refund Scheme (36 or 60 Monthly PDCs)
                  <textarea v-model="proposalDraft.repaymentScheme" rows="2" />
                </label>
                <label class="mp-field">IX-A. Employment Impact (Local Jobs Created / Sustained)
                  <textarea v-model="proposalDraft.employmentImpact" rows="2" />
                </label>
                <label class="mp-field">IX-B. Community &amp; Local Supply Impact
                  <textarea v-model="proposalDraft.communityImpact" rows="2" />
                </label>
                <label class="mp-field">X. Waste Management &amp; Environmental Compliance Plan
                  <textarea v-model="proposalDraft.wasteDisposalPlan" rows="2" />
                </label>
              </div>
              <div class="cta-row">
                <ion-button :disabled="savingProposal" @click="saveProposalEdits">
                  {{ savingProposal ? 'Saving…' : 'Save proposal edits' }}
                </ion-button>
                <ion-button fill="outline" :disabled="downloadingPdf" @click="downloadProposalPdf">
                  {{ downloadingPdf ? 'Generating Form 001 PDF…' : 'Download Official DOST Form 001 (.pdf)' }}
                </ion-button>
                <ion-button fill="outline" :disabled="attachingPdf" @click="attachProposalPdf">
                  {{ attachingPdf ? 'Attaching PDF…' : 'Attach Form 001 PDF to Checklist' }}
                </ion-button>
              </div>
            </div>
          </section>

          <!-- Pinned Canvassing Leads (SETUP iFund ONLY) -->
          <section v-if="isSetupTrack" class="mp-detail" aria-labelledby="canvassing-heading">
            <div class="sec-head">
              <div>
                <h2 id="canvassing-heading">Pinned market-scoping leads for canvassing</h2>
                <p class="muted-sub">
                  Up to 3 equipment leads pinned from Market Scoping to help gather formal quotes. Upload the signed
                  supplier quotations separately under <b>Three (3) Competitive Supplier Quotations</b> below.
                </p>
              </div>
              <ion-button size="small" fill="outline" router-link="/msme/technology-matching">
                {{ app.canvassingShortlist?.length ? 'Edit pinned leads' : 'Open market scoping' }}
              </ion-button>
            </div>
            <div v-if="app.canvassingShortlist?.length" class="canvass-list">
              <article v-for="lead in app.canvassingShortlist" :key="lead.id" class="canvass-card">
                <div class="canvass-top">
                  <strong>{{ lead.supplier }} — {{ lead.model }}</strong>
                  <span class="mp-pill">{{ formatLeadPrice(lead.pricePhp) }}</span>
                </div>
                <p class="muted-sub">{{ lead.base }} · Checked {{ lead.checkedAt }} · {{ lead.delivery }}</p>
                <p v-if="lead.unknowns?.length" class="canvass-warn">
                  Confirm in writing: {{ lead.unknowns[0] }}
                </p>
              </article>
            </div>
            <p v-else class="muted-sub">
              No equipment leads pinned yet. Open Technology Matches to filter Top-5 verified leads and pin up to 3 for canvassing.
            </p>
          </section>

          <!-- Interactive Documentary Checklist with Real Proof Upload -->
          <section class="mp-detail" aria-labelledby="docs-heading">
            <div class="sec-head">
              <div>
                <h2 id="docs-heading">
                  {{ isSetupTrack ? 'SETUP documentary requirements checklist' : 'Service & referral requirements checklist' }}
                </h2>
                <p v-if="isSetupTrack" class="muted-sub">
                  Upload PDF or photo proofs (DTI, BIR Form 2303, Mayor’s Permit, FS, 3 quotes) or mark submitted with a reference note.
                </p>
                <p v-else class="muted-sub">
                  Upload supporting PDF or image files or mark starter items submitted with a reference note.
                </p>
              </div>
              <span class="mp-pill" :class="progress.percentReady === 100 ? 'ok' : 'warn'">
                {{ progress.percentReady }}% ready
              </span>
            </div>

            <p v-if="!isSetupTrack" class="service-confirm-note" role="note">
              <strong>Confirm office-specific requirements:</strong> This starter checklist prepares your file for
              <b>{{ SERVICE_TRACKS[activeTrack].destination }}</b>. Confirm exact local forms, sample preparation rules,
              or applicable testing/filing fees with your DOST PSTO or receiving unit before treating these items as final.
            </p>

            <div class="doc-list">
              <article v-for="doc in app.documents" :key="doc.key" class="doc-row">
                <div class="doc-info">
                  <div class="doc-title-row">
                    <span class="doc-stage-tag">{{ isSetupTrack ? doc.stage : doc.required ? 'Starter' : 'Optional' }}</span>
                    <strong>{{ doc.label }}</strong>
                    <span class="mp-pill" :class="docPillTone(doc.status)">{{ docStatusLabel(doc.status) }}</span>
                    <span v-if="isSetupTrack && doc.hardCopyReceived" class="mp-pill ok">Hard copy received</span>
                    <span
                      v-if="findingForDoc(doc.key)"
                      class="advisory-file-tag"
                      :class="findingForDoc(doc.key)?.result === 'matches-type' ? 'ok' : 'warn'"
                    >
                      {{ findingLabel(findingForDoc(doc.key)!) }}
                    </span>
                  </div>

                  <div v-if="doc.fileUrl" class="uploaded-proof">
                    <span>Proof uploaded: <b>{{ doc.fileName }}</b></span>
                    <a :href="proofHref(doc.fileUrl)" target="_blank" rel="noopener">View / Download proof</a>
                  </div>

                  <div v-if="doc.status !== 'not-applicable'" class="doc-controls">
                    <input
                      v-model.trim="refs[doc.key]"
                      class="doc-input"
                      maxlength="120"
                      placeholder="Reference / permit number or note (optional)"
                      :disabled="doc.status === 'verified' || busyDoc === doc.key"
                    />
                    <label class="upload-btn" :class="{ disabled: busyDoc === doc.key }">
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        :disabled="busyDoc === doc.key"
                        @change="onFileSelect(doc.key, $event)"
                      />
                      <span>{{ busyDoc === doc.key ? 'Uploading…' : doc.fileUrl ? 'Replace proof' : 'Upload PDF / Image' }}</span>
                    </label>
                    <div class="doc-buttons">
                      <ion-button
                        v-if="doc.status === 'missing'"
                        size="small"
                        :disabled="busyDoc === doc.key"
                        @click="setDocStatus(doc.key, 'submitted')"
                      >
                        {{ busyDoc === doc.key ? 'Saving…' : 'Mark submitted' }}
                      </ion-button>
                      <ion-button
                        v-else-if="doc.status === 'submitted'"
                        size="small"
                        fill="outline"
                        :disabled="busyDoc === doc.key"
                        @click="setDocStatus(doc.key, 'missing')"
                      >
                        Mark missing
                      </ion-button>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </section>

          <!-- RTEC Evaluation (SETUP only) & Advisory Pre-Screening Brief -->
          <section v-if="hasFeedbackSection" class="mp-detail" aria-labelledby="rtec-heading">
            <h2 id="rtec-heading">
              {{ isSetupTrack ? 'RTEC evaluation & pre-screening feedback' : 'Advisory readiness check' }}
            </h2>
            <div
              v-if="isSetupTrack && (app.rtec.evaluatedAt || app.rtec.recommendation !== 'pending')"
              class="score-grid"
            >
              <div>
                <span>Technical</span>
                <strong class="mp-metric">{{ app.rtec.technicalScore }}/100</strong>
                <small>{{ app.rtec.technicalNotes || 'No technical remarks yet.' }}</small>
              </div>
              <div>
                <span>Financial</span>
                <strong class="mp-metric">{{ app.rtec.financialScore }}/100</strong>
                <small>{{ app.rtec.financialNotes || 'No financial remarks yet.' }}</small>
              </div>
              <div>
                <span>Market &amp; Supply</span>
                <strong class="mp-metric">{{ app.rtec.marketScore }}/100</strong>
                <small>{{ app.rtec.marketNotes || 'No market remarks yet.' }}</small>
              </div>
            </div>
            <div v-if="app.screening?.status === 'queued'" class="ai-note-box" role="status">
              <strong>Advisory check queued</strong>
              <p class="muted-sub">
                Refreshing automated completeness notes for your uploaded items. Official verification is performed by DOST staff.
              </p>
            </div>
            <div v-else-if="app.aiScreening" class="ai-note-box">
              <div class="sec-head">
                <strong>{{ isSetupTrack ? 'Pre-screening readiness note (advisory)' : 'Automated starter readiness (advisory)' }}</strong>
                <span class="mp-pill">{{ app.aiScreening.overallScore }}/100</span>
              </div>
              <p>{{ app.aiScreening.summary }}</p>
              <small class="muted-sub">
                Advisory indicator only — file-type checks and AI notes are distinct from official DOST staff verification.
              </small>
              <ul v-if="app.aiScreening.suggestedConditions.length">
                <li v-for="cond in app.aiScreening.suggestedConditions" :key="cond">{{ cond }}</li>
              </ul>
            </div>
          </section>

          <!-- Stage Audit Log -->
          <section class="mp-detail" aria-labelledby="history-heading">
            <h2 id="history-heading">{{ isSetupTrack ? 'Application timeline' : 'Request timeline' }}</h2>
            <ol class="history-list">
              <li v-for="(entry, i) in reversedHistory" :key="i">
                <div class="history-top">
                  <strong>{{ activeStageLabel(entry.stage) }}</strong>
                  <small>{{ formatDate(entry.at) }} · {{ entry.actorName }}</small>
                </div>
                <p>{{ entry.note }}</p>
              </li>
            </ol>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, onIonViewWillEnter } from '@ionic/vue';
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getSessionToken } from '@/services/apiClient';
import {
  ALL_STAGE_LABELS,
  SERVICE_TRACKS,
  SETUP_STAGE_META,
  applicationStageLabel,
  applicationTrack,
  checklistProgress,
  estimateSetupRefund,
  inferServiceTrack
} from '@/services/dostWorkflow';
import { formatLeadPrice } from '@/services/marketScoping';
import {
  asError,
  attachProposalPdfToChecklist,
  createSetupApplication,
  draftApplicationProposal,
  fetchProposalQuestions,
  getBusinessProfile,
  getMyApplications,
  getMyAssessments,
  saveApplicationProposal,
  updateApplicationDocument,
  uploadApplicationDocumentProof
} from '@/services/workspaceService';
import type {
  AssessmentRecord,
  BusinessProfile,
  ChecklistDocStatus,
  ProposalQuestion,
  ServiceTrack,
  SetupApplication,
  SetupEvidenceFinding,
  SetupProposal,
  SetupStage
} from '@/types/workspace';

const SERVICE_STAGE_META: { stage: SetupStage; label: string; timeline: string; description: string }[] = [
  {
    stage: 'intake',
    label: 'Received',
    timeline: 'Day 1–2',
    description: 'Request logged by PSTO for initial routing and completeness check.'
  },
  {
    stage: 'tna',
    label: 'Service review',
    timeline: 'Week 1',
    description: 'DOST specialist reviews technical scope, target parameters, or training needs.'
  },
  {
    stage: 'documents',
    label: 'Evidence review',
    timeline: 'Week 1–2',
    description: 'Starter forms, product details, and supporting attachments checked before referral.'
  },
  {
    stage: 'approval',
    label: 'Referred to receiving team',
    timeline: 'Endorsed',
    description: 'Referred to the receiving DOST unit, laboratory, or technical specialist.'
  },
  {
    stage: 'monitoring',
    label: 'Service fulfilled',
    timeline: 'Completed',
    description: 'Testing, IP filing referral, training, consultancy, or onboarding completed.'
  }
];

const route = useRoute();

const loading = ref(true);
const creating = ref(false);
const busyDoc = ref('');
const loadingQuestions = ref(false);
const draftingProposal = ref(false);
const savingProposal = ref(false);
const downloadingPdf = ref(false);
const attachingPdf = ref(false);
const showNewTrackForm = ref(false);
const error = ref('');
const proposalMsg = ref('');
const newTrack = ref<ServiceTrack>('setup-ifund');
const additionalTrack = ref<ServiceTrack>('training');
const selectedAppId = ref('');
const newPhase = ref(1);
const newRefundMonths = ref<36 | 60>(36);
const questionsMode = ref<'deepseek' | 'rules-fallback'>('rules-fallback');

const profile = ref<BusinessProfile | null>(null);
const assessments = ref<AssessmentRecord[]>([]);
const applications = ref<SetupApplication[]>([]);
const proposalQuestions = ref<ProposalQuestion[]>([]);
const refs = reactive<Record<string, string>>({});

function emptyProposalDraft(): SetupProposal {
  return {
    questions: [],
    projectTitle: '',
    objectives: '',
    executiveSummary: '',
    technicalAspect: '',
    scheduleOfActivities: '',
    marketingAspect: '',
    managementAspect: '',
    financialImpact: '',
    proponentCounterpart: '',
    lineItemBudget: '',
    repaymentScheme: '',
    employmentImpact: '',
    communityImpact: '',
    wasteDisposalPlan: ''
  };
}

const proposalDraft = reactive<SetupProposal>(emptyProposalDraft());

const trackOptions = (Object.entries(SERVICE_TRACKS) as [ServiceTrack, { label: string; destination: string }][]).map(
  ([value, meta]) => ({ value, ...meta })
);

const app = computed(
  () => applications.value.find((item) => item.id === selectedAppId.value) ?? applications.value[0] ?? null
);
const latestAssessment = computed(() => assessments.value[0] ?? null);
const activeTrack = computed<ServiceTrack>(() => (app.value ? applicationTrack(app.value) : newTrack.value));
const isSetupTrack = computed(() => activeTrack.value === 'setup-ifund');

const availableAdditionalTracks = computed(() => {
  if (!latestAssessment.value) return [];
  const used = new Set(
    applications.value
      .filter((item) => item.assessmentId === latestAssessment.value!.id)
      .map((item) => applicationTrack(item))
  );
  return trackOptions.filter((opt) => !used.has(opt.value));
});

const screeningStatusLabel = computed(() => {
  const status = app.value?.screening?.status;
  if (status === 'queued') return 'Queued';
  if (status === 'complete' || app.value?.aiScreening) return 'Ready';
  if (status === 'failed') return 'Staff review';
  return 'Pending';
});

const progress = computed(() => (app.value ? checklistProgress(app.value.documents) : checklistProgress([])));
const setupNextAction = computed(() => {
  const application = app.value;
  if (!application) return '';
  const { stage, returnDetails } = application;
  if (stage === 'returned') {
    if (!returnDetails) return 'Review the DOST note below for the requested changes.';
    return returnDetails.nextActor === 'MSME'
      ? returnDetails.correctionNeeded
      : 'Waiting for ' + returnDetails.nextActor + ' to address the requested changes.';
  }
  if (stage === 'disapproved') return 'Review the decision note below for guidance from DOST.';
  if (stage === 'approval') return 'Wait for DOST to record the funding decision.';
  if (stage === 'moa-pdc') return 'Coordinate with your PSTO to complete the agreement and refund documents.';
  if (stage === 'monitoring') return 'Follow the implementation and repayment schedule agreed with DOST.';

  const missing = progress.value.totalRequired - progress.value.submitted;
  if (stage !== 'tna' && missing > 0) {
    return 'Check the requirements below and submit the ' + missing + (missing === 1 ? ' missing document.' : ' missing documents.');
  }
  if (stage === 'tna') return 'Coordinate with your PSTO to schedule or complete the on-site assessment.';
  return 'Wait for DOST to review your documents. Check the tracker for any requested changes.';
});
const refundEst = computed(() =>
  estimateSetupRefund(
    app.value?.approvedAmount ?? app.value?.requestedAmount ?? 0,
    profile.value?.annualRevenueRange,
    latestAssessment.value?.answers.guided?.counterpartEquityReady,
    app.value?.refundMonths === 60 ? 60 : 36
  )
);
const hasFeedbackSection = computed(() => {
  if (!app.value) return false;
  if (app.value.screening?.status === 'queued') return true;
  if (app.value.aiScreening) return true;
  return isSetupTrack.value && Boolean(app.value.rtec.evaluatedAt || app.value.rtec.recommendation !== 'pending');
});
const reversedHistory = computed(() => [...(app.value?.stageHistory ?? [])].reverse());
const latestHistoryNote = computed(() => reversedHistory.value[0]?.note || '');

const activeStageMeta = computed(() => (isSetupTrack.value ? SETUP_STAGE_META : SERVICE_STAGE_META));
function isStagePassed(stage: SetupStage): boolean {
  if (!app.value) return false;
  const order = activeStageMeta.value.map((m) => m.stage);
  const currentIdx = order.indexOf(app.value.stage);
  const checkIdx = order.indexOf(stage);
  return currentIdx >= 0 && checkIdx >= 0 && checkIdx < currentIdx;
}

function activeStageLabel(stage: SetupStage): string {
  return app.value ? applicationStageLabel(app.value, stage) : ALL_STAGE_LABELS[stage] || stage;
}

const stagePillTone = (s: SetupStage) =>
  s === 'monitoring' || s === 'approval' || s === 'moa-pdc'
    ? 'ok'
    : s === 'returned' || s === 'disapproved'
      ? 'danger'
      : 'warn';

const docStatusLabel = (s: ChecklistDocStatus) =>
  s === 'verified' ? 'Verified by DOST' : s === 'submitted' ? 'Submitted' : s === 'not-applicable' ? 'Not applicable' : 'Missing';
const docPillTone = (s: ChecklistDocStatus) =>
  s === 'verified' ? 'ok' : s === 'submitted' ? '' : s === 'not-applicable' ? '' : 'warn';

function findingForDoc(docKey: string): SetupEvidenceFinding | undefined {
  return app.value?.aiScreening?.evidenceFindings?.find((f) => f.documentKey === docKey);
}

function findingLabel(finding: SetupEvidenceFinding): string {
  if (finding.result === 'matches-type') return 'Advisory check: file type matches';
  if (finding.result === 'unreadable') return 'Advisory check: file unreadable';
  return 'Advisory check: staff check needed';
}

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
};

function proofHref(url: string): string {
  const token = getSessionToken();
  return token ? `${url}?token=${encodeURIComponent(token)}` : url;
}

function parseQueryTrack(): ServiceTrack | null {
  const raw = typeof route.query.track === 'string' ? route.query.track : '';
  return raw && Object.hasOwn(SERVICE_TRACKS, raw) ? (raw as ServiceTrack) : null;
}

function syncFromApp(application: SetupApplication | null) {
  Object.assign(proposalDraft, emptyProposalDraft());
  proposalQuestions.value = [];
  proposalMsg.value = '';
  if (!application) return;
  selectedAppId.value = application.id;
  for (const d of application.documents) {
    refs[d.key] = d.reference ?? '';
  }
  if (application.proposal) {
    Object.assign(proposalDraft, application.proposal);
    if (application.proposal.questions?.length) {
      proposalQuestions.value = application.proposal.questions.map((q) => ({ ...q }));
    }
  }
}

function selectApplication(id: string) {
  const target = applications.value.find((item) => item.id === id) ?? null;
  showNewTrackForm.value = false;
  syncFromApp(target);
}

function toggleAdditionalTrackForm() {
  showNewTrackForm.value = !showNewTrackForm.value;
  if (showNewTrackForm.value && availableAdditionalTracks.value.length) {
    additionalTrack.value = availableAdditionalTracks.value[0].value;
  }
}

async function load(): Promise<void> {
  if (!app.value) loading.value = true;
  error.value = '';
  try {
    const [p, a, apps] = await Promise.all([getBusinessProfile(), getMyAssessments(), getMyApplications()]);
    profile.value = p;
    assessments.value = a;
    applications.value = apps;
    if (p?.priorDostAssistance) newPhase.value = 2;

    const queryTrack = parseQueryTrack();
    const inferred = inferServiceTrack(a[0]?.answers.guided?.assistanceTypes);
    newTrack.value = queryTrack ?? inferred;

    const preferredApp =
      (queryTrack ? apps.find((item) => applicationTrack(item) === queryTrack) : null) ??
      apps.find((item) => item.id === selectedAppId.value) ??
      apps[0] ??
      null;
    syncFromApp(preferredApp);

    if (availableAdditionalTracks.value.length) {
      additionalTrack.value =
        (queryTrack && availableAdditionalTracks.value.some((t) => t.value === queryTrack)
          ? queryTrack
          : availableAdditionalTracks.value[0].value);
    }
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

async function startApplication(trackToCreate: ServiceTrack = newTrack.value): Promise<void> {
  if (!latestAssessment.value?.id || creating.value) return;
  creating.value = true;
  error.value = '';
  try {
    const isSetup = trackToCreate === 'setup-ifund';
    const created = await createSetupApplication({
      assessmentId: latestAssessment.value.id,
      serviceTrack: trackToCreate,
      ...(isSetup
        ? {
            setupPhase: newPhase.value,
            refundMonths: newRefundMonths.value
          }
        : {})
    });
    applications.value = [created, ...applications.value.filter((x) => x.id !== created.id)];
    showNewTrackForm.value = false;
    syncFromApp(created);
  } catch (e) {
    error.value = asError(e);
  } finally {
    creating.value = false;
  }
}

async function loadAiProposalQuestions(): Promise<void> {
  if (!app.value || loadingQuestions.value) return;
  loadingQuestions.value = true;
  error.value = '';
  proposalMsg.value = '';
  try {
    const res = await fetchProposalQuestions(app.value.id);
    questionsMode.value = res.mode;
    const prevAnswers = new Map(proposalQuestions.value.map((q) => [q.id, q.answer]));
    proposalQuestions.value = res.questions.map((q) => ({ ...q, answer: prevAnswers.get(q.id) ?? q.answer ?? '' }));
  } catch (e) {
    error.value = asError(e);
  } finally {
    loadingQuestions.value = false;
  }
}

async function generateProposal(): Promise<void> {
  if (!app.value || draftingProposal.value) return;
  draftingProposal.value = true;
  error.value = '';
  proposalMsg.value = '';
  try {
    const { application, proposal } = await draftApplicationProposal(app.value.id, proposalQuestions.value);
    applications.value = [application, ...applications.value.filter((x) => x.id !== application.id)];
    syncFromApp(application);
    proposalMsg.value = `DOST SETUP Proposal drafted (${proposal.generatedMode === 'deepseek' ? 'DeepSeek AI' : 'DOST structured draft'}) and attached to your checklist.`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    draftingProposal.value = false;
  }
}

async function saveProposalEdits(): Promise<void> {
  if (!app.value || savingProposal.value) return;
  savingProposal.value = true;
  error.value = '';
  proposalMsg.value = '';
  try {
    const updated = await saveApplicationProposal(app.value.id, {
      ...proposalDraft,
      questions: proposalQuestions.value
    });
    applications.value = [updated, ...applications.value.filter((x) => x.id !== updated.id)];
    syncFromApp(updated);
    proposalMsg.value = 'Proposal edits saved to your DOST application.';
  } catch (e) {
    error.value = asError(e);
  } finally {
    savingProposal.value = false;
  }
}

async function downloadProposalPdf(): Promise<void> {
  if (!app.value || downloadingPdf.value) return;
  downloadingPdf.value = true;
  error.value = '';
  try {
    // Save latest on-screen edits first so the exported Form 001 PDF matches what the MSME sees
    if (proposalDraft.executiveSummary) {
      const updated = await saveApplicationProposal(app.value.id, {
        ...proposalDraft,
        questions: proposalQuestions.value
      });
      applications.value = [updated, ...applications.value.filter((x) => x.id !== updated.id)];
      syncFromApp(updated);
    }
    const token = getSessionToken();
    const res = await fetch(`/api/applications/${encodeURIComponent(app.value.id)}/proposal/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) throw new Error('Unable to generate the DOST Form 001 PDF right now.');
    const blob = await res.blob();
    const cd = res.headers.get('content-disposition') || '';
    const match = /filename="([^"]+)"/i.exec(cd);
    const fileName = match?.[1] || 'DOST-SETUP-Form-001.pdf';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    proposalMsg.value = `Downloaded ${fileName}.`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    downloadingPdf.value = false;
  }
}

async function attachProposalPdf(): Promise<void> {
  if (!app.value || attachingPdf.value) return;
  attachingPdf.value = true;
  error.value = '';
  proposalMsg.value = '';
  try {
    if (proposalDraft.executiveSummary) {
      await saveApplicationProposal(app.value.id, {
        ...proposalDraft,
        questions: proposalQuestions.value
      });
    }
    const { application, fileName } = await attachProposalPdfToChecklist(app.value.id);
    applications.value = [application, ...applications.value.filter((x) => x.id !== application.id)];
    syncFromApp(application);
    proposalMsg.value = `Generated and attached ${fileName} to your SETUP documentary checklist.`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    attachingPdf.value = false;
  }
}

async function setDocStatus(docKey: string, status: ChecklistDocStatus): Promise<void> {
  if (!app.value || busyDoc.value) return;
  busyDoc.value = docKey;
  error.value = '';
  try {
    const updated = await updateApplicationDocument(app.value.id, docKey, status, refs[docKey] ?? '');
    applications.value = [updated, ...applications.value.filter((x) => x.id !== updated.id)];
    syncFromApp(updated);
  } catch (e) {
    error.value = asError(e);
  } finally {
    busyDoc.value = '';
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

async function onFileSelect(docKey: string, event: Event): Promise<void> {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file || !app.value) return;
  if (file.size > 2_500_000) {
    error.value = 'Proof file must be under 2.5 MB.';
    input.value = '';
    return;
  }
  busyDoc.value = docKey;
  error.value = '';
  try {
    const dataBase64 = await readAsDataUrl(file);
    const updated = await uploadApplicationDocumentProof(app.value.id, docKey, {
      fileName: file.name,
      mimeType: file.type || 'application/pdf',
      dataBase64
    });
    applications.value = [updated, ...applications.value.filter((x) => x.id !== updated.id)];
    syncFromApp(updated);
  } catch (e) {
    error.value = asError(e);
  } finally {
    busyDoc.value = '';
    if (input) input.value = '';
  }
}

onIonViewWillEnter(load);
</script>

<style scoped>
.page { max-width: 980px; margin: auto; display: grid; gap: 22px; }
.start-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 12px; }
.stage-banner {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 18px;
  padding: clamp(18px, 3vw, 26px);
  background: var(--mp-night-canvas); border: 1px solid var(--mp-night-border);
  box-shadow: var(--mp-dark-glass-shadow); border-radius: var(--mp-radius-xl); color: var(--mp-night-text);
}
.eyebrow { margin: 0 0 4px; font-size: var(--mp-text-sm); font-weight: 600; color: var(--mp-accent-bright); }
.stage-banner h2 { margin: 0 0 6px; color: var(--mp-night-text); font-size: clamp(1.25rem, 3vw, 1.6rem); }
.banner-sub { margin: 0; color: var(--mp-night-muted); font-size: var(--mp-text-body); line-height: 1.5; max-width: 60ch; }
.banner-metrics { display: flex; flex-wrap: wrap; gap: 18px; }
.banner-metrics strong { display: block; font-size: 1.35rem; color: var(--mp-night-text); font-variant-numeric: tabular-nums; }
.banner-metrics span { font-size: var(--mp-text-sm); color: var(--mp-night-muted); }

.sec-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
.sec-head h2 { margin: 0; font-size: var(--mp-text-heading); }
.muted-sub { margin: 4px 0 0; color: var(--mp-muted); font-size: var(--mp-text-sm); }
.cta-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }

.next-action h2 { margin: 0 0 4px; }
.next-action p { margin: 0; color: var(--mp-muted); }
.pipeline-disclosure > summary { cursor: pointer; font-weight: 650; color: var(--mp-accent); }
.pipeline-disclosure[open] > summary { margin-bottom: 12px; }

.pipeline-steps {
  list-style: none; padding: 0; margin: 0;
  display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px;
}
.pipeline-steps li {
  padding: 12px; border-radius: var(--mp-radius-md); border: 1px solid var(--mp-border);
  background: var(--mp-surface-subtle); display: grid; gap: 6px; align-content: start;
}
.pipeline-steps li.done { border-color: var(--mp-ok-ink); background: var(--mp-ok-bg); }
.pipeline-steps li.current { border-color: var(--mp-accent); background: var(--mp-glass-tint); box-shadow: inset 0 3px 0 0 var(--mp-accent); }
.step-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.step-num {
  width: 24px; height: 24px; border-radius: var(--mp-radius-sm); display: grid; place-items: center;
  background: var(--mp-surface); font-size: var(--mp-text-sm); font-weight: 700;
}
.pipeline-steps li.current .step-num { background: var(--mp-accent); color: #ffffff; }
.pipeline-steps li.done .step-num { background: var(--mp-ok-ink); color: #ffffff; }
.step-top small { color: var(--mp-muted); font-size: var(--mp-text-sm); }
.pipeline-steps li strong { font-size: var(--mp-text-body); color: var(--mp-ink); }
.pipeline-steps li p { margin: 0; font-size: var(--mp-text-sm); color: var(--mp-muted); line-height: 1.45; }
.return-alert { margin: 12px 0 0; padding: 12px; border-radius: var(--mp-radius-md); background: var(--mp-danger-bg); color: var(--mp-danger-ink); }

.proposal-ok { margin: 10px 0 0; color: var(--mp-ok-ink); font-weight: 600; font-size: var(--mp-text-sm); }
.question-coach, .proposal-editor {
  margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--mp-border); display: grid; gap: 12px;
}
.coach-list, .proposal-fields { display: grid; gap: 12px; }
.pillar-tag {
  display: inline-block; padding: 2px 8px; margin-right: 6px; border-radius: var(--mp-radius-sm);
  background: var(--mp-accent-soft); color: var(--mp-accent); font-size: var(--mp-text-sm);
  font-weight: 700; text-transform: capitalize;
}
.form001-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-glass-tint);
  border: 1px solid var(--mp-glass-border);
}
.form001-meta > div { display: grid; gap: 3px; }
.form001-meta span { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--mp-muted); }
.form001-meta strong { font-size: var(--mp-text-sm); color: var(--mp-ink); }

.doc-list { display: grid; gap: 10px; }
.doc-row { padding: 14px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface-subtle); }
.doc-info { display: grid; gap: 10px; }
.doc-title-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.doc-stage-tag { font-size: var(--mp-text-sm); font-weight: 700; color: var(--mp-accent); background: var(--mp-accent-soft); padding: 2px 8px; border-radius: var(--mp-radius-sm); }
.uploaded-proof {
  display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
  padding: 8px 12px; border-radius: var(--mp-radius-sm); background: var(--mp-ok-bg); color: var(--mp-ok-ink); font-size: var(--mp-text-sm);
}
.uploaded-proof a { color: var(--mp-accent); font-weight: 700; }
.doc-controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.doc-input {
  flex: 1; min-width: min(100%, 200px); min-height: 44px; padding: 8px 12px;
  border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md);
  background: var(--mp-surface); color: var(--mp-ink); font: inherit;
}
.upload-btn {
  display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 14px;
  border: 1px solid var(--mp-accent); border-radius: var(--mp-radius-md);
  background: var(--mp-glass-strong); color: var(--mp-accent); font-size: var(--mp-text-sm); font-weight: 600; cursor: pointer;
}
.upload-btn input { display: none; }
.upload-btn.disabled { opacity: 0.5; pointer-events: none; }

.score-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 14px; }
.score-grid > div { padding: 12px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface-subtle); display: grid; gap: 4px; }
.score-grid strong { font-size: 1.35rem; color: var(--mp-ink); }
.score-grid span { font-size: var(--mp-text-sm); color: var(--mp-muted); font-weight: 600; }
.score-grid small { color: var(--mp-muted); font-size: var(--mp-text-sm); line-height: 1.45; }
.ai-note-box { padding: 14px; border-radius: var(--mp-radius-md); border: 1px solid var(--mp-glass-border); background: var(--mp-glass-tint); display: grid; gap: 8px; }
.ai-note-box p, .ai-note-box ul { margin: 0; }

.history-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
.history-list li { padding-top: 10px; border-top: 1px solid var(--mp-border); }
.history-list li:first-child { border-top: 0; padding-top: 0; }
.history-top { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.history-top small { color: var(--mp-muted); font-size: var(--mp-text-sm); }
.history-list p { margin: 4px 0 0; color: var(--mp-muted); font-size: var(--mp-text-body); }
.banner-class { margin: 8px 0 0; font-size: var(--mp-text-sm); color: #cfe6ff; }
.banner-class b { color: #ffffff; }
.canvass-list { display: grid; gap: 10px; }
.canvass-card { padding: 12px 14px; border-radius: var(--mp-radius-md); border: 1px solid var(--mp-border); background: var(--mp-surface-subtle); display: grid; gap: 4px; }
.canvass-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }
.canvass-warn { margin: 2px 0 0; font-size: var(--mp-text-sm); color: var(--mp-warn-ink); font-weight: 600; }

.track-bar { display: grid; gap: 12px; }
.track-bar-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
.track-pills { display: flex; flex-wrap: wrap; gap: 8px; }
.track-pill {
  display: inline-flex; align-items: center; gap: 8px; min-height: 38px; padding: 6px 14px;
  border-radius: 999px; border: 1px solid var(--mp-border); background: var(--mp-surface);
  color: var(--mp-ink); font: inherit; font-size: var(--mp-text-sm); cursor: pointer;
  transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}
.track-pill span { color: var(--mp-muted); font-size: 0.78rem; }
.track-pill.active { border-color: var(--mp-accent); background: var(--mp-accent-soft); color: var(--mp-accent); }
.track-pill.active span { color: var(--mp-accent); font-weight: 600; }
.add-track-toggle {
  min-height: 36px; padding: 0 14px; border-radius: 999px; border: 1px dashed var(--mp-accent);
  background: transparent; color: var(--mp-accent); font: inherit; font-size: var(--mp-text-sm); font-weight: 600; cursor: pointer;
}
.new-track-drawer { padding-top: 12px; border-top: 1px solid var(--mp-border); display: grid; gap: 10px; }

.service-confirm-note {
  margin: 0 0 14px; padding: 12px 14px; border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border); background: var(--mp-glass-tint);
  color: var(--mp-ink); font-size: var(--mp-text-sm); line-height: 1.5;
}
.advisory-file-tag {
  font-size: 0.76rem; font-weight: 600; padding: 2px 8px; border-radius: 999px;
  border: 1px dashed var(--mp-border); color: var(--mp-muted); background: var(--mp-surface);
}
.advisory-file-tag.ok { border-color: var(--mp-ok-ink); color: var(--mp-ok-ink); }
.advisory-file-tag.warn { border-color: var(--mp-warn-ink); color: var(--mp-warn-ink); }

@media (prefers-reduced-motion: reduce) {
  .track-pill { transition: none; }
}

@media print {
  .workspace-header, .cta-row, .doc-controls, .question-coach, .track-bar { display: none !important; }
}
</style>
