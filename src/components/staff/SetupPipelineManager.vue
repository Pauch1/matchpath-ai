<template>
  <div class="panel queue-shell">
    <!-- Queue Filter & Search Toolbar (Desktop bar + single compact Mobile Filter Drawer) -->
    <div class="queue-toolbar">
      <input
        v-model.trim="searchQuery"
        type="search"
        class="search"
        aria-label="Search SETUP applications"
        placeholder="Search business, province, stage, or blocker…"
      />

      <div class="desktop-filters" aria-label="Queue filters">
        <div class="bucket-pills" role="group" aria-label="Action queue filter">
          <button
            v-for="b in bucketFilters"
            :key="b.value"
            type="button"
            class="pill-btn"
            :class="{ active: bucketFilter === b.value }"
            :aria-pressed="bucketFilter === b.value"
            @click="bucketFilter = b.value"
          >
            <span>{{ b.label }}</span>
            <span class="pill-count">{{ bucketCount(b.value) }}</span>
          </button>
        </div>

        <select v-model="trackFilter" class="stage-select" aria-label="Filter by track">
          <option value="all">All tracks</option>
          <option v-for="(track, id) in SERVICE_TRACKS" :key="id" :value="id">{{ track.label }}</option>
        </select>
        <label class="stage-select-wrap">
          <span class="sr-only">Filter by stage</span>
          <select v-model="stageFilter" class="stage-select" aria-label="Filter by stage">
            <option value="all">All stages ({{ apps.length }})</option>
            <option v-for="f in visibleStageFilters" :key="f.value" :value="f.value">
              {{ f.label }} ({{ stageCount(f.value) }})
            </option>
          </select>
        </label>
      </div>

      <!-- Single compact Filter Drawer on mobile widths -->
      <details class="mobile-filter-drawer">
        <summary>
          <span>Filters</span>
          <span v-if="activeFilterSummary" class="chip">{{ activeFilterSummary }}</span>
        </summary>
        <div class="mobile-filter-body">
          <label>Track
            <select v-model="trackFilter">
              <option value="all">All tracks</option>
              <option v-for="(track, id) in SERVICE_TRACKS" :key="id" :value="id">{{ track.label }}</option>
            </select>
          </label>
          <label>
            Action queue
            <select v-model="bucketFilter">
              <option v-for="b in bucketFilters" :key="b.value" :value="b.value">
                {{ b.label }} ({{ bucketCount(b.value) }})
              </option>
            </select>
          </label>
          <label>
            Workflow stage
            <select v-model="stageFilter">
              <option value="all">All stages ({{ apps.length }})</option>
              <option v-for="f in visibleStageFilters" :key="f.value" :value="f.value">
                {{ f.label }} ({{ stageCount(f.value) }})
              </option>
            </select>
          </label>
        </div>
      </details>
    </div>

    <p v-if="error" role="alert" class="err">{{ error }}</p>
    <p v-if="msg" role="status" class="okmsg">{{ msg }}</p>

    <workspace-skeleton v-if="loading" label="Loading SETUP work queue" :cards="2" />
    <div v-else-if="!sortedApps.length" class="empty card">
      No SETUP applications match the active queue filters.
    </div>

    <!-- Searchable, Sortable Work Queue Table (Desktop) & Compact Cards (Mobile) -->
    <div v-else class="card scroll queue-card">
      <table class="record-table queue-table" role="table" aria-label="SETUP applications work queue">
        <thead role="rowgroup">
          <tr role="row">
            <sort-header label="Business" :direction="direction('business')" @sort="selectSort('business')" />
            <sort-header label="Province" :direction="direction('province')" @sort="selectSort('province')" />
            <th scope="col" role="columnheader">Stage</th>
            <th scope="col" role="columnheader">Submitted</th>
            <th scope="col" role="columnheader">Next action</th>
            <sort-header label="Requested" :direction="direction('amount')" @sort="selectSort('amount', 'descending')" numeric />
            <sort-header label="Last update" :direction="direction('updated')" @sort="selectSort('updated', 'descending')" />
            <th scope="col" role="columnheader">Review</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr
            v-for="row in sortedApps"
            :key="row.app.id"
            role="row"
            class="queue-row"
            :class="{ selected: selectedAppId === row.app.id }"
          >
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Business</span>
              <span class="cell-text" :title="row.app.businessName">
                <b>{{ row.app.businessName }}</b>
                <span v-if="selectedAppId === row.app.id" class="chip queue-selected-label">Selected</span>
                <small class="row-sub"><span class="chip">{{ SERVICE_TRACKS[applicationTrack(row.app)].label }}</span> · {{ row.app.industry }}</small>
              </span>
            </td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Province</span>
              <span class="cell-text">{{ row.province }}</span>
            </td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Stage</span>
              <div>
                <span class="chip" :class="stageTone(row.app.stage)">{{ applicationTrack(row.app) === 'setup-ifund' ? shortStageLabel(row.app.stage) : applicationStageLabel(row.app) }}</span>
              </div>
            </td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Requirements submitted</span>
              <div v-if="row.checklist.totalRequired" class="queue-completion">
                <strong>{{ row.checklist.percentReady }}%</strong>
                <small>{{ row.checklist.submitted }} of {{ row.checklist.totalRequired }}</small>
              </div>
              <span v-else class="muted">No required items</span>
            </td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Blocker</span>
              <span class="blocker-text" :class="'bucket-' + row.action.bucket">
                {{ row.action.blocker }}
              </span>
            </td>
            <td role="cell" class="numeric">
              <span class="cell-label" aria-hidden="true">Requested</span>
              <span class="cell-text amount-cell">{{ applicationTrack(row.app) === 'setup-ifund' ? '₱' + row.app.requestedAmount.toLocaleString('en-PH') : '—' }}</span>
            </td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Last update</span>
              <span class="cell-text">{{ formatDate(row.app.updatedAt) }}</span>
            </td>
            <td role="cell">
              <span class="cell-label" aria-hidden="true">Review</span>
              <div>
                <button
                  type="button"
                  class="btn queue-open-btn"
                  :class="{ ghost: selectedAppId !== row.app.id }"
                  :aria-expanded="selectedAppId === row.app.id"
                  @click="toggleCase(row.app.id, row.action.targetTab)"
                >
                  {{ selectedAppId === row.app.id ? 'Close case' : 'Open case' }}
                </button>
                <a v-if="row.proposalPdf" class="queue-proposal-link" :href="proofHref(row.proposalPdf)" target="_blank" rel="noopener noreferrer">
                  Proposal PDF
                </a>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Active Case Detail Workspace (Overview | Evidence | RTEC Review | History) -->
    <section
      v-if="selectedApp && selectedAction && drafts[selectedApp.id]"
      ref="detailSectionEl"
      class="card case-workspace"
      aria-labelledby="active-case-heading"
    >
      <!-- Case Header with Ask About This Case + Unsaved Draft Badge -->
      <header class="case-head">
        <div class="case-identity">
          <div class="case-title-row">
            <h3 id="active-case-heading">{{ selectedApp.businessName }} · {{ SERVICE_TRACKS[applicationTrack(selectedApp)].label }}</h3>
            <span class="chip" :class="stageTone(selectedApp.stage)">{{ applicationStageLabel(selectedApp) }}</span>
            <span v-if="isDraftDirty(selectedApp)" class="chip amber" role="status">{{ selectedFunding ? 'Unsaved RTEC draft' : 'Unsaved service decision' }}</span>
          </div>
          <p class="muted">
            {{ selectedProvince }} · {{ selectedApp.industry }} · {{ selectedApp.programTrack }} ·
            Office: <b>{{ selectedApp.officeLevel ?? 'PSTO' }}</b> ·
            <template v-if="selectedFunding">
              Requested: <b>₱{{ selectedApp.requestedAmount.toLocaleString('en-PH') }}</b>
              <template v-if="selectedApp.approvedAmount">
                · Approved: <b>₱{{ selectedApp.approvedAmount.toLocaleString('en-PH') }}</b>
              </template>
              ({{ selectedApp.approvalTier }} tier)
            </template>
          </p>
          <p v-if="selectedApp.classification" class="muted">
            Classification: <b>{{ selectedApp.classification.businessSector }}</b> ·
            {{ selectedApp.classification.primaryDomain }} ·
            Referral: <b>{{ selectedApp.classification.referralTier }}</b>
          </p>
        </div>

        <div class="case-header-actions">
          <button
            type="button"
            class="btn ghost"
            @click="emit('open-chat', selectedApp.id)"
          >
            Ask about this case
          </button>
        </div>
      </header>

      <setup-case-intake :key="selectedApp.id" :application="selectedApp" />

      <!-- Current Blocker beside Primary Action -->
      <div class="blocker-banner" :class="'banner-' + selectedAction.bucket">
        <div class="blocker-info">
          <span class="micro-label">Current blocker &amp; next step</span>
          <strong>{{ selectedAction.blocker }}</strong>
          <small v-if="selectedApp.returnDetails">
            Returned {{ formatDateTime(selectedApp.returnDetails.returnedAt) }} by {{ selectedApp.returnDetails.returnedBy }}
            · Next actor: <b>{{ selectedApp.returnDetails.nextActor }}</b>
          </small>
        </div>
        <button
          type="button"
          class="btn"
          :class="selectedAction.readyForEndorsement ? 'ok' : ''"
          @click="triggerPrimaryAction(selectedApp, selectedAction)"
        >
          {{ selectedAction.primaryActionLabel }}
        </button>
      </div>

      <!-- 4 Structured Case Tabs -->
      <div class="case-tabs" role="tablist" aria-label="Case detail sections">
        <button
          v-for="t in detailTabs"
          :key="t.id"
          type="button"
          role="tab"
          class="tab-btn"
          :class="{ active: activeTab === t.id }"
          :aria-selected="activeTab === t.id"
          @click="activeTab = t.id"
        >
          <span>{{ t.label }}</span>
          <span v-if="t.badge" class="tab-badge">{{ t.badge }}</span>
        </button>
      </div>

      <!-- TAB 1: OVERVIEW (Form 001 Proposal + Supplier Canvassing Side-by-Side) -->
      <div v-if="activeTab === 'overview'" role="tabpanel" class="tab-panel">
        <!-- Supplier Canvassing Review: Catalog Leads vs. Formal Uploaded Quotes -->
        <p v-if="!selectedFunding">Receiving pathway · <strong>{{ selectedApp.programTrack }}</strong></p>
        <section v-if="selectedFunding" class="sub-card" aria-labelledby="canvassing-review-heading">
          <div class="sub-head">
            <div>
              <h4 id="canvassing-review-heading">Supplier canvassing &amp; quotation review</h4>
              <p class="muted">
                Compare market-scoping catalog leads side-by-side with formal uploaded supplier quotations before RTEC endorsement.
              </p>
            </div>
            <span class="chip">
              {{ selectedApp.canvassingShortlist?.length ?? 0 }}/3 catalog leads pinned
            </span>
          </div>

          <div class="canvass-compare-grid">
            <!-- Left: Catalog / Market-Scoping Leads -->
            <div class="canvass-col">
              <div class="col-title">
                <strong>Pinned market-scoping leads</strong>
                <span class="chip">Catalog lead</span>
              </div>
              <div v-if="selectedApp.canvassingShortlist?.length" class="lead-compare-list">
                <article v-for="lead in selectedApp.canvassingShortlist" :key="lead.id" class="lead-compare-card">
                  <div class="lead-compare-top">
                    <div>
                      <strong>{{ lead.supplier }}</strong>
                      <small class="muted">{{ lead.model }} · {{ lead.base }}</small>
                    </div>
                    <span class="chip">Catalog lead</span>
                  </div>
                  <dl class="mini-facts">
                    <div><dt>Price</dt><dd>{{ formatLeadPrice(lead.pricePhp) }}</dd></div>
                    <div><dt>Delivery</dt><dd>{{ lead.delivery }}</dd></div>
                    <div><dt>Warranty &amp; support</dt><dd>{{ lead.warrantyAndSupport }}</dd></div>
                  </dl>
                  <p v-if="lead.unknowns?.length" class="unverified-flag">
                    <b>Unverified:</b> {{ lead.unknowns.join(' ') }}
                  </p>
                </article>
              </div>
              <p v-else class="muted">
                No catalog leads pinned by the MSME yet.
              </p>
            </div>

            <!-- Right: Formal Uploaded Quotations (Checklist #10) -->
            <div class="canvass-col">
              <div class="col-title">
                <strong>Formal supplier quotations (3 bids)</strong>
                <span class="chip green">Uploaded quotation</span>
              </div>
              <div v-if="quotesDoc" class="quote-evidence-card">
                <div class="lead-compare-top">
                  <strong>{{ quotesDoc.label }}</strong>
                  <span class="chip" :class="quotesDoc.status === 'verified' ? 'green' : quotesDoc.status === 'submitted' ? 'amber' : 'red'">
                    {{ quotesDoc.status }}
                  </span>
                </div>
                <dl class="mini-facts">
                  <div>
                    <dt>Uploaded proof</dt>
                    <dd>
                      <template v-if="quotesDoc.fileUrl">
                        {{ quotesDoc.fileName || 'Attached quotation file' }}
                        <span v-if="quotesDoc.uploadedAt" class="muted"> · {{ formatDateTime(quotesDoc.uploadedAt) }}</span>
                      </template>
                      <template v-else>No digital quotation PDF/image uploaded yet.</template>
                    </dd>
                  </div>
                  <div>
                    <dt>Physical PSTO receipt</dt>
                    <dd>
                      {{ quotesDoc.hardCopyReceived ? 'Received at PSTO' : 'Not yet recorded at PSTO' }}
                      <span v-if="quotesDoc.hardCopyReceivedAt" class="muted"> · {{ formatDateTime(quotesDoc.hardCopyReceivedAt) }}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Staff verification</dt>
                    <dd>
                      <template v-if="quotesDoc.status === 'verified'">
                        Verified{{ quotesDoc.verifiedBy ? ` by ${quotesDoc.verifiedBy}` : '' }}
                        <span v-if="quotesDoc.verifiedAt" class="muted"> · {{ formatDateTime(quotesDoc.verifiedAt) }}</span>
                      </template>
                      <template v-else>Pending DOST officer verification</template>
                    </dd>
                  </div>
                </dl>
                <div class="row" style="margin-top: 8px">
                  <button
                    v-if="quotesDoc.fileUrl"
                    type="button"
                    class="btn ghost"
                    @click="openEvidencePreview(quotesDoc)"
                  >
                    Preview quotation in Evidence
                  </button>
                  <button
                    type="button"
                    class="btn ghost"
                    @click="activeTab = 'evidence'"
                  >
                    Manage in Evidence tab
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Official Form 001 Proposal Inspection -->
        <section v-if="selectedFunding" class="sub-card" aria-labelledby="proposal-overview-heading">
          <div class="sub-head">
            <h4 id="proposal-overview-heading">DOST SETUP Project Proposal (Official Form 001)</h4>
            <div class="row">
              <a
                v-if="selectedRow?.proposalPdf"
                class="btn ghost"
                :href="proofHref(selectedRow.proposalPdf)"
                target="_blank"
                rel="noopener"
              >
                Open proposal PDF
              </a>
              <span class="chip" :class="selectedRow?.proposalPdf ? 'green' : 'amber'">
                {{ selectedRow?.proposalPdf ? 'PDF available' : 'No proposal PDF yet' }}
              </span>
            </div>
          </div>

          <div v-if="selectedApp.proposal?.executiveSummary" class="proposal-review-grid">
            <div v-if="selectedApp.proposal.projectTitle"><b>I. Project Title:</b> {{ selectedApp.proposal.projectTitle }}</div>
            <div><b>IV-A. Executive Summary:</b> {{ selectedApp.proposal.executiveSummary }}</div>
            <div v-if="selectedApp.proposal.objectives"><b>IV-B. Objectives:</b> {{ selectedApp.proposal.objectives }}</div>
            <div><b>V-A. Technical Aspect &amp; Equipment:</b> {{ selectedApp.proposal.technicalAspect }}</div>
            <div v-if="selectedApp.proposal.scheduleOfActivities"><b>V-B. Schedule of Activities:</b> {{ selectedApp.proposal.scheduleOfActivities }}</div>
            <div><b>VI. Marketing Aspect:</b> {{ selectedApp.proposal.marketingAspect }}</div>
            <div><b>VII. Management Aspect:</b> {{ selectedApp.proposal.managementAspect }}</div>
            <div><b>VIII-A. Financial &amp; Profit Impact:</b> {{ selectedApp.proposal.financialImpact }}</div>
            <div v-if="selectedApp.proposal.lineItemBudget"><b>VIII-B. Line-Item Budget (LIB):</b> {{ selectedApp.proposal.lineItemBudget }}</div>
            <div v-if="selectedApp.proposal.proponentCounterpart"><b>VIII-C. Proponent Counterpart:</b> {{ selectedApp.proposal.proponentCounterpart }}</div>
            <div v-if="selectedApp.proposal.repaymentScheme"><b>VIII-D. 0% Refund Scheme:</b> {{ selectedApp.proposal.repaymentScheme }}</div>
            <div><b>IX-A. Employment Impact:</b> {{ selectedApp.proposal.employmentImpact }}</div>
            <div><b>IX-B. Community Impact:</b> {{ selectedApp.proposal.communityImpact }}</div>
            <div><b>X. Waste Management Plan:</b> {{ selectedApp.proposal.wasteDisposalPlan }}</div>
          </div>
          <p v-else class="muted">
            The MSME has not drafted their Form 001 proposal yet.
          </p>
        </section>
      </div>

      <!-- TAB 2: EVIDENCE (Distinct Upload / Hard Copy / Verification States + Side Proof Preview + AI Gaps) -->
      <div v-else-if="activeTab === 'evidence'" role="tabpanel" class="tab-panel">
        <div class="evidence-split">
          <!-- Left: Documentary Checklist with Distinct States & Timestamps -->
          <div class="evidence-list-col">
            <div class="sub-head">
              <div>
                <h4>Documentary checklist</h4>
                <p class="muted">
                  {{ checklistCounts(selectedApp).verified }}/{{ checklistCounts(selectedApp).totalRequired }} verified ·
                  {{ checklistCounts(selectedApp).submitted }} submitted · {{ selectedFunding ? 'Uploaded proof, PSTO hard copy, and verification are tracked separately.' : 'Attachments and officer verification are tracked separately.' }}
                </p>
              </div>
            </div>

            <div class="doc-verify-list">
              <div
                v-for="doc in selectedApp.documents"
                :key="doc.key"
                class="doc-verify-row"
                :class="{ previewing: previewDocKey === doc.key }"
              >
                <div class="doc-main">
                  <div class="doc-head-line">
                    <span class="chip">{{ doc.stage }}</span>
                    <strong>{{ doc.label }}</strong>
                    <span class="chip" :class="doc.status === 'verified' ? 'green' : doc.status === 'submitted' ? 'amber' : ''">
                      {{ doc.status }}
                    </span>
                  </div>

                  <!-- 3 Distinct States with Timestamps -->
                  <div class="state-strip">
                    <span class="state-item" :class="doc.fileUrl ? 'state-ok' : 'state-muted'">
                      <b>Upload:</b>
                      <template v-if="doc.fileUrl">
                        {{ doc.fileName || 'proof' }}
                        <small v-if="doc.uploadedAt || doc.updatedAt">({{ formatDateTime(doc.uploadedAt || doc.updatedAt!) }})</small>
                      </template>
                      <template v-else>{{ doc.reference || 'None uploaded' }}</template>
                    </span>

                    <span class="state-item" :class="doc.hardCopyReceived ? 'state-ok' : 'state-muted'">
                      <b>PSTO receipt:</b>
                      {{ doc.hardCopyReceived ? 'Received' : 'Pending' }}
                      <small v-if="doc.hardCopyReceivedAt">({{ formatDateTime(doc.hardCopyReceivedAt) }})</small>
                    </span>

                    <span class="state-item" :class="doc.status === 'verified' ? 'state-ok' : 'state-muted'">
                      <b>Verification:</b>
                      <template v-if="doc.status === 'verified'">
                        Verified{{ doc.verifiedBy ? ` by ${doc.verifiedBy}` : '' }}
                        <small v-if="doc.verifiedAt || doc.updatedAt">({{ formatDateTime(doc.verifiedAt || doc.updatedAt!) }})</small>
                      </template>
                      <template v-else>Unverified</template>
                    </span>
                  </div>
                </div>

                <div class="doc-actions">
                  <button
                    v-if="doc.fileUrl"
                    type="button"
                    class="btn ghost"
                    @click="togglePreview(doc.key)"
                  >
                    {{ previewDocKey === doc.key ? 'Hide preview' : 'Preview' }}
                  </button>
                  <a
                    v-if="doc.fileUrl"
                    :href="proofHref(doc.fileUrl)"
                    target="_blank"
                    rel="noopener"
                    class="proof-link"
                  >
                    Open file ↗
                  </a>
                  <label v-if="selectedFunding && doc.status !== 'not-applicable'" class="hardcopy-doc-check">
                    <input
                      type="checkbox"
                      :checked="Boolean(doc.hardCopyReceived)"
                      :disabled="mutationPending"
                      @change="setHardCopy(selectedApp, doc, $event)"
                    />
                    <span>Hard copy received</span>
                  </label>
                  <button
                    v-if="doc.status !== 'verified' && doc.status !== 'not-applicable'"
                    type="button"
                    class="btn ok"
                    :disabled="mutationPending || (doc.status === 'missing' && !doc.hardCopyReceived)"
                    @click="verifyDoc(selectedApp, doc.key, 'verified')"
                  >
                    Verify
                  </button>
                  <button
                    v-if="doc.status !== 'missing'"
                    type="button"
                    class="btn ghost"
                    :disabled="mutationPending"
                    @click="verifyDoc(selectedApp, doc.key, 'missing')"
                  >
                    Mark missing
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Proof Preview + AI Evidence Flags (Advisory) -->
          <aside class="evidence-side-col" aria-label="Proof preview and AI evidence checks">
            <!-- Inline Proof Preview Panel -->
            <div class="sub-card preview-card">
              <div class="sub-head">
                <h4>Proof preview</h4>
                <a
                  v-if="previewDoc?.fileUrl"
                  :href="proofHref(previewDoc.fileUrl)"
                  target="_blank"
                  rel="noopener"
                  class="proof-link"
                >
                  Open in new tab ↗
                </a>
              </div>
              <template v-if="previewDoc?.fileUrl">
                <p class="muted">{{ previewDoc.label }} · <b>{{ previewDoc.fileName }}</b></p>
                <img
                  v-if="isImageProof(previewDoc)"
                  :src="proofHref(previewDoc.fileUrl)"
                  :alt="previewDoc.fileName || previewDoc.label"
                  class="proof-img"
                />
                <iframe
                  v-else
                  :src="proofHref(previewDoc.fileUrl)"
                  :title="previewDoc.fileName || previewDoc.label"
                  class="proof-frame"
                />
              </template>
              <p v-else class="muted">
                Select <b>Preview</b> on any uploaded checklist item to inspect the PDF or image right beside the verification controls.
              </p>
            </div>

            <!-- AI Advisory Context Beside Evidence -->
            <div class="sub-card ai-advisory-card">
              <div class="sub-head">
                <div>
                  <h4>AI evidence check</h4>
                  <span class="chip amber">AI advice · Officer verifies</span>
                </div>
                <button v-if="selectedApp.screening?.status === 'failed'" type="button" class="btn ghost"
                  :disabled="mutationPending" @click="runScreening(selectedApp)">Retry screening</button>
              </div>
              <template v-if="selectedApp.aiScreening">
                <p class="muted">{{ selectedApp.aiScreening.summary }}</p>
                <div v-if="selectedApp.aiScreening.missingRequirements.length" class="ai-lists">
                  <b>Flagged missing ({{ selectedApp.aiScreening.missingRequirements.length }}):</b>
                  <ul>
                    <li v-for="m in selectedApp.aiScreening.missingRequirements" :key="m">{{ m }}</li>
                  </ul>
                </div>
                <div v-if="selectedApp.aiScreening.riskFlags.length" class="ai-lists">
                  <b>Unverified risks:</b>
                  <ul>
                    <li v-for="rf in selectedApp.aiScreening.riskFlags" :key="rf">{{ rf }}</li>
                  </ul>
                </div>
              </template>
              <p v-else class="muted">
                Screening runs automatically when an application or updated evidence is received.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <!-- TAB 3: RTEC REVIEW (Separated AI Advice vs. Officer Decision + Requested/Approved Amounts + Return Form) -->
      <div v-else-if="activeTab === 'rtec' && !selectedFunding" role="tabpanel" class="tab-panel">
        <section v-if="drafts[selectedApp.id]" class="sub-card" aria-label="Service fulfillment decision">
          <h4>Referral / Service Fulfillment</h4>
          <p>Receiving pathway · <strong>{{ selectedApp.programTrack }}</strong></p>
          <p v-if="selectedApp.aiScreening">{{ selectedApp.aiScreening.summary }}</p>
          <button v-if="selectedApp.screening?.status === 'failed'" type="button" class="btn ghost"
            :disabled="mutationPending" @click="runScreening(selectedApp)">Retry screening</button>
          <label>Service status
            <select v-model="drafts[selectedApp.id].stage">
              <option v-for="(label, stage) in SERVICE_STAGE_LABELS" :key="stage" :value="stage">{{ label }}</option>
            </select>
          </label>
          <template v-if="drafts[selectedApp.id].stage === 'returned'">
            <label>Who acts next
              <select v-model="drafts[selectedApp.id].returnNextActor">
                <option>MSME</option><option>DOST PSTO</option><option>Technical Expert</option>
              </select>
            </label>
            <label>What needs to be corrected
              <textarea v-model.trim="drafts[selectedApp.id].returnCorrection" rows="2" />
            </label>
          </template>
          <label>Service note
            <textarea v-model="drafts[selectedApp.id].note" rows="2" placeholder="Record the decision, receiving office, or confirmed service outcome" />
          </label>
          <button type="button" class="btn ok" :disabled="mutationPending" @click="saveStage(selectedApp)">
            {{ busyStage === selectedApp.id ? 'Saving…' : 'Save service decision' }}
          </button>
        </section>
      </div>
      <div v-else-if="activeTab === 'rtec'" role="tabpanel" class="tab-panel">
        <!-- Section A: AI Pre-Screening Advice (Strictly Advisory) -->
        <section class="copilot-box" aria-label="AI pre-screening advice">
          <div class="row" style="justify-content: space-between">
            <div>
              <div class="row">
                <strong>AI Pre-Screening Advice</strong>
                <span class="chip amber">Advisory only</span>
              </div>
              <p class="muted">
                Screens eligibility, TNA utility/supply/waste risks, iFund repayment, and documentary readiness. Officer approval remains final.
              </p>
            </div>
            <div class="row">
              <button v-if="selectedApp.screening?.status === 'failed'" type="button" class="btn"
                :disabled="mutationPending" @click="runScreening(selectedApp)">Retry screening</button>
              <button
                v-if="selectedApp.aiScreening && selectedApp.screening?.status !== 'queued'"
                type="button"
                class="btn ghost"
                @click="applyAiToForm(selectedApp)"
              >
                Copy AI scores to RTEC form
              </button>
            </div>
          </div>

          <div v-if="selectedApp.aiScreening" class="ai-result">
            <div class="chips">
              <span class="chip" :class="selectedApp.aiScreening.mode === 'deepseek' ? 'green' : 'amber'">
                {{ selectedApp.aiScreening.mode === 'deepseek' ? 'DeepSeek AI' : 'Rules Fallback' }}
              </span>
              <span class="chip">Overall {{ selectedApp.aiScreening.overallScore }}/100</span>
              <span class="chip">
                Tech {{ selectedApp.aiScreening.technicalScore }} · Fin {{ selectedApp.aiScreening.financialScore }} · Market {{ selectedApp.aiScreening.marketScore }}
              </span>
              <span class="chip" :class="selectedApp.aiScreening.suggestedAction === 'endorse' ? 'green' : 'amber'">
                AI suggested: {{ selectedApp.aiScreening.suggestedAction }}
              </span>
            </div>
            <p>{{ selectedApp.aiScreening.summary }}</p>
            <div v-if="unverifiedChecklistItems(selectedApp).length" class="unverified-flag">
              <b>Still unverified by officer ({{ unverifiedChecklistItems(selectedApp).length }}):</b>
              {{ unverifiedChecklistItems(selectedApp).slice(0, 4).map((d) => d.label).join('; ') }}
              <template v-if="unverifiedChecklistItems(selectedApp).length > 4">…</template>
            </div>
          </div>
        </section>

        <!-- Section B: Officer RTEC Scorecard & Official Decision -->
        <section class="sub-card" aria-label="Officer RTEC decision">
          <div class="sub-head">
            <div>
              <h4>Officer RTEC 3-Pillar Scorecard &amp; Official Decision</h4>
              <p class="muted">
                Recorded under your DOST account. Switching tabs or verifying proofs preserves unsaved edits here.
              </p>
            </div>
            <span v-if="isDraftDirty(selectedApp)" class="chip amber">Unsaved changes</span>
          </div>

          <div class="rtec-grid">
            <label>
              Technical score (0–100)
              <input v-model.number="drafts[selectedApp.id].technicalScore" type="number" min="0" max="100" class="f" />
              <textarea v-model="drafts[selectedApp.id].technicalNotes" rows="2" placeholder="Power, layout, quotes, waste notes" />
            </label>
            <label>
              Financial score (0–100)
              <input v-model.number="drafts[selectedApp.id].financialScore" type="number" min="0" max="100" class="f" />
              <textarea v-model="drafts[selectedApp.id].financialNotes" rows="2" placeholder="3-yr FS, 5-yr projections, counterpart" />
            </label>
            <label>
              Market score (0–100)
              <input v-model.number="drafts[selectedApp.id].marketScore" type="number" min="0" max="100" class="f" />
              <textarea v-model="drafts[selectedApp.id].marketNotes" rows="2" placeholder="Demand, raw materials, packaging/FDA" />
            </label>
          </div>

          <!-- Separate Requested Amount (MSME) vs. Approved Amount (Officer) -->
          <div class="grid2" style="margin-top: 12px">
            <label>
              MSME Requested iFund (₱)
              <input
                :value="selectedApp.requestedAmount"
                type="number"
                class="f readonly-input"
                readonly
                aria-readonly="true"
              />
            </label>
            <label>
              Officer Approved / Recommended iFund (₱)
              <input
                v-model.number="drafts[selectedApp.id].approvedAmount"
                type="number"
                min="5000"
                max="5000000"
                step="1000"
                class="f"
              />
            </label>
            <label>
              RTEC Recommendation
              <select v-model="drafts[selectedApp.id].recommendation">
                <option value="pending">Pending deliberation</option>
                <option value="endorse">Endorse for approval</option>
                <option value="revise">Return for revision</option>
                <option value="disapprove">Disapprove / Route elsewhere</option>
              </select>
            </label>
            <label>
              Workflow stage
              <select v-model="drafts[selectedApp.id].stage">
                <option v-for="s in stageOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
              </select>
            </label>
            <label>
              Refund term &amp; Phase
              <div class="row">
                <select v-model.number="drafts[selectedApp.id].refundMonths" style="flex: 1">
                  <option :value="36">3 Years (36 PDCs)</option>
                  <option :value="60">5 Years (60 PDCs)</option>
                </select>
                <select v-model.number="drafts[selectedApp.id].setupPhase" style="flex: 1">
                  <option :value="1">Phase 1</option>
                  <option :value="2">Phase 2</option>
                  <option :value="3">Phase 3+</option>
                </select>
              </div>
            </label>
            <label v-if="drafts[selectedApp.id].stage === 'moa-pdc' || drafts[selectedApp.id].stage === 'monitoring'">
              MOA Reference Number
              <input v-model="drafts[selectedApp.id].moaNumber" class="f" placeholder="e.g. MOA-R4B-2026-014" />
            </label>
            <label v-if="drafts[selectedApp.id].stage === 'moa-pdc' || drafts[selectedApp.id].stage === 'monitoring'">
              Post-Dated Checks (PDCs lodged)
              <input v-model.number="drafts[selectedApp.id].pdcCount" type="number" min="0" max="60" class="f" />
            </label>
          </div>

          <label class="hardcopy-check">
            <input v-model="drafts[selectedApp.id].hardCopySubmitted" type="checkbox" />
            <span>
              Physical hard-copy dossier received at PSTO (required by server before advancing to Approval / MOA / Monitoring)
              <small v-if="selectedApp.hardCopySubmittedAt" class="muted">
                · Recorded {{ formatDateTime(selectedApp.hardCopySubmittedAt) }}
              </small>
            </span>
          </label>

          <!-- Structured Return Capture -->
          <div v-if="drafts[selectedApp.id].stage === 'returned'" class="return-capture-box">
            <strong>Return for revision details (required)</strong>
            <div class="grid2">
              <label>
                Who acts next
                <select v-model="drafts[selectedApp.id].returnNextActor">
                  <option value="MSME">MSME Proponent</option>
                  <option value="DOST PSTO">DOST PSTO Officer</option>
                  <option value="Technical Expert">Technical Expert / Lab</option>
                </select>
              </label>
              <label>
                What needs to be corrected
                <textarea
                  v-model.trim="drafts[selectedApp.id].returnCorrection"
                  rows="2"
                  placeholder="Specify exact missing quotes, permit updates, or technical revisions required"
                />
              </label>
            </div>
          </div>

          <p v-if="escalationWarning(drafts[selectedApp.id])" class="escalation-warn" role="status">
            {{ escalationWarning(drafts[selectedApp.id]) }}
          </p>

          <label style="margin-top: 10px">
            Stage / Review note (logged in audit history &amp; visible to MSME)
            <textarea
              v-model="drafts[selectedApp.id].note"
              rows="2"
              placeholder="Summary of site validation, RTEC decision, or next required action"
            />
          </label>

          <div class="row" style="margin-top: 12px">
            <button
              type="button"
              class="btn ok"
              :disabled="mutationPending"
              @click="saveStage(selectedApp)"
            >
              {{ busyStage === selectedApp.id ? 'Saving…' : 'Save RTEC & Update Stage' }}
            </button>
            <button
              v-if="isDraftDirty(selectedApp)"
              type="button"
              class="btn ghost"
              :disabled="mutationPending"
              @click="syncDraft(selectedApp)"
            >
              Discard unsaved changes
            </button>
          </div>
        </section>
      </div>

      <!-- TAB 4: HISTORY -->
      <div v-else role="tabpanel" class="tab-panel">
        <div class="sub-card">
          <h4>Audit timeline ({{ selectedApp.stageHistory.length }} entries)</h4>
          <ul v-if="selectedApp.stageHistory.length" class="audit-list">
            <li v-for="(h, i) in [...selectedApp.stageHistory].reverse()" :key="i">
              <div class="audit-top">
                <span class="chip" :class="stageTone(h.stage)">{{ applicationStageLabel(selectedApp, h.stage) }}</span>
                <b>{{ h.actorName }}</b>
                <small class="muted">{{ formatDateTime(h.at) }}</small>
              </div>
              <p>{{ h.note }}</p>
            </li>
          </ul>
          <p v-else class="muted">No audit history entries recorded yet.</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';

import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { getSessionToken } from '@/services/apiClient';
import {
  applicationStageLabel,
  applicationTrack,
  SERVICE_STAGE_LABELS,
  SERVICE_TRACKS,
  type CaseActionSummary,
  type CaseDetailTab,
  type CaseQueueBucket,
  checklistProgress,
  extractProvince,
  summarizeCaseAction
} from '@/services/dostWorkflow';
import { formatLeadPrice } from '@/services/marketScoping';
import {
  advanceApplicationStage,
  listBusinesses,
  listStaffApplications,
  runApplicationAiScreening,
  verifyApplicationDocument
} from '@/services/staffService';
import { asError } from '@/services/workspaceService';
import type {
  ChecklistDocStatus,
  RtecScorecard,
  ServiceTrack,
  SetupApplication,
  SetupDocumentItem,
  SetupStage
} from '@/types/workspace';

import SortHeader from './SortHeader.vue';
import SetupCaseIntake from './SetupCaseIntake.vue';
import { recordTime, useRecordSort } from './recordSort';

type QueueBucketFilter = 'all' | 'needs-review' | 'waiting-msme' | 'ready-endorsement';

type DraftState = {
  stage: SetupStage;
  approvedAmount: number;
  setupPhase: number;
  refundMonths: 36 | 60;
  hardCopySubmitted: boolean;
  moaNumber: string;
  pdcCount: number;
  note: string;
  returnCorrection: string;
  returnNextActor: 'MSME' | 'DOST PSTO' | 'Technical Expert';
  technicalScore: number;
  financialScore: number;
  marketScore: number;
  technicalNotes: string;
  financialNotes: string;
  marketNotes: string;
  recommendation: RtecScorecard['recommendation'];
};

const props = defineProps<{
  initialBucket?: QueueBucketFilter;
  initialAppId?: string;
}>();

const emit = defineEmits<{
  'open-chat': [applicationId: string];
  updated: [];
}>();

const apps = ref<SetupApplication[]>([]);
const provinceByOwner = ref<Record<string, string>>({});
const drafts = reactive<Record<string, DraftState>>({});
const searchQuery = ref('');
const bucketFilter = ref<QueueBucketFilter>(props.initialBucket ?? 'all');
const stageFilter = ref<SetupStage | 'all'>('all');
const trackFilter = ref<ServiceTrack | 'all'>('all');
watch(trackFilter, () => { stageFilter.value = 'all'; });
const selectedAppId = ref('');
const activeTab = ref<CaseDetailTab>('rtec');
const previewDocKey = ref('');
const detailSectionEl = ref<HTMLElement | null>(null);

const loading = ref(true);
const busyAi = ref('');
const busyDoc = ref('');
const busyStage = ref('');
const error = ref('');
const msg = ref('');

const bucketFilters: { value: QueueBucketFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'needs-review', label: 'Needs my review' },
  { value: 'waiting-msme', label: 'Waiting on MSME' },
  { value: 'ready-endorsement', label: 'Ready for endorsement' }
];

