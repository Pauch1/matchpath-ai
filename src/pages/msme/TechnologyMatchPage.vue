<template>
  <ion-page>
    <workspace-header title="Technology matches" back-href="/msme/dashboard" :show-msme-nav="true" />

    <ion-content class="ion-padding">
      <div class="matches-shell">
        <!-- Page Intro + Single Primary CTA + Clean Secondary Utilities -->
        <header class="matches-hero">
          <div class="hero-copy">
            <h1>{{ isSetupInferred ? 'Recommended technologies & market scoping' : 'Recommended DOST services' }}</h1>
            <p v-if="isSetupInferred">
              Ranked from your latest assessment, business activity, budget, and site conditions. Pin up to 3 equipment
              leads for canvassing; formal written quotations and official DOST decisions are verified separately.
            </p>
            <p v-else>Recommendations and referrals for the assistance requested in your assessment.</p>
          </div>
          <div class="hero-actions">
            <label v-if="requestTracks.length > 1" class="request-track-picker">
              Service request
              <select v-model="chosenTrack" aria-label="Service request">
                <option v-for="track in requestTracks" :key="track" :value="track">{{ SERVICE_TRACKS[track].label }}</option>
              </select>
            </label>
            <ion-button
              v-if="latest && (recommendations.length || selectedNeeds.length)"
              :disabled="applying"
              @click="startOrViewApplication"
            >
              {{ primaryCtaLabel }}
            </ion-button>
            <ion-button
              v-else
              :disabled="initialLoading || loading || !latest"
              @click="generate"
            >
              {{ loading ? 'Generating…' : 'Generate recommendations' }}
            </ion-button>
          </div>
        </header>

        <div class="utility-bar">
          <nav v-if="marketScope || sorted.length" class="section-jumps" aria-label="Jump to section">
            <button v-if="marketScope?.classification" type="button" class="jump-pill" @click="scrollTo('sec-classification')">
              Classification
            </button>
            <button v-if="hasScopingSection" type="button" class="jump-pill" @click="scrollTo('sec-scoping')">
              {{ isSetupInferred ? 'Equipment & Suppliers' : 'Service resources' }}
            </button>
            <button v-if="liveImpact && isSetupInferred" type="button" class="jump-pill" @click="scrollTo('sec-impact')">
              Impact &amp; ROI
            </button>
            <button v-if="marketScope?.historicalCases?.length" type="button" class="jump-pill" @click="scrollTo('sec-cases')">
              Past DOST Cases
            </button>
            <button v-if="sorted.length" type="button" class="jump-pill" @click="scrollTo('sec-recommendations')">
              Recommendations ({{ sorted.length }})
            </button>
          </nav>

          <div class="utility-links">
            <button
              v-if="recommendations.length && latest"
              type="button"
              class="util-btn"
              :disabled="initialLoading || loading"
              @click="generate"
            >
              {{ loading ? 'Updating…' : 'Regenerate matches' }}
            </button>
            <router-link v-if="recommendations.length" to="/reports" class="util-btn">Print case report</router-link>
            <router-link v-if="latest" to="/msme/assessment" class="util-btn">New assessment</router-link>
          </div>
        </div>

        <div v-if="error" class="mp-error-box">
          <p role="alert" class="mp-feedback">{{ error }}</p>
          <ion-button fill="outline" @click="loadMatches">Try again</ion-button>
        </div>
        <p v-if="shortlistMsg" role="status" class="shortlist-status">{{ shortlistMsg }}</p>

        <workspace-skeleton v-if="initialLoading || (loading && !recommendations.length)" label="Loading technology matches" :cards="2" />

        <details v-if="latest?.answers.guided" class="match-panel assessment-details">
          <summary>View assessment answers</summary>
          <div class="details-body">
            <assessment-facts :assessment="latest.answers.guided" :budget-label="budgetLabels[latest.answers.budgetRange]" />
          </div>
        </details>

        <!-- Section 1: Technical Classification & DOST Pathway -->
        <section
          v-if="marketScope?.classification"
          id="sec-classification"
          class="match-panel"
          aria-labelledby="classify-heading"
        >
          <div class="panel-head">
            <div>
              <h2 id="classify-heading">Technical classification &amp; DOST pathway</h2>
              <p class="panel-sub">{{ marketScope.classification.explanation }}</p>
            </div>
            <span
              class="mp-pill"
              :class="
                marketScope.classification.status === 'needs-classification'
                  ? 'warn'
                  : marketScope.classification.status === 'staff-overridden'
                    ? 'ok'
                    : ''
              "
            >
              {{ classificationStatusLabel(marketScope.classification.status) }}
            </span>
          </div>

          <div class="summary-quad">
            <div class="quad-item">
              <span class="micro-label">Business activity (SETUP sector)</span>
              <strong>{{ marketScope.classification.businessSector }}</strong>
            </div>
            <div class="quad-item">
              <span class="micro-label">Technical domain</span>
              <strong>{{ marketScope.classification.primaryDomain }}</strong>
              <small v-if="marketScope.classification.secondaryDomains.length">
                Also: {{ marketScope.classification.secondaryDomains.join(', ') }}
              </small>
            </div>
            <div class="quad-item">
              <span class="micro-label">Observed technical gap</span>
              <strong>{{ marketScope.classification.observedGap }}</strong>
            </div>
            <div class="quad-item">
              <span class="micro-label">Intervention &amp; referral tier</span>
              <strong>{{ marketScope.classification.interventionType }} · {{ marketScope.classification.referralTier }}</strong>
              <small>{{ marketScope.classification.referralReason }}</small>
            </div>
          </div>

          <div v-if="marketScope.classification.candidatePrograms.length" class="sub-block">
            <h3 class="sub-title">Recommended DOST programs &amp; services</h3>
            <ul class="program-rows">
              <li v-for="route in marketScope.classification.candidatePrograms" :key="route.program">
                <span class="prog-name">{{ route.program }}</span>
                <div class="prog-desc">
                  <p>{{ route.reason }}</p>
                  <small>Source: {{ route.source }}</small>
                </div>
              </li>
            </ul>
          </div>

          <details v-if="marketScope.classification.evidence.length" class="quiet-details">
            <summary>Classification evidence ({{ marketScope.classification.evidence.length }} signals)</summary>
            <ul>
              <li v-for="ev in marketScope.classification.evidence" :key="ev">{{ ev }}</li>
            </ul>
          </details>
        </section>

        <!-- Section 2: Market Scoping — Top-5 Equipment Leads (Clean Horizontal Comparison Rows) -->
        <section
          v-if="marketScope && hasScopingSection"
          id="sec-scoping"
          class="match-panel"
          aria-labelledby="scoping-heading"
        >
          <template v-if="isSetupInferred">
          <div class="panel-head">
            <div>
              <h2 id="scoping-heading">Market scoping — Top-5 equipment leads</h2>
              <p class="panel-sub">
                Ranked by technical fit and provincial delivery/service coverage ahead of proximity.
                Narrowed from {{ marketScope.totalEvaluated }} public leads ({{ marketScope.searchQuerySummary }}).
              </p>
            </div>
            <div class="badge-group">
              <span class="mp-pill">
                {{ marketScope.sourceMode === 'live-search' ? 'Live search' : 'Verified leads' }} · Checked {{ marketScope.checkedAt }}
              </span>
              <span class="mp-pill" :class="pinnedIds.size === 3 ? 'ok' : ''">
                {{ pinnedIds.size }}/3 pinned for canvassing
              </span>
            </div>
          </div>

          <!-- Interactive Device & Equipment Research Bar (solves the 2nd-interview device-sourcing bottleneck) -->
          <form class="device-search-box" aria-label="Research a specific device or machine" @submit.prevent="refreshMarketScope">
            <div class="device-search-head">
              <strong>Device &amp; equipment research</strong>
              <span>Search any specific machine to compare real supplier specs, power load, island warranty, and web pricing.</span>
            </div>
            <div class="device-search-row">
              <label for="device-research-input" class="sr-only">Search device or equipment</label>
              <input
                id="device-research-input"
                v-model.trim="scopeFilters.query"
                type="search"
                maxlength="80"
                placeholder="e.g. edge banding machine, 10-tray food dryer, vacuum sealer, CO2 laser…"
              />
              <button type="submit" class="search-go-btn" :disabled="scopingLoading">
                {{ scopingLoading ? 'Researching…' : 'Research device' }}
              </button>
              <button
                v-if="scopeFilters.query"
                type="button"
                class="search-clear-btn"
                :disabled="scopingLoading"
                @click="clearDeviceQuery"
              >
                Reset
              </button>
            </div>
            <div class="preset-chips" aria-label="Quick device searches">
              <button
                v-for="preset in devicePresets"
                :key="preset"
                type="button"
                class="preset-chip"
                :class="{ active: scopeFilters.query?.toLowerCase() === preset.toLowerCase() }"
                @click="applyDevicePreset(preset)"
              >
                {{ preset }}
              </button>
            </div>
          </form>

          <div class="filter-bar" aria-label="Filter equipment leads">
            <label class="field-box">
              <span>Technical domain</span>
              <select v-model="scopeFilters.domain" @change="refreshMarketScope">
                <option value="all">All domains</option>
                <option v-for="d in domainFilterOptions" :key="d" :value="d">{{ d }}</option>
              </select>
            </label>
            <label class="field-box">
              <span>Pricing availability</span>
              <select v-model="scopeFilters.pricingFilter" @change="refreshMarketScope">
                <option value="all">Published + quote-required</option>
                <option value="published-only">Published price only</option>
              </select>
            </label>
            <label class="field-box">
              <span>Delivery &amp; warranty</span>
              <select v-model="scopeFilters.coverageFilter" @change="refreshMarketScope">
                <option value="all">All suppliers</option>
                <option value="documented-delivery">Documented provincial cargo/shipping</option>
                <option value="published-warranty">Published warranty / support</option>
              </select>
            </label>
          </div>

          <p v-if="isNonEquipmentTrack" class="info-banner">
            <strong>Non-equipment DOST pathway detected:</strong> Your assessment prioritizes
            <b>{{ marketScope.classification.interventionType }}</b> (such as patent/IP, lab testing, packaging,
            food safety training, consultancy, or oneStore.ph). Review the <b>Recommended DOST Services</b> and
            <b>Laboratory &amp; Service Referrals</b> below — equipment quotes are optional unless you also plan to buy machines.
          </p>
          <p v-else class="info-banner">
            Pin up to <strong>3 distinct equipment suppliers</strong> to organize canvassing. Formal written quotations
            are uploaded separately in your SETUP documentary checklist.
          </p>

          <div v-if="scopingLoading" class="empty-note">Updating market scope…</div>
          <div v-else-if="!marketScope.equipmentShortlist.length" class="empty-note">
            No equipment leads match the active filters. Reset a filter to see all verified leads.
          </div>

          <!-- Spacious Single-Column Comparison Cards -->
          <div v-else class="lead-stack">
            <article
              v-for="lead in marketScope.equipmentShortlist"
              :key="lead.id"
              class="lead-row"
              :class="{ pinned: pinnedIds.has(lead.id) }"
            >
              <div class="lead-header">
                <div class="lead-title-col">
                  <div class="lead-title-line">
                    <h3>{{ lead.supplier }}</h3>
                    <span class="score-badge">Fit {{ lead.matchScore }}/100</span>
                  </div>
                  <p class="lead-sub">{{ lead.model }} · {{ lead.category }} · Base: {{ lead.base }}</p>
                </div>
                <div class="lead-price-col">
                  <strong class="lead-price">{{ formatLeadPrice(lead.pricePhp) }}</strong>
                  <small>Checked {{ lead.checkedAt }}</small>
                </div>
              </div>

              <div v-if="lead.plainLanguageHelp" class="plain-help-box">
                <span class="micro-label">How this helps your business</span>
                <p>{{ lead.plainLanguageHelp }}</p>
              </div>

              <div class="rating-line" :class="lead.verifiedRating ? 'rated' : 'unrated'">
                <template v-if="lead.verifiedRating">
                  <span class="rating-score">DOST / Expert Rating: {{ lead.verifiedRating.rating }}/5</span>
                  <span>{{ lead.verifiedRating.verifiedBy }} ({{ lead.verifiedRating.roleLabel }}) — {{ lead.verifiedRating.note }}</span>
                </template>
                <span v-else>Unrated — pending DOST engineer verification</span>
              </div>

              <dl class="lead-specs-grid">
                <div>
                  <dt>Specs</dt>
                  <dd>{{ lead.specs }}</dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>{{ lead.delivery }}</dd>
                </div>
                <div>
                  <dt>Warranty &amp; support</dt>
                  <dd>{{ lead.warrantyAndSupport }}</dd>
                </div>
              </dl>

              <div class="lead-footer">
                <div class="lead-footer-left">
                  <label class="pin-toggle">
                    <input
                      type="checkbox"
                      :checked="pinnedIds.has(lead.id)"
                      :disabled="!pinnedIds.has(lead.id) && pinnedIds.size >= 3"
                      @change="togglePin(lead)"
                    />
                    <span>{{ pinnedIds.has(lead.id) ? 'Pinned for canvassing' : 'Pin for canvassing' }}</span>
                  </label>

                  <details v-if="lead.unknowns.length" class="confirm-drawer">
                    <summary>Needs written confirmation ({{ lead.unknowns.length }})</summary>
                    <ul>
                      <li v-for="u in lead.unknowns" :key="u">{{ u }}</li>
                    </ul>
                  </details>
                </div>

                <div class="source-links">
                  <a
                    v-for="(src, idx) in lead.sources.slice(0, 2)"
                    :key="src"
                    :href="src"
                    target="_blank"
                    rel="noopener"
                  >
                    Source {{ idx + 1 }} ↗
                  </a>
                </div>
              </div>
            </article>
          </div>

          <div v-if="isSetupInferred && existingApp && pinnedLeads.length" class="sync-row">
            <ion-button size="small" :disabled="savingShortlist" @click="syncShortlistToApp">
              {{ savingShortlist ? 'Saving canvassing shortlist…' : `Save ${pinnedLeads.length} pinned lead(s) to SETUP Application` }}
            </ion-button>
          </div>

          <!-- Visible Device Research Links & Pre-Purchase Vetting Checklist -->
          <div v-if="marketScope.researchBrief" class="device-research-panel" aria-labelledby="device-vetting-heading">
            <div class="device-vetting-head">
              <div>
                <h3 id="device-vetting-heading" class="sub-title">{{ marketScope.researchBrief.headline }}</h3>
                <p class="panel-sub">
                  Verify these 3 real-world requirements before finalizing quotes — DOST evaluates technical fit, while
                  after-sales repairs and warranties remain with the equipment supplier.
                </p>
              </div>
              <ion-button
                v-if="latest && isSetupInferred"
                size="small"
                fill="outline"
                :disabled="applying"
                @click="startOrViewApplication"
              >
                {{ applying ? 'Opening Form 001…' : 'Carry pinned devices to Form 001 Proposal' }}
              </ion-button>
            </div>

            <div class="vetting-trio">
              <div class="vetting-item">
                <span class="micro-label">1. Site power &amp; capacity</span>
                <p>Match rated kW, 220V/3-phase voltage, and actual batch throughput against your workshop before buying.</p>
              </div>
              <div class="vetting-item">
                <span class="micro-label">2. Supplier warranty &amp; repair</span>
                <p>DOST does not repair machines. Get written warranty duration, spare parts turnaround, and island service terms.</p>
              </div>
              <div class="vetting-item">
                <span class="micro-label">3. 3-year SETUP payback</span>
                <p>Confirm monthly output lift covers the 0% monthly PDC refund plus landed freight and equipment insurance.</p>
              </div>
            </div>

            <div v-if="marketScope.researchBrief.webResearchLinks.length" class="web-links-strip">
              <h4>Live web device research links</h4>
              <ul>
                <li v-for="lnk in marketScope.researchBrief.webResearchLinks" :key="lnk.url">
                  <a :href="lnk.url" target="_blank" rel="noopener">{{ lnk.label }} ↗</a>
                  <span> — {{ lnk.note }}</span>
                </li>
              </ul>
            </div>

            <details class="research-drawer">
              <summary class="research-summary">
                <div>
                  <strong>Business impact &amp; DOST SETUP Form 001 talking points</strong>
                  <small>Expand tailored highlights to include in your SETUP Project Proposal</small>
                </div>
                <span class="mp-pill">Proposal guide</span>
              </summary>

              <div class="research-body">
                <div class="two-col-lists">
                  <div class="list-card">
                    <h4>How this specific technology helps your business</h4>
                    <ul>
                      <li v-for="point in marketScope.researchBrief.howItHelpsBusiness" :key="point">{{ point }}</li>
                    </ul>
                  </div>
                  <div class="list-card">
                    <h4>What to highlight in your DOST SETUP Proposal</h4>
                    <ul>
                      <li v-for="pt in marketScope.researchBrief.proposalPoints" :key="pt">{{ pt }}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </details>
          </div>

          </template>
          <h2 v-else id="scoping-heading">Service resources</h2>

          <!-- Packaging and laboratory referrals -->
          <div v-if="marketScope.materialsShortlist?.length || marketScope.serviceReferrals.length" class="referrals-split">
            <div v-if="marketScope.materialsShortlist?.length" class="sub-block">
              <h3 class="sub-title">Packaging &amp; materials leads</h3>
              <article v-for="mat in marketScope.materialsShortlist" :key="mat.id" class="referral-row">
                <div class="referral-top">
                  <strong>{{ mat.supplier }} — {{ mat.model }}</strong>
                  <span class="mp-pill">Materials</span>
                </div>
                <p class="referral-meta">{{ mat.category }} · Base: {{ mat.base }} · Checked {{ mat.checkedAt }}</p>
                <p class="referral-copy">{{ mat.specs }} {{ mat.delivery }}</p>
              </article>
            </div>

            <div v-if="marketScope.serviceReferrals.length" class="sub-block">
              <h3 class="sub-title">Laboratory &amp; service referrals</h3>
              <article v-for="srv in marketScope.serviceReferrals" :key="srv.id" class="referral-row">
                <div class="referral-top">
                  <strong>{{ srv.supplier }} — {{ srv.model }}</strong>
                  <span class="mp-pill">Service referral</span>
                </div>
                <p class="referral-meta">{{ srv.category }} · Base: {{ srv.base }} · Checked {{ srv.checkedAt }}</p>
                <p class="referral-copy">{{ srv.specs }} {{ srv.delivery }}</p>
                <div class="source-links">
                  <a
                    v-for="(src, idx) in srv.sources.slice(0, 3)"
                    :key="src"
                    :href="src"
                    target="_blank"
                    rel="noopener"
                  >
                    Official reference {{ idx + 1 }} ↗
                  </a>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- Section 3: Estimated Business Impact & Indicative ROI (SETUP iFund pathway only) -->
        <section v-if="liveImpact && isSetupInferred" id="sec-impact" class="match-panel" aria-labelledby="impact-heading">
          <div class="panel-head">
            <div>
              <h2 id="impact-heading">Estimated business impact &amp; indicative ROI</h2>
              <p class="panel-sub">{{ liveImpact.estimatedOutputLiftRange }}</p>
            </div>
            <span
              class="mp-pill"
              :class="liveImpact.repaymentRisk === 'high' ? 'danger' : liveImpact.repaymentRisk === 'moderate' ? 'warn' : 'ok'"
            >
              {{ liveImpact.repaymentRisk }} repayment risk
            </span>
          </div>

          <div class="filter-bar">
            <label class="field-box">
              <span>Estimated equipment cost (₱)</span>
              <input v-model.number="roiInputs.cost" type="number" min="5000" max="5000000" step="5000" />
            </label>
            <label class="field-box">
              <span>Expected monthly savings / extra revenue (₱)</span>
              <input v-model.number="roiInputs.monthlyBenefit" type="number" min="500" max="1000000" step="500" />
            </label>
            <label class="field-box">
              <span>0% interest SETUP term</span>
              <select v-model.number="roiInputs.refundMonths">
                <option :value="36">3 Years (36 monthly PDCs)</option>
                <option :value="60">5 Years (60 monthly PDCs)</option>
              </select>
            </label>
          </div>

          <div class="kpi-trio">
            <div class="kpi-tile">
              <span class="micro-label">Monthly SETUP refund (0% interest)</span>
              <strong class="kpi-num">₱{{ liveImpact.monthlyRefund.toLocaleString('en-PH') }}/mo</strong>
              <small>After {{ liveImpact.graceMonths }}-month grace period</small>
            </div>
            <div class="kpi-tile">
              <span class="micro-label">Indicative payback period</span>
              <strong class="kpi-num">
                {{ liveImpact.indicativePaybackMonths ? `~${liveImpact.indicativePaybackMonths} months` : 'Enter monthly gain' }}
              </strong>
              <small>Based on ₱{{ liveImpact.monthlyBenefitAssumption.toLocaleString('en-PH') }}/mo gain/savings</small>
            </div>
            <div class="kpi-tile">
              <span class="micro-label">3-year indicative net cash flow</span>
              <strong class="kpi-num">
                {{ liveImpact.threeYearNetCashflow >= 0 ? '+' : '' }}₱{{ liveImpact.threeYearNetCashflow.toLocaleString('en-PH') }}
              </strong>
              <small>36-month projected gain minus equipment cost</small>
            </div>
          </div>
          <p class="caveat-line">{{ liveImpact.caveat }}</p>
        </section>

        <!-- Section 4: Historical DOST Beneficiary Reference Cases -->
        <section
          v-if="marketScope?.historicalCases?.length"
          id="sec-cases"
          class="match-panel"
          aria-labelledby="history-cases-heading"
        >
          <div class="panel-head">
            <div>
              <h2 id="history-cases-heading">Historical DOST beneficiary reference cases</h2>
              <p class="panel-sub">
                Proven MIMAROPA technology upgrading references matched to your business sector and technical domain.
              </p>
            </div>
            <span class="mp-pill">{{ marketScope.historicalCases.length }} matched cases</span>
          </div>

          <div class="cases-grid">
            <article v-for="hc in marketScope.historicalCases" :key="hc.id" class="case-card">
              <div class="case-head">
                <div>
                  <h3>{{ hc.title }}</h3>
                  <p class="referral-meta">{{ hc.province }} · {{ hc.setupPhase }} · {{ hc.programTrack }}</p>
                </div>
                <span class="mp-pill ok">{{ hc.businessSector }}</span>
              </div>
              <dl class="case-facts">
                <div>
                  <dt>Proven intervention</dt>
                  <dd>{{ hc.intervention }}</dd>
                </div>
                <div>
                  <dt>Observed outcome</dt>
                  <dd>{{ hc.observedOutcome }}</dd>
                </div>
              </dl>
              <p class="case-lesson"><strong>Key DOST lesson:</strong> {{ hc.keyLesson }}</p>
              <small class="case-source">{{ hc.sourceNote }}</small>
            </article>
          </div>
        </section>

        <!-- Section 5: Recommended Technologies -->
        <section v-if="sorted.length" id="sec-recommendations" class="recs-group" aria-label="Technology recommendations">
          <article v-for="r in sorted" :key="r.id" class="match-panel rec-card">
            <div class="rec-header">
              <div>
                <p class="match-meta">
                  <span :class="'priority-' + r.priority.toLowerCase()">{{ r.priority }} priority</span>
                  <span aria-hidden="true">·</span>
                  <span class="mp-metric">Fit {{ r.fitScore ?? '—' }}/100</span>
                  <span aria-hidden="true">·</span>
                  <span :class="'review-' + (r.reviewStatus ?? 'pending')">{{ reviewLabel(r.reviewStatus) }}</span>
                  <span v-if="r.dostProgram" class="program-tag">{{ r.dostProgram }}</span>
                </p>
                <h2 class="rec-title">{{ r.title }}</h2>
                <p class="rec-sub">{{ r.category }} · {{ r.estimatedCost }}</p>
              </div>
            </div>

            <p class="rec-desc">{{ r.description }}</p>

            <div class="plain-help-box">
              <span class="micro-label">How this specifically helps your business</span>
              <p>{{ plainHelpForRecommendation(r) }}</p>
            </div>

            <div v-if="r.setupEstimate" class="ifund-bar">
              <div>
                <span class="micro-label">SETUP iFund Estimate</span>
                <p class="ifund-metrics">
                  Est. <b>₱{{ r.setupEstimate.monthlyRefund36.toLocaleString('en-PH') }}/mo</b> × {{ r.setupEstimate.termMonths }} mos
                  (0% interest · {{ r.setupEstimate.graceMonths }}-mo grace · {{ r.setupEstimate.approvalTier }} tier)
                </p>
                <small>{{ r.setupEstimate.riskNote }}</small>
              </div>
              <span
                class="mp-pill"
                :class="r.setupEstimate.repaymentRisk === 'high' ? 'danger' : r.setupEstimate.repaymentRisk === 'moderate' ? 'warn' : 'ok'"
              >
                {{ r.setupEstimate.repaymentRisk }} repayment risk
              </span>
            </div>

            <div class="two-col-lists">
              <div class="list-card">
                <h3 class="list-heading">Why it fits</h3>
                <ul>
                  <li v-for="x in r.reasons" :key="x">{{ x }}</li>
                </ul>
              </div>
              <div class="list-card">
                <h3 class="list-heading">Potential benefits</h3>
                <ul>
                  <li v-for="x in r.benefits" :key="x">{{ x }}</li>
                </ul>
              </div>
            </div>

            <details v-if="r.feasibility" class="verify-drawer">
              <summary>
                <span>What to verify before purchase</span>
                <span v-if="r.feasibility.warnings.length" class="mp-pill warn">
                  {{ r.feasibility.warnings.length }} caution(s)
                </span>
              </summary>
              <dl class="verify-grid">
                <div><dt>Budget</dt><dd>{{ budgetText[r.feasibility.budget] }}</dd></div>
                <div><dt>Infrastructure</dt><dd>{{ r.feasibility.infrastructure }}</dd></div>
                <div><dt>Skills</dt><dd>{{ r.feasibility.skills }}</dd></div>
                <div><dt>Maintenance</dt><dd>{{ r.feasibility.maintenance }}</dd></div>
              </dl>
              <ul v-if="r.feasibility.warnings.length" class="caution-list">
                <li v-for="w in r.feasibility.warnings" :key="w"><strong>Caution:</strong> {{ w }}</li>
              </ul>
            </details>

            <div class="rec-foot">
              <p class="next-line"><b>Next step:</b> Check requirements with a qualified expert before making a purchase.</p>
              <p v-if="r.reviewNote" class="dost-note"><b>DOST note:</b> {{ r.reviewNote }}</p>
            </div>
          </article>
        </section>

        <!-- Development Pathway -->
        <section v-if="pathway.length" class="match-panel" aria-labelledby="pathway-heading">
          <div class="panel-head">
            <div>
              <h2 id="pathway-heading">Your development pathway</h2>
              <p class="panel-sub">Indicative sequence and timeline · about {{ totalWeeks }} weeks in total</p>
            </div>
          </div>
          <ol class="pathway-list">
            <li v-for="(s, i) in pathway" :key="i">
              <span class="week-pill">Wk {{ s.startWeek }}–{{ s.endWeek }}</span>
              <div class="pathway-body">
                <strong>{{ s.title }}</strong>
                <small>{{ s.phaseLabel }}</small>
                <p>{{ s.detail }}</p>
              </div>
            </li>
          </ol>
        </section>

        <section v-if="!initialLoading && !loading && !error && !recommendations.length" class="match-panel empty-state-card">
          <p>{{ latest ? 'Generate matches using your latest assessment.' : 'Submit an assessment to see your technology matches.' }}</p>
          <ion-button v-if="!latest" fill="outline" router-link="/msme/assessment">Start assessment</ion-button>
        </section>

        <footer class="bottom-nav">
          <ion-button fill="outline" router-link="/directory">Find an expert or support program</ion-button>
        </footer>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonPage, onIonViewWillEnter } from '@ionic/vue';
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import AssessmentFacts from '@/components/AssessmentFacts.vue';
import WorkspaceHeader from '@/components/WorkspaceHeader.vue';
import WorkspaceSkeleton from '@/components/WorkspaceSkeleton.vue';
import { SERVICE_TRACKS, applicationTrack, inferServiceTrack, selectedServiceTracks } from '@/services/dostWorkflow';
import { TECHNICAL_DOMAINS, estimateBusinessImpact, formatLeadPrice } from '@/services/marketScoping';
import { buildPathway, recommendationMatchesAssistance } from '@/services/matchingEngine';
import {
  asError,
  createSetupApplication,
  fetchMarketScope,
  generateTechnologyMatches,
  getBusinessProfile,
  getMyApplications,
  getMyAssessments,
  getMyRecommendations,
  saveApplicationShortlist
} from '@/services/workspaceService';
import type {
  AssessmentRecord,
  MarketScopeFilters,
  MarketScopeResult,
  ReviewStatus,
  ScopedSupplierMatch,
  ServiceTrack,
  SetupApplication,
  TechnicalClassification,
  TechnologyRecommendation
} from '@/types/workspace';