const stageFilters: { value: SetupStage; label: string }[] = [
  { value: 'intake', label: 'Intake' },
  { value: 'tna', label: 'TNA' },
  { value: 'documents', label: 'Documents' },
  { value: 'rtec', label: 'RTEC' },
  { value: 'approval', label: 'Approval' },
  { value: 'moa-pdc', label: 'MOA & PDCs' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'returned', label: 'Returned' },
  { value: 'disapproved', label: 'Disapproved' }
];

const visibleStageFilters = computed(() => trackFilter.value === 'all' || trackFilter.value === 'setup-ifund'
  ? stageFilters
  : stageFilters.filter((item) => SERVICE_STAGE_LABELS[item.value]).map((item) => ({ ...item, label: SERVICE_STAGE_LABELS[item.value] ?? item.label })));

const stageOptions: { value: SetupStage; label: string }[] = [
  { value: 'intake', label: '1. PSTO Intake & Pre-Screen' },
  { value: 'tna', label: '2. On-Site TNA Audit' },
  { value: 'documents', label: '3. Proposal & Document Packaging' },
  { value: 'rtec', label: '4. RTEC 3-Pillar Evaluation' },
  { value: 'approval', label: '5. RD / NPMO Approval' },
  { value: 'moa-pdc', label: '6. MOA & PDC Execution' },
  { value: 'monitoring', label: '7. Active Implementation & Monitoring' },
  { value: 'returned', label: 'Returned for Revision' },
  { value: 'disapproved', label: 'Disapproved / Routed Elsewhere' }
];