const router = useRouter();
const latest = ref<AssessmentRecord | null>(null);
const recommendations = ref<TechnologyRecommendation[]>([]);
const applications = ref<SetupApplication[]>([]);
const marketScope = ref<MarketScopeResult | null>(null);
const pinnedLeads = ref<ScopedSupplierMatch[]>([]);
const loading = ref(false);
const scopingLoading = ref(false);
const savingShortlist = ref(false);
const applying = ref(false);
const initialLoading = ref(true);
const error = ref('');
const shortlistMsg = ref('');

const scopeFilters = reactive<MarketScopeFilters>({
  query: '',
  domain: 'all',
  pricingFilter: 'all',
  coverageFilter: 'all'
});

const devicePresets = [
  'Cabinet food dryer',
  'Edge banding machine',
  'Vacuum sealer',
  'CO2 signage laser',
  'POS hardware'
];

const roiInputs = reactive({
  cost: 85_000,
  monthlyBenefit: 5_000,
  refundMonths: 36 as 36 | 60
});

const liveImpact = computed(() => {
  if (!marketScope.value) return null;
  return estimateBusinessImpact({
    requestedAmount: roiInputs.cost,
    monthlyBenefitPhp: roiInputs.monthlyBenefit,
    refundMonths: roiInputs.refundMonths,
    counterpartReady: latest.value?.answers.guided?.counterpartEquityReady,
    primaryDomain: marketScope.value.classification.primaryDomain
  });
});

const domainFilterOptions = TECHNICAL_DOMAINS.filter((d) => d !== 'Needs classification');

const selectedNeeds = computed(() => latest.value?.answers.guided?.assistanceTypes ?? []);
const requestTracks = computed(() => selectedServiceTracks(selectedNeeds.value));
const chosenTrack = ref<ServiceTrack>('setup-ifund');
const isSetupInferred = computed(() => !requestTracks.value.length || requestTracks.value.includes('setup-ifund'));
const hasScopingSection = computed(() => Boolean(marketScope.value && (
  isSetupInferred.value || marketScope.value.materialsShortlist?.length || marketScope.value.serviceReferrals.length
)));
const selectedApp = computed(() =>
  applications.value.find((app) => app.assessmentId === latest.value?.id && applicationTrack(app) === chosenTrack.value)
);

const existingApp = computed(() =>
  latest.value?.id
    ? applications.value.find(
        (app) => app.assessmentId === latest.value!.id && applicationTrack(app) === 'setup-ifund'
      ) ?? null
    : null
);

const primaryCtaLabel = computed(() => {
  if (applying.value) return 'Preparing request…';
  if (chosenTrack.value === 'setup-ifund') {
    return selectedApp.value ? 'View SETUP Application' : 'Start DOST SETUP Application';
  }
  const label = SERVICE_TRACKS[chosenTrack.value].label;
  return selectedApp.value ? `View ${label} Request` : `Start DOST ${label} Request`;
});