const mutationPending = computed(() => Boolean(busyAi.value || busyDoc.value || busyStage.value));

const enrichedApps = computed(() =>
  apps.value.map((app) => ({
    app,
    province: app.province || provinceByOwner.value[app.ownerUid] || 'MIMAROPA',
    checklist: checklistProgress(app.documents),
    proposalPdf: resolveProposalPdf(app),
    action: summarizeCaseAction(app)
  }))
);

const bucketCount = (b: QueueBucketFilter) =>
  b === 'all'
    ? enrichedApps.value.length
    : enrichedApps.value.filter((item) => item.action.bucket === b).length;

const stageCount = (s: SetupStage) => apps.value.filter((a) => a.stage === s && (trackFilter.value === 'all' || applicationTrack(a) === trackFilter.value)).length;

const activeFilterSummary = computed(() => {
  const parts: string[] = [];
  if (trackFilter.value !== 'all') parts.push(SERVICE_TRACKS[trackFilter.value].label);
  if (bucketFilter.value !== 'all') {
    parts.push(bucketFilters.find((b) => b.value === bucketFilter.value)?.label ?? bucketFilter.value);
  }
  if (stageFilter.value !== 'all') {
    parts.push(visibleStageFilters.value.find((s) => s.value === stageFilter.value)?.label ?? stageFilter.value);
  }
  return parts.join(' · ');
});