const isNonEquipmentTrack = computed(() => {
  if (!isSetupInferred.value) return true;
  const iv = marketScope.value?.classification.interventionType;
  return Boolean(iv && iv !== 'Equipment or process upgrade');
});

const pinnedIds = computed(() => new Set(pinnedLeads.value.map((item) => item.id)));

const budgetLabels: Record<string, string> = { low: 'Below ₱10,000', medium: '₱10,000–₱50,000', high: 'Above ₱50,000' };
const budgetText = {
  within: 'Within your stated budget.',
  stretch: 'Slightly above your stated budget; consider phasing.',
  beyond: 'Beyond your stated budget; explore support or financing first.',
  unknown: 'Budget not determined; confirm costs first.'
};

const reviewLabel = (s?: ReviewStatus) =>
  s === 'approved' ? 'Approved by DOST' : s === 'rejected' ? 'Not recommended by DOST' : 'Pending DOST review';

function plainHelpForRecommendation(r: TechnologyRecommendation): string {
  const g = latest.value?.answers.guided;
  const prod = g?.product?.trim() || latest.value?.businessName || 'your business';
  const bottleneck = g?.bottleneck?.trim();
  const titleKey = `${r.techId || ''} ${r.title} ${r.category}`.toLowerCase();

  if (/(patent|trademark|utility model|intellectual property|tapi)/i.test(titleKey)) {
    return 'Get help identifying the right type of IP protection, searching for existing work, and preparing a referral to DOST-TAPI or IPOPHL.';
  }
  if (/(food safety|cgmp|haccp|training)/i.test(titleKey)) {
    return `For ${prod}: trains you and your team on clean, standardized production routines so you pass FDA-LTO and LGU inspections confidently and avoid spoiled or rejected batches.`;
  }
  if (/(mpex|cape|consult)/i.test(titleKey)) {
    return `For ${prod}: brings a DOST technical specialist to walk through your actual workflow and fix bottlenecks, layout delays, or high reject rates before you spend money on new machines.`;
  }
  if (/(onestore|online|e-commerce|ecommerce|marketing|business page)/i.test(titleKey)) {
    return `For ${prod}: connects your products to buyers outside your town — including DOST’s oneStore.ph online platform and regional kiosks — so more customers can discover and order from you.`;
  }
  if (/(dry|dryer|dehydrat)/i.test(titleKey)) {
    return `For ${prod}: instead of waiting on sunny weather and losing batches to moisture, enclosed controlled drying gives you uniform batches every day — fewer rejects, faster turnover, and steadier deliveries to buyers.`;
  }
  if (/(vacuum|seal|packag)/i.test(titleKey)) {
    return `For ${prod}: tight air-free sealing keeps moisture out so your packs stay fresh much longer, letting you sell beyond walk-in buyers to retail stores and nearby provinces.`;
  }
  if (/(edge band|wood|furniture|carpentry)/i.test(titleKey)) {
    return `For ${prod}: automates clean edge finishing so your crew spends less time on manual gluing and sanding, delivering cleaner cabinets and taking on more client projects each month.`;
  }
  if (/(laser|signage|cnc|cut)/i.test(titleKey)) {
    return `For ${prod}: turns slow manual cutting into fast, precise machine cuts with cleaner edges and less wasted material — helping you finish custom orders faster.`;
  }
  if (/(inventory)/i.test(titleKey)) {
    return `For ${prod}: lets you see at a glance what raw materials and finished goods are left without flipping through notebooks, so you stop running out of stock or over-buying ingredients.`;
  }
  if (/(bookkeep|account|finance)/i.test(titleKey)) {
    return `For ${prod}: tracks daily sales and expenses automatically so you always know your real profit and have clean financial summaries ready when applying for DOST SETUP or bank support.`;
  }
  if (/(pos|point of sale|checkout)/i.test(titleKey)) {
    return `For ${prod}: speeds up customer checkout, prints clean receipts, and updates your stock count on every sale — cutting cashier errors and end-of-day tallying time.`;
  }
  if (/(online|e-commerce|ecommerce|marketing|business page)/i.test(titleKey)) {
    return `For ${prod}: makes it easy for new customers and bulk buyers outside your immediate neighborhood to find your products, message you, and place repeat orders.`;
  }
  if (/(digital skills|training|readiness)/i.test(titleKey)) {
    return `For ${prod}: builds your team’s hands-on comfort with simple digital tools first, so any new equipment or software you adopt later actually gets used smoothly every day.`;
  }
  if (/(lab|quality|food safety|testing)/i.test(titleKey)) {
    return `For ${prod}: gives you verified safety and shelf-life data so stores, hotels, and FDA inspectors can approve your products with confidence.`;
  }
  if (bottleneck) {
    return `For ${prod}: directly tackles your main day-to-day problem ("${bottleneck}") by making this part of your operation faster, more consistent, and easier for staff to repeat reliably.`;
  }
  return `For ${prod}: upgrades your daily ${r.category.toLowerCase()} workflow to reduce manual rework, cut waste, and help your business handle more customer orders reliably.`;
}