const filteredApps = computed(() => {
  const q = searchQuery.value.toLowerCase();
  return enrichedApps.value.filter((row) => {
    if (bucketFilter.value !== 'all' && row.action.bucket !== (bucketFilter.value as CaseQueueBucket)) {
      return false;
    }
    if (trackFilter.value !== 'all' && applicationTrack(row.app) !== trackFilter.value) return false;
    if (stageFilter.value !== 'all' && row.app.stage !== stageFilter.value) {
      return false;
    }
    if (q) {
      const hay = [
        row.app.businessName,
        row.province,
        row.app.industry,
        applicationStageLabel(row.app),
        SERVICE_TRACKS[applicationTrack(row.app)].label,
        row.action.blocker
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});

const { direction, select: selectSort, sort } = useRecordSort<'business' | 'province' | 'amount' | 'updated'>(
  'updated',
  'descending'
);

const sortedApps = computed(() =>
  sort(filteredApps.value, (row, key) => {
    if (key === 'business') return row.app.businessName;
    if (key === 'province') return row.province;
    if (key === 'amount') return row.app.requestedAmount;
    return recordTime(row.app.updatedAt);
  })
);

const selectedRow = computed(
  () => sortedApps.value.find((row) => row.app.id === selectedAppId.value) ?? null
);
const selectedApp = computed(() => selectedRow.value?.app ?? null);
const selectedProvince = computed(() => selectedRow.value?.province ?? 'MIMAROPA');
const selectedAction = computed(() => selectedRow.value?.action ?? null);

const quotesDoc = computed<SetupDocumentItem | null>(
  () => selectedApp.value?.documents.find((d) => d.key === 'supplier-quotes-3') ?? null
);

const previewDoc = computed<SetupDocumentItem | null>(
  () => selectedApp.value?.documents.find((d) => d.key === previewDocKey.value) ?? null
);

const detailTabs = computed<{ id: CaseDetailTab; label: string; badge?: string }[]>(() => {
  const app = selectedApp.value;
  if (!app) return [];
  const counts = checklistCounts(app);
  return [
    { id: 'overview', label: 'Overview' },
    { id: 'evidence', label: 'Evidence', badge: `${counts.verified}/${counts.totalRequired}` },
    { id: 'rtec', label: applicationTrack(app) === 'setup-ifund' ? 'RTEC Review' : 'Service Decision', badge: isDraftDirty(app) ? 'Unsaved' : undefined },
    { id: 'history', label: 'History', badge: app.stageHistory.length ? String(app.stageHistory.length) : undefined }
  ];
});

const selectedFunding = computed(() => selectedApp.value && applicationTrack(selectedApp.value) === 'setup-ifund');
const shortStageLabel = (s: SetupStage) => stageFilters.find((f) => f.value === s)?.label ?? s;
const stageTone = (s: SetupStage) =>
  s === 'monitoring' || s === 'moa-pdc'
    ? 'green'
    : s === 'returned' || s === 'disapproved'
      ? 'red'
      : 'amber';

const checklistCounts = (app: SetupApplication) => checklistProgress(app.documents);
const unverifiedChecklistItems = (app: SetupApplication) =>
  app.documents.filter((d) => d.required && d.status !== 'verified' && d.status !== 'not-applicable');

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};

function resolveProposalPdf(app: SetupApplication): string {
  if (applicationTrack(app) !== 'setup-ifund') return '';
  const attachment = app.documents.find((doc) => doc.key === 'project-proposal');
  if (attachment?.fileUrl?.startsWith('/api/uploads/') && (attachment.fileMime === 'application/pdf' || attachment.fileName?.toLowerCase().endsWith('.pdf'))) {
    return attachment.fileUrl;
  }
  return app.proposal?.executiveSummary
    ? '/api/applications/' + encodeURIComponent(app.id) + '/proposal/pdf?inline=1'
    : '';
}

function proofHref(url: string): string {
  const token = getSessionToken();
  const separator = url.includes('?') ? '&' : '?';
  return token ? `${url}${separator}token=${encodeURIComponent(token)}` : url;
}

function isImageProof(doc: SetupDocumentItem): boolean {
  if (doc.fileMime?.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif)$/i.test(doc.fileName ?? '');
}

function isDraftDirty(app: SetupApplication): boolean {
  const d = drafts[app.id];
  if (!d) return false;
  return (
    d.stage !== app.stage ||
    d.approvedAmount !== (app.approvedAmount ?? 0) ||
    d.setupPhase !== (app.setupPhase ?? 1) ||
    d.refundMonths !== (app.refundMonths === 60 ? 60 : 36) ||
    d.hardCopySubmitted !== Boolean(app.hardCopySubmitted) ||
    d.moaNumber !== (app.moaNumber ?? '') ||
    d.pdcCount !== (app.pdcCount ?? 0) ||
    d.technicalScore !== app.rtec.technicalScore ||
    d.financialScore !== app.rtec.financialScore ||
    d.marketScore !== app.rtec.marketScore ||
    d.technicalNotes !== app.rtec.technicalNotes ||
    d.financialNotes !== app.rtec.financialNotes ||
    d.marketNotes !== app.rtec.marketNotes ||
    d.recommendation !== app.rtec.recommendation ||
    Boolean(d.note.trim()) ||
    (d.stage === 'returned' && d.returnCorrection !== (app.returnDetails?.correctionNeeded ?? ''))
  );
}

function escalationWarning(d: DraftState): string {
  const isEscalating = d.stage === 'approval' || d.stage === 'moa-pdc' || d.stage === 'monitoring';
  if (!isEscalating) return '';
  const avg = Math.round((d.technicalScore + d.financialScore + d.marketScore) / 3);
  const warnings: string[] = [];
  if (!d.hardCopySubmitted) warnings.push('hard-copy dossier at PSTO is not yet checked');
  if (avg < 75) warnings.push(`RTEC average score (${avg}/100) is below the 75-point benchmark`);
  return warnings.length ? `Escalation check: ${warnings.join(' and ')}. Confirm before forwarding to Regional Office.` : '';
}

function syncDraft(app: SetupApplication) {
  drafts[app.id] = {
    stage: app.stage,
    approvedAmount: app.approvedAmount ?? 0,
    setupPhase: app.setupPhase ?? 1,
    refundMonths: app.refundMonths === 60 ? 60 : 36,
    hardCopySubmitted: Boolean(app.hardCopySubmitted),
    moaNumber: app.moaNumber ?? '',
    pdcCount: app.pdcCount ?? 0,
    note: '',
    returnCorrection: app.returnDetails?.correctionNeeded ?? '',
    returnNextActor: app.returnDetails?.nextActor ?? 'MSME',
    technicalScore: app.rtec.technicalScore,
    financialScore: app.rtec.financialScore,
    marketScore: app.rtec.marketScore,
    technicalNotes: app.rtec.technicalNotes,
    financialNotes: app.rtec.financialNotes,
    marketNotes: app.rtec.marketNotes,
    recommendation: app.rtec.recommendation
  };
}

function replaceApp(updated: SetupApplication, refreshDraft = false) {
  apps.value = apps.value.map((a) => (a.id === updated.id ? updated : a));
  if (refreshDraft) syncDraft(updated);
  emit('updated');
}

function toggleCase(appId: string, tab: CaseDetailTab) {
  if (selectedAppId.value === appId) {
    selectedAppId.value = '';
    return;
  }
  selectedAppId.value = appId;
  previewDocKey.value = '';
  activeTab.value = tab;
  void nextTick(() => {
    detailSectionEl.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}

function triggerPrimaryAction(app: SetupApplication, action: CaseActionSummary) {
  activeTab.value = action.targetTab;
  if (applicationTrack(app) === 'setup-ifund' && action.readyForEndorsement && drafts[app.id]) {
    drafts[app.id].recommendation = 'endorse';
    drafts[app.id].stage = 'approval';
  }
}

function togglePreview(docKey: string) {
  previewDocKey.value = previewDocKey.value === docKey ? '' : docKey;
}

function openEvidencePreview(doc: SetupDocumentItem) {
  activeTab.value = 'evidence';
  previewDocKey.value = doc.key;
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [appList, businesses] = await Promise.all([
      listStaffApplications(),
      listBusinesses().catch(() => [])
    ]);
    const map: Record<string, string> = {};
    for (const b of businesses) {
      if (b.ownerUid) map[b.ownerUid] = extractProvince(b.address);
    }
    provinceByOwner.value = map;
    apps.value = appList;
    apps.value.forEach((a) => {
      if (!drafts[a.id]) syncDraft(a);
    });
    if (props.initialAppId && appList.some((a) => a.id === props.initialAppId)) {
      selectedAppId.value = props.initialAppId;

    }
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.initialBucket,
  (val) => {
    if (val) bucketFilter.value = val;
  }
);

watch(
  () => props.initialAppId,
  (val) => {
    if (val && apps.value.some((a) => a.id === val)) {
      selectedAppId.value = val;
    }
  }
);

async function runScreening(app: SetupApplication) {
  if (mutationPending.value) return;
  busyAi.value = app.id;
  error.value = '';
  msg.value = '';
  try {
    const { application, brief } = await runApplicationAiScreening(app.id);
    replaceApp(application, false);
    msg.value = `Pre-screening ready for ${app.businessName} (${brief.mode === 'deepseek' ? 'DeepSeek AI' : 'Rules fallback'} · ${brief.overallScore}/100).`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    busyAi.value = '';
  }
}

function applyAiToForm(app: SetupApplication) {
  const ai = app.aiScreening;
  const d = drafts[app.id];
  if (!ai || !d) return;
  d.technicalScore = ai.technicalScore;
  d.financialScore = ai.financialScore;
  d.marketScore = ai.marketScore;
  d.technicalNotes = ai.technicalNotes;
  d.financialNotes = ai.financialNotes;
  d.marketNotes = ai.marketNotes;
  d.recommendation =
    ai.suggestedAction === 'endorse' ? 'endorse' : ai.suggestedAction === 'disapprove' ? 'disapprove' : 'revise';
  if (!d.note.trim()) d.note = ai.summary;
  msg.value = `Copied AI pre-screening draft scores to ${app.businessName}. Review and edit before saving.`;
}

async function verifyDoc(app: SetupApplication, docKey: string, status: ChecklistDocStatus, hardCopy?: boolean) {
  const key = `${app.id}:${docKey}`;
  if (mutationPending.value) return false;
  busyDoc.value = key;
  error.value = '';
  msg.value = '';
  try {
    const updated = await verifyApplicationDocument(app.id, docKey, status, '', hardCopy);
    replaceApp(updated, false);
    msg.value = `Updated document status for ${app.businessName}.`;
    return true;
  } catch (e) {
    error.value = asError(e);
  } finally {
    busyDoc.value = '';
  }
  return false;
}

async function setHardCopy(app: SetupApplication, doc: SetupDocumentItem, event: Event) {
  const field = event.target as HTMLInputElement;
  if (!(await verifyDoc(app, doc.key, doc.status, field.checked))) {
    field.checked = Boolean(doc.hardCopyReceived);
  }
}

async function saveStage(app: SetupApplication) {
  const d = drafts[app.id];
  if (!d || mutationPending.value) return;
  if (d.stage === 'returned' && !d.returnCorrection.trim() && !d.note.trim()) {
    error.value = 'Specify what needs to be corrected before returning this case.';
    return;
  }
  busyStage.value = app.id;
  error.value = '';
  msg.value = '';
  try {
    const updated = await advanceApplicationStage(app.id, {
      stage: d.stage,
      note: d.note.trim(),
      approvedAmount: applicationTrack(app) === 'setup-ifund' && d.approvedAmount > 0 ? d.approvedAmount : undefined,
      setupPhase: d.setupPhase,
      refundMonths: d.refundMonths,
      hardCopySubmitted: d.hardCopySubmitted,
      moaNumber: d.moaNumber.trim() || undefined,
      pdcCount: d.pdcCount,
      returnDetails:
        d.stage === 'returned'
          ? {
              correctionNeeded: d.returnCorrection.trim() || d.note.trim(),
              nextActor: d.returnNextActor
            }
          : undefined,
      rtec: {
        technicalScore: d.technicalScore,
        financialScore: d.financialScore,
        marketScore: d.marketScore,
        technicalNotes: d.technicalNotes,
        financialNotes: d.financialNotes,
        marketNotes: d.marketNotes,
        recommendation: d.recommendation
      }
    });
    replaceApp(updated, true);
    msg.value = `Saved ${updated.businessName} (${applicationStageLabel(updated)} · ${updated.officeLevel ?? 'PSTO'}).`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    busyStage.value = '';
  }
}

let screeningTimer: ReturnType<typeof setInterval> | undefined;
let refreshingScreening = false;

async function refreshScreening() {
  if (refreshingScreening || !apps.value.some((app) => app.screening?.status === 'queued')) return;
  refreshingScreening = true;
  try {
    const latest = new Map((await listStaffApplications()).map((app) => [app.id, app]));
    apps.value = apps.value.map((app) => {
      const refreshed = latest.get(app.id);
      return refreshed && (refreshed.screening?.revision ?? 0) >= (app.screening?.revision ?? 0)
        ? { ...app, screening: refreshed.screening, aiScreening: refreshed.aiScreening }
        : app;
    });
  } catch {
    // Keep the current case and draft available during temporary connection failures.
  } finally {
    refreshingScreening = false;
  }
}

onMounted(() => {
  void load();
  screeningTimer = setInterval(() => void refreshScreening(), 2500);
});
onUnmounted(() => clearInterval(screeningTimer));
</script>

<style scoped src="./panel.css"></style>
<style scoped>
.queue-shell {
  gap: 18px;
}

.queue-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.desktop-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.bucket-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.pill-btn.active {
  border-color: var(--mp-accent);
  background: var(--mp-accent);
  color: #ffffff;
}

.pill-count {
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

.stage-select-wrap {
  display: inline-block;
}

.stage-select {
  min-height: 40px !important;
  padding: 6px 10px !important;
  font-size: 0.84rem;
}

.mobile-filter-drawer {
  display: none;
  width: 100%;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface);
  padding: 10px 12px;
}

.mobile-filter-drawer summary {
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.mobile-filter-body {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

@media (max-width: 760px) {
  .desktop-filters {
    display: none;
  }
  .mobile-filter-drawer {
    display: block;
  }
}

.queue-card {
  border: 1px solid var(--mp-border) !important;
  border-radius: var(--mp-radius-lg) !important;
  padding: 0 !important;
}

.panel .queue-table { table-layout: fixed; }
.panel .queue-table th:nth-child(1) { width: 18%; }
.panel .queue-table th:nth-child(2) { width: 10%; }
.panel .queue-table th:nth-child(3) { width: 10%; }
.panel .queue-table th:nth-child(4) { width: 9%; }
.panel .queue-table th:nth-child(5) { width: 24%; }
.panel .queue-table th:nth-child(6) { width: 9%; }
.panel .queue-table th:nth-child(7) { width: 10%; }
.panel .queue-table th:nth-child(8) { width: 10%; }

.queue-table :is(td, th) {
  overflow-wrap: anywhere;
}
.panel .queue-table td:nth-child(3) .chip { white-space: normal; }
.queue-proposal-link {
  display: block;
  width: fit-content;
  margin-top: 6px;
  color: var(--mp-accent);
  font-size: 0.8rem;
  text-decoration: underline;
}

@container (max-width: 820px) {
  .panel .queue-table, .panel .queue-table tbody { display: grid; gap: 10px; }
  .panel .queue-table thead tr { display: flex; flex-wrap: wrap; gap: 4px 10px; }
  .panel .queue-table thead th:nth-child(n) { width: auto; }
  .panel .queue-table thead th:not(.sort-header) { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
  .panel .queue-table tbody tr {
    display: grid;
    min-width: 0;
    gap: 4px;
    border: 1px solid var(--mp-border);
    border-radius: var(--mp-radius-lg);
    padding: 10px 12px;
  }
  .panel .queue-table td {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 10px;
    padding: 4px 0;
    border: 0;
  }
  .panel .queue-table .cell-label { display: inline; text-align: left; color: var(--mp-muted); }
  .panel .queue-table .cell-text { white-space: normal; }
}

.queue-table th {
  text-transform: uppercase;
  font-size: 0.73rem;
  letter-spacing: 0.04em;
  color: var(--mp-muted);
  padding: 12px 12px;
  background: var(--mp-surface-subtle);
}

.queue-table td {
  padding: 13px 12px;
  border-bottom: 1px solid var(--mp-border);
}

.queue-row {
  transition: background-color 150ms cubic-bezier(0.22, 1, 0.36, 1);
}

.queue-row:hover {
  background: var(--mp-surface-subtle);
}

.queue-selected-label {
  margin-inline-start: 6px;
  vertical-align: middle;
}

.queue-row.selected {
  background: var(--mp-glass-tint);
}

.row-sub {
  display: block;
  margin-top: 2px;
  font-size: 0.78rem;
}

.queue-completion {
  display: grid;
  gap: 2px;
  font-variant-numeric: tabular-nums;
}
.queue-completion small {
  color: var(--mp-muted);
}

.blocker-text {
  display: block;
  font-size: 0.84rem;
  line-height: 1.4;
  color: var(--mp-ink);
  max-width: 280px;
}

.blocker-text.bucket-ready-endorsement {
  color: var(--mp-ok-ink);
  font-weight: 600;
}

.blocker-text.bucket-waiting-msme {
  color: var(--mp-warn-ink);
}

.amount-cell {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.queue-open-btn {
  min-height: 36px !important;
  padding: 6px 12px !important;
}

/* Active Case Detail Workspace */
.case-workspace {
  display: grid;
  gap: 16px;
}

.case-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.case-identity {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.case-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.case-title-row h3 {
  margin: 0;
  font-size: 1.15rem;
  color: var(--mp-ink);
}

.blocker-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
}

.blocker-banner.banner-ready-endorsement {
  background: var(--mp-ok-bg);
  border-color: var(--mp-ok-ink);
}

.blocker-banner.banner-waiting-msme {
  background: var(--mp-warn-bg);
  border-color: var(--mp-warn-ink);
}

.blocker-info {
  display: grid;
  gap: 3px;
}

.blocker-info strong {
  font-size: 0.95rem;
  color: var(--mp-ink);
}

.blocker-info small {
  font-size: 0.8rem;
  color: var(--mp-muted);
}

.micro-label {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--mp-muted);
}

.case-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  border-bottom: 1px solid var(--mp-border);
  padding-bottom: 6px;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 14px;
  border: 0;
  border-radius: var(--mp-radius-md);
  background: transparent;
  color: var(--mp-muted);
  font: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.tab-btn:hover {
  background: var(--mp-surface-subtle);
  color: var(--mp-ink);
}

.tab-btn.active {
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
}

.tab-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.8);
  font-size: 0.74rem;
  font-variant-numeric: tabular-nums;
}

.tab-panel {
  display: grid;
  gap: 16px;
}

.sub-card {
  padding: 16px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  display: grid;
  gap: 12px;
}

.sub-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.sub-head h4 {
  margin: 0;
  font-size: 0.98rem;
  color: var(--mp-ink);
}

/* Overview: Canvassing Comparison */
.canvass-compare-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 820px) {
  .canvass-compare-grid {
    grid-template-columns: 1fr;
  }
}

.canvass-col {
  padding: 14px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 10px;
  align-content: start;
}

.col-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lead-compare-list {
  display: grid;
  gap: 10px;
}

.lead-compare-card,
.quote-evidence-card {
  padding: 12px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-surface);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 8px;
}

.lead-compare-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.lead-compare-top small {
  display: block;
  margin-top: 2px;
}

.mini-facts {
  margin: 0;
  display: grid;
  gap: 6px;
  font-size: 0.84rem;
}

.mini-facts dt {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--mp-muted);
}

.mini-facts dd {
  margin: 2px 0 0;
  color: var(--mp-ink);
  line-height: 1.45;
}

.unverified-flag {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-warn-bg);
  color: var(--mp-warn-ink);
  font-size: 0.82rem;
  line-height: 1.45;
}

.proposal-review-grid {
  display: grid;
  gap: 8px;
  font-size: 0.88rem;
  line-height: 1.52;
  color: var(--mp-ink);
}

/* Evidence Split View */
.evidence-split {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.9fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 960px) {
  .evidence-split {
    grid-template-columns: 1fr;
  }
}

.evidence-list-col,
.evidence-side-col {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.doc-verify-list {
  display: grid;
  gap: 10px;
}

.doc-verify-row {
  padding: 12px 14px;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  display: grid;
  gap: 10px;
}

.doc-verify-row.previewing {
  border-color: var(--mp-accent);
  background: var(--mp-glass-tint);
}

.doc-head-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.state-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin-top: 6px;
  font-size: 0.8rem;
}

.state-item {
  color: var(--mp-muted);
}

.state-item.state-ok {
  color: var(--mp-ink);
}

.doc-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--mp-border);
}