const classificationStatusLabel = (status: TechnicalClassification['status']) =>
  status === 'staff-overridden'
    ? 'Staff-confirmed'
    : status === 'needs-classification'
      ? 'Needs classification'
      : 'Classified';

const sorted = computed(() =>
  [...recommendations.value].sort((a, b) => (b.fitScore ?? 0) - (a.fitScore ?? 0))
);
const pathway = computed(() =>
  buildPathway(sorted.value.filter((r) => r.phase && r.weeks).map((r) => ({ ...r, reviewStatus: r.reviewStatus ?? 'pending' })))
);
const totalWeeks = computed(() => pathway.value.at(-1)?.endWeek ?? 0);

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function applyDevicePreset(preset: string) {
  scopeFilters.query = preset;
  void refreshMarketScope();
}

function clearDeviceQuery() {
  scopeFilters.query = '';
  void refreshMarketScope();
}

function togglePin(lead: ScopedSupplierMatch) {
  if (lead.kind !== 'equipment') return;
  shortlistMsg.value = '';
  const exists = pinnedLeads.value.some((item) => item.id === lead.id);
  if (exists) {
    pinnedLeads.value = pinnedLeads.value.filter((item) => item.id !== lead.id);
    return;
  }
  if (pinnedLeads.value.length >= 3) return;
  pinnedLeads.value = [...pinnedLeads.value, lead];
}