.doc-actions .btn {
  min-height: 36px;
  padding: 6px 12px;
}

.hardcopy-doc-check {
  display: inline-flex !important;
  align-items: center;
  gap: 6px;
  font-weight: 600 !important;
  cursor: pointer;
}

.hardcopy-doc-check input {
  width: 16px;
  height: 16px;
  accent-color: var(--mp-accent);
}

.proof-link {
  color: var(--mp-accent);
  font-weight: 700;
  font-size: 0.82rem;
  text-decoration: none;
}

.proof-link:hover {
  text-decoration: underline;
}

.proof-frame {
  width: 100%;
  height: 360px;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-sm);
  background: #ffffff;
}

.proof-img {
  width: 100%;
  max-height: 360px;
  object-fit: contain;
  border: 1px solid var(--mp-border);
  border-radius: var(--mp-radius-sm);
  background: #ffffff;
}

/* RTEC Tab */
.copilot-box {
  padding: 16px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  display: grid;
  gap: 10px;
}

.ai-result {
  display: grid;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--mp-glass-border);
}

.ai-result p {
  margin: 0;
  font-size: 0.88rem;
}

.ai-lists {
  font-size: 0.84rem;
}

.ai-lists ul {
  margin: 4px 0 0 18px;
  padding: 0;
}

.rtec-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}

.readonly-input {
  background: var(--mp-surface-subtle) !important;
  color: var(--mp-muted) !important;
}

.hardcopy-check {
  display: flex !important;
  align-items: flex-start;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  cursor: pointer;
}

.hardcopy-check input {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  accent-color: var(--mp-accent);
  flex: none;
}

.return-capture-box {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-warn-bg);
  border: 1px solid var(--mp-warn-ink);
  display: grid;
  gap: 8px;
}

.escalation-warn {
  margin: 10px 0 0;
  padding: 10px 12px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-warn-bg);
  color: var(--mp-warn-ink);
  font-size: 0.84rem;
  font-weight: 600;
}

/* History Tab */
.audit-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.audit-list li {
  padding-top: 10px;
  border-top: 1px solid var(--mp-border);
  display: grid;
  gap: 4px;
}

.audit-list li:first-child {
  border-top: 0;
  padding-top: 0;
}

.audit-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.86rem;
}

.audit-list p {
  margin: 0;
  font-size: 0.86rem;
  color: var(--mp-ink);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