async function refreshMarketScope(): Promise<void> {
  if (!latest.value?.id) return;
  scopingLoading.value = true;
  try {
    marketScope.value = await fetchMarketScope({
      assessmentId: latest.value.id,
      filters: { ...scopeFilters }
    });
    if (marketScope.value.impactEstimate) {
      roiInputs.cost = marketScope.value.impactEstimate.requestedAmount;
      roiInputs.monthlyBenefit = marketScope.value.impactEstimate.monthlyBenefitAssumption;
    }
  } catch {
    // Non-fatal: keep existing recommendations visible even if market scope fails
  } finally {
    scopingLoading.value = false;
  }
}

async function syncShortlistToApp(): Promise<void> {
  if (!existingApp.value || savingShortlist.value) return;
  savingShortlist.value = true;
  shortlistMsg.value = '';
  error.value = '';
  try {
    const updated = await saveApplicationShortlist(existingApp.value.id, pinnedLeads.value);
    applications.value = applications.value.map((a) => (a.id === updated.id ? updated : a));
    shortlistMsg.value = `Saved ${pinnedLeads.value.length} canvassing lead(s) to your SETUP Application.`;
  } catch (e) {
    error.value = asError(e);
  } finally {
    savingShortlist.value = false;
  }
}

async function loadMatches(): Promise<void> {
  initialLoading.value = true;
  error.value = '';
  shortlistMsg.value = '';
  try {
    const [a, r, apps] = await Promise.all([getMyAssessments(), getMyRecommendations(), getMyApplications()]);
    latest.value = a[0] || null;
    chosenTrack.value = inferServiceTrack(selectedNeeds.value);
    marketScope.value = null;
    pinnedLeads.value = [];
    applications.value = apps;
    const assessmentId = latest.value?.id;
    recommendations.value = assessmentId ? r.filter((item) => item.assessmentId === assessmentId && recommendationMatchesAssistance(item.techId, selectedNeeds.value)) : r;
    const linked = existingApp.value;
    if (linked?.canvassingShortlist?.length) {
      pinnedLeads.value = [...linked.canvassingShortlist];
    }
    if (latest.value && !recommendations.value.length) await generate();
    if (latest.value?.id) await refreshMarketScope();
  } catch (e) {
    error.value = asError(e);
  } finally {
    initialLoading.value = false;
  }
}

onIonViewWillEnter(loadMatches);

async function startOrViewApplication() {
  if (!latest.value?.id || applying.value) return;
  const track = chosenTrack.value;
  const funding = track === 'setup-ifund';
  const dest = '/msme/setup-application?track=' + encodeURIComponent(track);
  if (selectedApp.value) {
    if (funding && pinnedLeads.value.length) {
      await syncShortlistToApp();
    }
    await router.push(dest);
    return;
  }
  applying.value = true;
  error.value = '';
  try {
    const requestedAmount = funding
      ? recommendations.value
          .filter((r) => r.costMin >= 8000 && r.reviewStatus !== 'rejected' && recommendationMatchesAssistance(r.techId, selectedNeeds.value.length ? ['equipment'] : []))
          .reduce((sum, r) => sum + r.costMax, 0)
      : 0;
    const created = await createSetupApplication({
      assessmentId: latest.value.id,
      serviceTrack: track,
      ...(funding && requestedAmount > 0 ? { requestedAmount } : {})
    });
    if (funding && pinnedLeads.value.length) {
      await saveApplicationShortlist(created.id, pinnedLeads.value);
    }
    await router.push(dest);
  } catch (e) {
    error.value = asError(e);
  } finally {
    applying.value = false;
  }
}

async function generate() {
  if (!latest.value || loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    const profile = await getBusinessProfile();
    recommendations.value = await generateTechnologyMatches(
      latest.value.id!, latest.value.answers, profile?.industry ?? latest.value.industry ?? ''
    );
    await refreshMarketScope();
  } catch (e) {
    error.value = asError(e);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.matches-shell {
  max-width: 1040px;
  margin: 16px auto 72px;
  display: grid;
  gap: 24px;
}

.matches-hero {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 24px;
  padding-bottom: 4px;
}

.hero-copy {
  max-width: 64ch;
  display: grid;
  gap: 8px;
}

.hero-copy h1 {
  margin: 0;
  font-size: clamp(1.55rem, 3vw, 2.05rem);
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--mp-ink);
}

.hero-copy p {
  margin: 0;
  font-size: 0.96rem;
  line-height: 1.6;
  color: var(--mp-muted);
}

.request-track-picker { display: grid; gap: 4px; font-size: var(--mp-text-sm); }
.request-track-picker select { width: 100%; min-height: 44px; padding: 6px 10px; border: 1px solid var(--mp-border); border-radius: var(--mp-radius-md); background: var(--mp-surface); color: var(--mp-ink); font: inherit; }

.hero-actions {
  flex: none;
}

.utility-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: var(--mp-radius-lg);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass);
  backdrop-filter: var(--mp-blur);
  -webkit-backdrop-filter: var(--mp-blur);
}

.section-jumps {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.jump-pill {
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.jump-pill:hover {
  border-color: var(--mp-accent);
  color: var(--mp-accent);
  background: var(--mp-accent-soft);
}

.utility-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.util-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--mp-accent);
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.util-btn:hover:not(:disabled) {
  text-decoration: underline;
}

.util-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.shortlist-status {
  margin: 0;
  padding: 12px 16px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-ok-bg);
  color: var(--mp-ok-ink);
  font-size: 0.9rem;
  font-weight: 600;
}

/* Unified spacious frosted white section surface */
.match-panel {
  padding: 24px 28px;
  border-radius: var(--mp-radius-lg);
  border: 1px solid var(--mp-border);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 28px rgba(10, 29, 68, 0.06);
  display: grid;
  gap: 20px;
  min-width: 0;
}

@media (max-width: 640px) {
  .match-panel {
    padding: 18px 16px;
    gap: 16px;
  }
}

.assessment-details {
  padding: 16px 22px;
  gap: 0;
}

.assessment-details summary {
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.details-body {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--mp-border);
}

.panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--mp-border);
}

.panel-head h2 {
  margin: 0;
  font-size: 1.22rem;
  line-height: 1.25;
  letter-spacing: -0.015em;
  color: var(--mp-ink);
}

.panel-sub {
  margin: 6px 0 0;
  max-width: 68ch;
  font-size: 0.9rem;
  line-height: 1.58;
  color: var(--mp-muted);
}

.badge-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.micro-label {
  display: block;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--mp-muted);
}

/* Section 1: Classification 2x2 Summary */
.summary-quad {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 720px) {
  .summary-quad {
    grid-template-columns: 1fr;
  }
}

.quad-item {
  padding: 14px 16px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 5px;
  align-content: start;
}

.quad-item strong {
  font-size: 0.98rem;
  line-height: 1.4;
  color: var(--mp-ink);
}

.quad-item small {
  font-size: 0.84rem;
  line-height: 1.48;
  color: var(--mp-muted);
}

.sub-block {
  display: grid;
  gap: 12px;
}

.sub-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.program-rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.program-rows li {
  display: grid;
  grid-template-columns: minmax(150px, 210px) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
  padding: 12px 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
}

@media (max-width: 680px) {
  .program-rows li {
    grid-template-columns: 1fr;
    gap: 6px;
  }
}

.prog-name {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--mp-accent);
}

.prog-desc p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--mp-ink);
}

.prog-desc small {
  display: block;
  margin-top: 3px;
  font-size: 0.8rem;
  color: var(--mp-muted);
}

.quiet-details summary {
  cursor: pointer;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--mp-accent);
}

.quiet-details ul {
  margin: 10px 0 0 18px;
  padding: 0;
  display: grid;
  gap: 5px;
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--mp-muted);
}

/* Filter Bar & Device Research Box */
.device-search-box {
  padding: 16px 18px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  display: grid;
  gap: 10px;
}

.device-search-head {
  display: grid;
  gap: 3px;
}

.device-search-head strong {
  font-size: 0.94rem;
  color: var(--mp-ink);
}

.device-search-head span {
  font-size: 0.84rem;
  color: var(--mp-muted);
  line-height: 1.45;
}

.device-search-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.device-search-row input {
  flex: 1 1 260px;
  min-height: 44px;
  padding: 8px 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: 0.9rem;
}

.search-go-btn {
  min-height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: var(--mp-radius-md);
  background: var(--mp-accent);
  color: #ffffff;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
}

.search-go-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.search-clear-btn {
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
}

.preset-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preset-chip {
  min-height: 30px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), color 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.preset-chip:hover,
.preset-chip.active {
  border-color: var(--mp-accent);
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
}

.device-research-panel {
  padding-top: 16px;
  border-top: 1px solid var(--mp-border);
  display: grid;
  gap: 14px;
}

.device-vetting-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.vetting-trio {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 780px) {
  .vetting-trio {
    grid-template-columns: 1fr;
  }
}

.vetting-item {
  padding: 14px 16px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 6px;
  align-content: start;
}

.vetting-item p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--mp-ink);
}

.plain-help-box {
  padding: 12px 15px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-glass-tint);
  border: 1px solid rgba(15, 76, 173, 0.22);
  border-left: 4px solid var(--mp-accent);
  display: grid;
  gap: 4px;
}

.plain-help-box p {
  margin: 0;
  font-size: 0.94rem;
  line-height: 1.55;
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

.filter-bar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 720px) {
  .filter-bar {
    grid-template-columns: 1fr;
  }
}

.field-box {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.field-box span {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.field-box select,
.field-box input {
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  color: var(--mp-ink);
  font: inherit;
  font-size: 0.9rem;
}

.info-banner {
  margin: 0;
  padding: 12px 16px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-accent-soft);
  color: var(--mp-ink);
  font-size: 0.88rem;
  line-height: 1.5;
}

.empty-note {
  padding: 18px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  color: var(--mp-muted);
  font-size: 0.9rem;
}

/* Section 2: Clean Full-Width Supplier Comparison Rows */
.lead-stack {
  display: grid;
  gap: 16px;
}

.lead-row {
  padding: 20px 22px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  display: grid;
  gap: 14px;
  transition: border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.lead-row.pinned {
  border-color: var(--mp-accent);
  background: var(--mp-glass-tint);
}

@media (max-width: 640px) {
  .lead-row {
    padding: 16px;
  }
}

.lead-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px 18px;
}

.lead-title-col {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.lead-title-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.lead-title-line h3 {
  margin: 0;
  font-size: 1.06rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.score-badge {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
  font-size: 0.78rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.lead-sub {
  margin: 0;
  font-size: 0.86rem;
  color: var(--mp-muted);
}

.lead-price-col {
  text-align: right;
  display: grid;
  gap: 2px;
  flex: none;
}

@media (max-width: 640px) {
  .lead-price-col {
    text-align: left;
  }
}

.lead-price {
  font-size: 1.05rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--mp-ink);
}

.lead-price-col small {
  font-size: 0.78rem;
  color: var(--mp-muted);
}

.rating-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--mp-radius-sm);
  font-size: 0.84rem;
  line-height: 1.45;
}

.rating-line.rated {
  background: var(--mp-ok-bg);
  color: var(--mp-ok-ink);
}

.rating-line.unrated {
  background: var(--mp-surface-subtle);
  color: var(--mp-muted);
}

.rating-score {
  font-weight: 700;
}

.lead-specs-grid {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 20px;
  padding-top: 4px;
}

@media (max-width: 780px) {
  .lead-specs-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}

.lead-specs-grid dt {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--mp-muted);
}

.lead-specs-grid dd {
  margin: 4px 0 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--mp-ink);
}

.lead-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--mp-border);
}

.lead-footer-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
}

.pin-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--mp-ink);
  cursor: pointer;
}

.pin-toggle input {
  width: 18px;
  height: 18px;
  accent-color: var(--mp-accent);
}

.confirm-drawer summary {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--mp-warn-bg);
  color: var(--mp-warn-ink);
  font-size: 0.8rem;
  font-weight: 700;
}

.confirm-drawer ul {
  margin: 8px 0 0 18px;
  padding: 0;
  display: grid;
  gap: 4px;
  font-size: 0.84rem;
  line-height: 1.48;
  color: var(--mp-warn-ink);
}

.source-links {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

.source-links a {
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--mp-accent);
  text-decoration: none;
}

.source-links a:hover {
  text-decoration: underline;
}

.sync-row {
  display: flex;
  justify-content: flex-end;
}

/* Collapsible Research & Proposal Guide */
.research-drawer {
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-glass-border);
  background: var(--mp-glass-tint);
  padding: 16px 18px;
}

.research-summary {
  cursor: pointer;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.research-summary strong {
  display: block;
  font-size: 0.96rem;
  color: var(--mp-ink);
}

.research-summary small {
  display: block;
  margin-top: 2px;
  font-size: 0.84rem;
  color: var(--mp-muted);
}

.research-body {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--mp-glass-border);
  display: grid;
  gap: 16px;
}

.two-col-lists {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 720px) {
  .two-col-lists {
    grid-template-columns: 1fr;
  }
}

.list-card {
  padding: 16px 18px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 8px;
  align-content: start;
}

.list-card h4,
.list-heading {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.list-card ul {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 6px;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--mp-ink);
}

.web-links-strip {
  padding: 14px 16px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 8px;
}

.web-links-strip h4 {
  margin: 0;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.web-links-strip ul {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 6px;
  font-size: 0.86rem;
  line-height: 1.5;
}

.web-links-strip a {
  color: var(--mp-accent);
  font-weight: 700;
  text-decoration: none;
}

.web-links-strip a:hover {
  text-decoration: underline;
}

.web-links-strip span {
  color: var(--mp-muted);
}

/* Materials & Lab Referrals */
.referrals-split {
  padding-top: 16px;
  border-top: 1px solid var(--mp-border);
  display: grid;
  gap: 18px;
}

.referral-row {
  padding: 16px 18px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 6px;
}

.referral-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.referral-top strong {
  font-size: 0.96rem;
  color: var(--mp-ink);
}

.referral-meta {
  margin: 0;
  font-size: 0.82rem;
  color: var(--mp-muted);
}

.referral-copy {
  margin: 2px 0 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--mp-ink);
}

/* Section 3: Impact & ROI KPIs */
.kpi-trio {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

@media (max-width: 720px) {
  .kpi-trio {
    grid-template-columns: 1fr;
  }
}

.kpi-tile {
  padding: 18px 20px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-surface-subtle);
  border: 1px solid var(--mp-border);
  display: grid;
  gap: 6px;
}

.kpi-num {
  font-size: 1.4rem;
  line-height: 1.2;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--mp-ink);
}

.kpi-tile small {
  font-size: 0.82rem;
  color: var(--mp-muted);
  line-height: 1.45;
}

.caveat-line {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.55;
  color: var(--mp-muted);
}

/* Section 4: Historical DOST Cases */
.cases-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

@media (max-width: 780px) {
  .cases-grid {
    grid-template-columns: 1fr;
  }
}

.case-card {
  padding: 18px 20px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface);
  display: grid;
  gap: 12px;
  align-content: start;
}

.case-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.case-head h3 {
  margin: 0 0 3px;
  font-size: 1rem;
  color: var(--mp-ink);
}

.case-facts {
  margin: 0;
  display: grid;
  gap: 8px;
}

.case-facts dt {
  font-size: 0.74rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--mp-muted);
}

.case-facts dd {
  margin: 2px 0 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: var(--mp-ink);
}

.case-lesson {
  margin: 0;
  padding: 10px 12px;
  border-left: 3px solid var(--mp-accent);
  border-radius: var(--mp-radius-sm);
  background: var(--mp-accent-soft);
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--mp-ink);
}

.case-source {
  font-size: 0.78rem;
  color: var(--mp-muted);
}

/* Section 5: Technology Recommendation Cards */
.recs-group {
  display: grid;
  gap: 20px;
}

.match-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0 0 8px;
  font-size: 0.84rem;
  font-weight: 700;
  color: var(--mp-muted);
  font-variant-numeric: tabular-nums;
}

.priority-high { color: var(--mp-danger-ink); }
.priority-medium { color: var(--mp-warn-ink); }
.priority-low { color: var(--mp-ok-ink); }
.review-approved { color: var(--mp-ok-ink); }
.review-rejected { color: var(--mp-danger-ink); }
.review-pending { color: var(--mp-accent); }

.program-tag {
  color: var(--mp-ink);
  background: var(--mp-accent-soft);
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 0.78rem;
}

.rec-title {
  margin: 0;
  font-size: 1.3rem;
  line-height: 1.25;
  color: var(--mp-ink);
}

.rec-sub {
  margin: 4px 0 0;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--mp-muted);
}

.rec-desc {
  margin: 0;
  max-width: 68ch;
  font-size: 0.95rem;
  line-height: 1.62;
  color: var(--mp-ink);
}

.ifund-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-radius: var(--mp-radius-md);
  background: var(--mp-glass-tint);
  border: 1px solid var(--mp-glass-border);
}

.ifund-metrics {
  margin: 4px 0 2px;
  font-size: 0.94rem;
  color: var(--mp-ink);
}

.ifund-bar small {
  font-size: 0.82rem;
  color: var(--mp-muted);
}

.verify-drawer {
  padding: 14px 16px;
  border-radius: var(--mp-radius-md);
  border: 1px solid var(--mp-border);
  background: var(--mp-surface-subtle);
}

.verify-drawer summary {
  cursor: pointer;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--mp-ink);
}

.verify-grid {
  margin: 12px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--mp-border);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 18px;
}

@media (max-width: 680px) {
  .verify-grid {
    grid-template-columns: 1fr;
  }
}

.verify-grid dt {
  font-size: 0.74rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--mp-muted);
}

.verify-grid dd {
  margin: 3px 0 0;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--mp-ink);
}

.caution-list {
  list-style: none;
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: var(--mp-radius-sm);
  background: var(--mp-warn-bg);
  color: var(--mp-warn-ink);
  font-size: 0.86rem;
  display: grid;
  gap: 4px;
}

.rec-foot {
  display: grid;
  gap: 8px;
}

.next-line {
  margin: 0;
  padding: 12px 14px;
  background: var(--mp-surface-subtle);
  border-left: 3px solid var(--mp-accent);
  border-radius: var(--mp-radius-sm);
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--mp-ink);
}

.dost-note {
  margin: 0;
  padding: 12px 14px;
  background: var(--mp-accent-soft);
  border-radius: var(--mp-radius-md);
  font-size: 0.9rem;
  color: var(--mp-ink);
}

/* Development Pathway */
.pathway-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
}

.pathway-list li {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 14px 0;
  border-top: 1px solid var(--mp-border);
}

.pathway-list li:first-child {
  border-top: 0;
  padding-top: 0;
}

.week-pill {
  flex: none;
  min-width: 84px;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--mp-accent-soft);
  color: var(--mp-accent);
  font-size: 0.8rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.pathway-body strong {
  display: block;
  font-size: 0.96rem;
  color: var(--mp-ink);
}

.pathway-body small {
  display: block;
  margin-top: 2px;
  font-size: 0.82rem;
  color: var(--mp-muted);
}

.pathway-body p {
  margin: 6px 0 0;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--mp-muted);
}

.empty-state-card {
  text-align: center;
  justify-items: center;
}

.bottom-nav {
  display: flex;
  justify-content: flex-start;
}

@media (prefers-reduced-motion: reduce) {
  .jump-pill,
  .lead-row {
    transition: none;
  }
}
</style>
