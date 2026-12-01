# MatchPath AI — Agent & Team Handoff Guide

**Project:** MatchPath AI (`AIC-R4B-003`, Team Mix N’ Match, Mindoro State University)<br>
**Target Partner / Context:** DOST-MIMAROPA / PSTO-Romblon (DICT AI Innovation Challenge)<br>
**Repo Path:** `C:\Users\paulo\Documents\Dost-techassist-ai`<br>
**Git Remote:** `https://github.com/ken24-Stack/Dost-techassist-ai.git` (`master`)<br>
**Last Updated:** 2026-12-01

---

## 1. Quick Start & Environment

- **Stack:** Vue 3 + Ionic 9 + Vite 8 + TypeScript 5.9 + self-contained **Node 24 local REST API & JSON database** (completely migrated off Firebase; data persists in `.local-data/matchpath-db.json` and uploaded proof files in `.local-data/uploads/`).
- **Fonts:** `@fontsource-variable/inter` and `@fontsource-variable/space-grotesk` (teammates pulling updates MUST run `npm install` before `npm run dev`).
- **Optional DeepSeek AI Key:** Create `.env.local` in project root:
  ```env
  DEEPSEEK_API_KEY=your_key_here
  DEEPSEEK_MODEL=deepseek-flash
  ```
  *Every AI feature (Technical Assistant, Assessment Follow-Ups, SETUP Proposal Coach/Builder, DOST RTEC Pre-Screening, and DOST Decision Chatbot) automatically falls back to a deterministic rules engine when `DEEPSEEK_API_KEY` is absent or offline.*

### Essential Commands (Windows PowerShell)
```powershell
npm install
npm run dev                        # Starts Vite + mounted local API middleware on http://localhost:5173
npm run db:reset                   # Deletes .local-data/matchpath-db.json so fresh seed data loads on next start
npm run eslint                     # ESLint (--max-warnings 0)
npm run typecheck:e2e              # TypeScript check for Playwright E2E
npm run test:unit                  # Vitest unit & API suite (8 files, 44 tests)
npm run build                      # vue-tsc && tsc -p tsconfig.node.json && vite build
$env:PLAYWRIGHT_CHANNEL="msedge"; npm run test:e2e -- --workers=2   # 15 Playwright E2E tests
```
*Note: PowerShell 5.1 does not support `&&`; chain with `;` and `if ($LASTEXITCODE -eq 0)`. On Windows `git push`, if needed use `git -c credential.helper= -c "credential.helper=!gh auth git-credential" push`.*

### Seeded Demo Accounts (Password: `DemoUser#2026`)
| Role | Email | Notes |
| :--- | :--- | :--- |
| **Admin** | `admin.demo@matchpath.test` | Full staff dashboard + User Management + SETUP Approvals |
| **DOST Personnel** | `dost.demo@matchpath.test` | `Jose Reyes` (PSTO-Romblon), SETUP Approvals + AI Pre-Screening |
| **Technical Expert** | `expert.demo@matchpath.test` | `Dr. Elena Cruz` (MinSU Food Processing Lab) |
| **MSME (Fresh)** | `msme.demo@matchpath.test` | `Maria Santos` (`Romblon Dried Mango Co.`) |
| **MSME (Pre-Seeded)** | `island.harvest@matchpath.test` | `Lito Mendoza` (`Island Harvest Foods`) — pre-seeded profile, TNA, matches, and `rtec`-stage SETUP application |

---

## 2. Current Git Status & What Is Uncommitted

- **Pushed to `origin/master`:** Up through `547f28b` (`Add Back to home link above auth card in AuthShell`) and `434bd23` (`Redesign UI with layered blue frosted-glass visual system`).
- **Ready in working tree (verified & passing all tests on 2026-12-01, NOT yet committed/pushed):**
  1. **Real DOST PSTO & SETUP 4.0 Approval Workflow:**
     - `src/types/workspace.ts` — eligibility fields, `ProfileDocumentProof`, RTEC/COA assessment fields, `SetupApplication`, 12-item `SetupDocumentItem` (with proof uploads & hard-copy flag), `SetupProposal`, `RtecScorecard`, `AiScreeningBrief`, `InquiryRouting`, `DirectoryEntry` province/office hierarchy, plus Coach Alignment types (`TechnicalClassification`, `SourcingLead`, `ScopedSupplierMatch`, `MarketResearchBrief`, `MarketScopeResult`, `ReadinessDimension`, `CaseDecisionAnalytics`, `DecisionChatMessage`).
     - `src/services/dostWorkflow.ts` — `evaluateSetupEligibility` (Filipino-owned, DTI/SEC/CDA, LGU permit, priority sector, ≥3-year rule + routing to MPEX/CAPE/RSTL/Packaging/iFWD PH/CEST), `estimateSetupRefund` (0% interest, 12-mo grace, 36- or 60-mo PDCs, ₱5M cap, ₱2M RD vs NPMO tier, working-capital risk), `createDefaultSetupChecklist` (12 official items incl. BIR Form 2303 & Project Proposal), `officeLevelForStage` (`PSTO` → `Regional Office` → `National / NPMO`), `buildDefaultProposalQuestions`, `compileFallbackProposal`, `buildRulesScreeningBrief`, and `classifyInquiryDepartment`.
     - `src/services/matchingEngine.ts` — DOST program tags, RTEC/COA risk warnings, plus new catalog items (`MSME POS System`, `CO₂ / Fiber Laser & Large-Format Fabrication Unit`, `RSTL Shelf-Life/Moisture/pH Lab Testing`).
  2. **Coach Assessment & Codex-Synced 4-Pillar Decision Support (Implemented & Verified 2026-12-01):**
     - **Pillar 1 — Separated Business Sector vs. Technical Domain/Gap Classifier & Staff Override:** `src/services/marketScoping.ts` (`classifyMsmeConcern`) separates actual business activity (`businessSector`) from `primaryDomain`, `secondaryDomains[]`, `observedGap`, `interventionType`, `candidatePrograms[]` (with `reason` & `source`), `referralTier` (`PSTO` / `Cross-Province` / `Regional` / `National`, kept separate from SETUP approval tier), `evidence[]`, and `explanation`, falling back to **`Needs classification`** when assessment facts are thin. DOST/Admin officers can override any classification with a mandatory audit-logged reason via `PATCH /api/staff/applications/:id/classification`.
     - **Pillar 2 — Market Scoping (8 Verified `2026-12-01` Public Leads + PII-Safe Optional Live Search + RSTL Referral + Impact Guide):** `src/services/marketScoping.ts` (`VERIFIED_SOURCING_LEADS`, `scopeMarketLeads`, `buildMarketResearchBrief`) and `server/marketSearch.ts` (`POST /api/market-scope`, `PUT /api/applications/:id/shortlist`). Embeds all 8 verified `2026-12-01` public leads (7 equipment leads + 1 separate `kind: 'service'` DOST-MIMAROPA RSTL / OneLab referral outside the 3-equipment-quote count), flags quote-required pricing and unconfirmed island freight/commissioning/warranty unknowns explicitly, ranks technical fit & documented provincial coverage ahead of raw proximity, runs optional PII-safe live search (`{ category, province, specs }` only, zero MSME PII) with transparent fallback to verified starter leads, pins up to 3 canvassing leads separately from formal uploaded quotes (`supplier-quotes-3`), and generates a business-tailored **Web Market Research & DOST Proposal Impact Guide** (`researchBrief`).
     - **Pillar 3 — DOST/Admin Consultation `Chatbot`:** `server/dostDecisionChat.ts` (`POST /api/staff/decision-chat`) and `src/components/staff/DostDecisionChatbot.vue` — wired straight into the DOST/Admin sidebar as **`Chatbot`** (`AdminDostDashboard.vue`) and from every card in `SetupPipelineManager.vue`. Enforces server-side `dost`/`admin` auth, renders structured Markdown safely without `v-html` (`parseChatBlocks`), cites clickable proof/record links (`lastCitations`), marks missing/unread evidence explicitly, supports DeepSeek + deterministic fallback, and pre-loads all 3 DOST officer demo prompts.
     - **Pillar 4 — Live 3-Dimension Readiness Analytics:** `GET /api/staff/decision-analytics` (`evaluateCaseReadiness` in `src/services/marketScoping.ts`), recomputed live from TNA facts, pinned canvassing leads, proofs, and RTEC scorecards across **Technical Feasibility**, **Supplier Coverage**, and **Document Readiness** with exact driving checks and zero fabricated hours-saved metrics.
  3. **DeepSeek AI Pre-Screening Co-Pilot, Proposal Builder & Local Backend:**
     - `server/approvalScreening.ts` (`POST /api/staff/applications/:id/ai-brief`) — screens eligibility, TNA, MSME Proposal (Profit/Employment/Community Impact), uploaded proof files, hard-copy status, and iFund risk; drafts Technical/Financial/Market scores (`0–100`), missing requirements, and risk flags. Staff click **Copy AI scores to RTEC form**, edit, and make final decisions.
     - `server/proposalBuilder.ts` (`POST /api/applications/:id/proposal/questions`, `POST /api/applications/:id/proposal/draft`, `PUT /api/applications/:id/proposal`) — interviews the MSME with 6 business-tailored questions (Profit, Employment, Community, Market, Operations, Waste) and drafts an editable, printable DOST SETUP Project Proposal.
     - `server/localStore.ts`, `server/localApi.ts`, `server/seedData.ts`, `tsconfig.node.json` — real PDF/PNG/JPG/WEBP proof upload on both Business Profile (`POST /api/business-profile/documents/:docKey/upload`, auto-carrying over to SETUP applications) and SETUP checklist (`POST /api/applications/:id/documents/:docKey/upload`, up to 2.5 MB, served via `GET /api/uploads/:fileId?token=...`), 9 cross-province MIMAROPA directory entries (`Oriental Mindoro`, `Occidental Mindoro`, `Marinduque`, `Romblon`, `Palawan`, `MIMAROPA Regional`), and 6 DOST policy Knowledge Base docs.
     - `server/assistant.ts` — attaches structured `routing` (`InquiryRouting`) to every `/api/assistant` answer for `RSTL/OneLab`, `IP/Patenting (DOST-TAPI redirection)`, `Research redirection`, `Packaging/ITDI`, `Training/MPEX/CAPE`, and `SETUP 4.0`.
  4. **Frontend Views & Additional User Polish (2026-12-01):**
     - `src/pages/LandingPage.vue` — Blue-themed **Annnimate-inspired** landing page (`#071630` midnight navy ↔ `#eef5ff` ice-blue light polarity flip + `#389bff` electric cobalt accents), 4×3 curved 3D perspective hero photo wall with **9 unique generated blue-toned DOST MSME photos** (`public/hero-workshop.jpg` + `public/wall/wall-1.jpg`..`wall-8.jpg`), interactive **iFund Sandbox** (`Fruit drying` / `Packaging` / `Milling` tabs + **typable numeric `Requested iFund` input** `₱5k – ₱5M` replacing the range slider), 3×2 isometric wireframe grid, inverted dark **Cabinet dryer** card + 4-step sequence, split FAQ accordion, and light architectural footer.
     - `src/components/WorkspaceHeader.vue` — Fixed back-button bug: replaced Ionic's history-popping `<ion-back-button>` with a direct `<router-link :to="backHref">` so clicking top-left Back ALWAYS goes straight to the user's dashboard (never replays `3 → 2 → 3 → 1`).
     - `src/pages/msme/BusinessProfilePage.vue` & `src/pages/msme/AssesmentPage.vue` — Removed pre-selected default answers so MSMEs enter their own explicit values; added **6 real interview-grounded DOST registration & permit proof uploads** right on `BusinessProfilePage.vue` (`DTI/SEC/CDA`, `BIR Form 2303`, `Valid LGU/Mayor's Permit`, `Barangay Business Clearance`, `3-Year Historical Financial Statements / Latest ITR`, `FDA-LTO / Board Resolution`) with Phase 2+ permanent carry-over badges and auto-carry-over to the 12-item SETUP checklist, plus live Pre-Screen once eligibility inputs are entered and Step 2 RTEC readiness fields (`src/components/AssessmentFacts.vue`).
     - `src/pages/msme/TechnologyMatchPage.vue` — Technical Classification card (Sector vs Domain vs Observed Gap + evidence), filterable Top-5 Market Scoping with Pin-for-Canvassing (up to 3), **Web Market Research & DOST Proposal Impact Guide** (`researchBrief`), separate **Laboratory & Service Referrals** strip (RSTL/OneLab), DOST program tags, iFund estimate strips, and **Start / View DOST SETUP Application** CTA.
     - `src/pages/msme/SetupApplicationPage.vue` (`/msme/setup-application`) — 7-stage Citizen's Charter stepper, classification & pinned canvassing leads alongside the formal 12-item checklist (with auto-carried-over profile proofs & real PDF/Image upload), Phase 1/2/3+ & 36/60-month options, **AI-Guided SETUP Project Proposal Builder**, RTEC summary, and audit timeline.
     - `src/components/staff/SetupPipelineManager.vue`, `src/components/staff/DostDecisionChatbot.vue`, `src/components/staff/MsmeTable.vue`, & `src/pages/dashboards/AdminDostDashboard.vue` — Straight **`Chatbot`** sidebar tab (3-dimension live readiness analytics, staff classification override, multi-turn case chat with safe structured Markdown & cited proof links), **SETUP Approvals** queue (AI Pre-Screening, Copy AI scores to RTEC form, proposal/proof inspection, Hard-Copy gate, RTEC 3-Pillar Scorecard, MOA/PDC fields, audit log, and one-click *Ask AI Chatbot about this case*), and **`Permits & Docs` proof inspection drawer** in `MsmeTable.vue` for DOST staff.
     - `src/pages/shared/AssistantPage.vue` — Structured **Recommended DOST Department** routing card above every answer.
     - `src/pages/shared/DirectoryPage.vue` & `src/components/staff/CaseManager.vue` — Province & Office Level filters (`Oriental Mindoro`, `Romblon`, `Palawan`, `MIMAROPA Regional`) + auto-suggested cross-province DOST experts/labs when creating referrals.
     - **Brand Assets:** Exported vector SVG and HD transparent PNG MatchPath AI logos in `public/` (`matchpath-logo.svg`, `matchpath-logo.png`, `matchpath-logo-dark.svg`, `matchpath-logo-dark.png`, `matchpath-mark.svg`, `matchpath-mark.png`, `matchpath-mark-hd.png`) and `Downloads/`.

---

## 3. Verified Quality Gate (All Passing as of 2026-12-01)

- `npm run eslint`: **0 errors, 0 warnings**
- `npm run typecheck:e2e`: **Passed**
- `npm run test:unit`: **8 files, 44/44 passed** (`marketScoping.spec.ts`, `dostWorkflow.spec.ts`, `localApi.spec.ts`, `assistant.spec.ts`, `assessmentFollowUps.spec.ts`, `assessmentQuestionBank.spec.ts`, `workspaceService.spec.ts`, `example.spec.ts`)
- `npm run build`: **Passed** (`vue-tsc && tsc -p tsconfig.node.json && vite build`)
- `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e -- --workers=2`: **15/15 passed** (desktop `1440px`, mobile `390px`, landing `320px`, zero horizontal overflow, covering 4-pillar classification, market scoping, DOST `Chatbot`, readiness analytics, and profile/SETUP proof uploads)
- Live browser checks: Verified Landing Page (`1440px` + `390px`, typable `Requested iFund` input, all 9 hero wall images HTTP 200), MSME Profile (zero pre-selected defaults + 6 permit uploads), Technology Matches (Classification + Market Scoping + `researchBrief` + RSTL referral), SETUP Application, DOST `Chatbot` (safe Markdown + cited proofs + staff override + 3-dimension readiness), `MsmeTable` proof drawer, DOST SETUP Approvals + AI Pre-Screening, and direct Back-to-Dashboard navigation (`0` console errors, `0` HTTP ≥ 400 errors).

---

## 4. Field Interview Ground Truth & Pitch Guardrails (IMPORTANT)

Two real DOST-MIMAROPA SETUP Phase-2 beneficiaries were interviewed by the team:
1. **Michael Morante** (*Stick It Decal & Advertising Services*, Roxas, Oriental Mindoro — Phase 1: ₱1.5M Large Format Printer + CO₂ Laser, ₱41,667/mo × 36 mos 0% interest PDCs; Phase 2: Fiber Laser):
   - Started solo at home with barangay permit only; DOST guided him through **DTI, BIR, Mayor's Permit, Financial Statements**.
   - Highlighted the **Project Proposal / Feasibility Study** (**Profit, Employment, and Community Impact**) as what prevents buying the wrong machine.
   - Confirmed **unlimited SETUP phases** for good payers, **3-yr or 5-yr refund terms**, default = **termination + equipment pull-out**, and wished for *"isang pasahan"* (one-stop online form/upload/download).
2. **Architect Wilfredo Apacible** (*Pammy Paolo Modular Kitchen*, Bulusan — Phase 1: Edge Banding Machine; Phase 2: ongoing renewal):
   - **CRITICAL PITCH GUARDRAIL:** Do **NOT** claim *"DOST is slow and we'll cut 5 months to 2 weeks."* DOST staff actually moved fast and even filled out forms for him. Real bottlenecks are **(a) MSME equipment canvassing & 3-year payback analysis**, **(b) PSTO staff paperwork overload**, and **(c) missing funding batch cut-offs**.
   - **DOST does NOT repair broken machines** — after-sales warranty & repairs belong to the **equipment supplier**. Frame MatchPath AI as vetting supplier specs & after-sales *before* purchase.
   - **Phase 2+ renewals reuse permanent Phase 1 documents** (only annual Mayor's Permit, updated FS, new quotes, and new proposal change).
   - **Scope boundary from team meeting:** Research & IP/Patenting are **AI Assistant redirection only** (not full form pipelines).

---

## 5. Coach Assessment Alignment — Implemented & Verified (2026-12-01, Synced with Codex)

After the **Coach Assessment** against the official DOST problem statement (`AIC-R4B-003`: *"serve as an intelligent decision support assistant that can interact with DOST personnel to assess MSME technical concerns... recommend... supported by chat... classify... reduce reliance on costly and time-consuming consultation"*) and technical review with Codex in `docs/COACH_ALIGNMENT_REVIEW.md`, all **4 Codex-synced pillars** and **additional MSME/staff polish** are implemented and verified:

1. **Separated Business Sector vs. Technical Domain/Gap Classification (`Classify`):**
   - Implemented `classifyMsmeConcern()` in `src/services/marketScoping.ts` + `TechnicalClassification` in `src/types/workspace.ts`.
   - Separates actual business activity (`businessSector`) from `primaryDomain`, `secondaryDomains[]`, `observedGap`, `interventionType`, `candidatePrograms[]` (with cited `reason` & `source`), and `referralTier` (`PSTO` / `Cross-Province` / `Regional` / `National`, kept strictly separate from SETUP approval tier), backed by `evidence[]` and a plain-language `explanation`.
   - Falls back to **`Needs classification`** when assessment facts are thin instead of guessing, and supports role-gated **DOST Staff Override** (`PATCH /api/staff/applications/:id/classification`) with mandatory audit-logged reason.
2. **Market Scoping (8 Verified `2026-12-01` Public Leads + PII-Safe Optional Live Search + RSTL Referral + Impact Guide):**
   - Implemented `VERIFIED_SOURCING_LEADS`, `scopeMarketLeads()`, and `buildMarketResearchBrief()` in `src/services/marketScoping.ts`, plus PII-safe optional live search in `server/marketSearch.ts` (`POST /api/market-scope`, `PUT /api/applications/:id/shortlist`).
   - Ships **8 verified `2026-12-01` public leads** (7 equipment leads including cabinet dryers, vacuum packaging, modular furniture edge banding `Macdesign / KLEBEN EBM180`, CO₂ signage laser, fiber laser marker, and POS, plus 1 separate `kind: 'service'` **DOST-MIMAROPA RSTL / OneLab** service referral kept outside the 3-equipment-quote count).
   - Ranks technical fit and documented provincial delivery/service coverage ahead of raw proximity, explicitly flags `null` quote-required pricing and unconfirmed island freight/commissioning/warranty unknowns, sends only `{ category, province, specs }` (zero MSME PII) when live search is enabled with transparent fallback to dated starter leads, keeps **pinned canvassing leads** (max 3) strictly separate from formal uploaded quotations (`supplier-quotes-3`), and displays a **Web Market Research & DOST Proposal Impact Guide** (`researchBrief`) on `TechnologyMatchPage.vue`.
3. **DOST/Admin Interactive Case-Aware Consultation `Chatbot` (`Supported by chat`):**
   - Implemented `server/dostDecisionChat.ts` (`POST /api/staff/decision-chat`) + `src/components/staff/DostDecisionChatbot.vue`, mounted directly as **`Chatbot`** in the DOST/Admin sidebar (`AdminDostDashboard.vue`) and reachable via one-click **"Ask AI Chatbot about this case"** on every card in `SetupPipelineManager.vue`.
   - Enforces server-side `dost`/`admin` auth, grounds answers in the selected MSME's live profile, classification, TNA answers, pinned leads, drafted proposal, verified proof metadata, RTEC scorecard, and DOST KB docs, renders structured Markdown safely without `v-html` (`parseChatBlocks`), attaches clickable cited proof/record links (`lastCitations`), flags unread/missing evidence explicitly, pre-loads all 3 DOST officer demo prompts, and pairs DeepSeek with a full deterministic fallback.
4. **Live 3-Dimension Readiness Analytics & Strict Human-in-the-Loop (`Recommend` only):**
   - Implemented `GET /api/staff/decision-analytics` (`evaluateCaseReadiness()` in `src/services/marketScoping.ts`), recomputed live across **Technical Feasibility**, **Supplier Coverage**, and **Document Readiness** with exact driving checks and **zero fabricated *"consultation hours saved"* numbers**.
   - **Pitch & System Guardrail:** Use **"SETUP assistance"** wording. AI *classifies, scopes, drafts, and recommends* — DOST personnel always record official decisions. Target the **MSME equipment canvassing & external consultation bottleneck**, never framing DOST's office workflow as broken.
5. **Additional User Polish (2026-12-01):**
   - Typable numeric `Requested iFund` input (`₱5k – ₱5M`) on `LandingPage.vue` (replacing the range slider).
   - Removed pre-selected default answers in `BusinessProfilePage.vue` and `AssesmentPage.vue`.
   - Added **6 interview-grounded DOST registration & permit proof uploads** right on `BusinessProfilePage.vue` (`POST /api/business-profile/documents/:docKey/upload`), auto-carrying over to the 12-item SETUP checklist and inspectable by DOST staff in `MsmeTable.vue`.
   - Exported vector SVG and HD transparent PNG MatchPath AI logos in `public/` and `Downloads/`.

### Multi-Agent / Codex Coordination Rules
- **Source of Truth:** This file (`HANDOFF.md`), `docs/COACH_ALIGNMENT_REVIEW.md` (single Codex ↔ Antigravity review & completion thread), and `C:\Users\paulo\.gemini\antigravity\brain\3953d111-fcae-4a4c-b43a-f1da54bdc3f6\implementation_plan.md`.
- **Clean Split when Collaborating with Codex / ChatGPT:**
  - **Best role for Codex / ChatGPT (Zero Merge Conflicts):** (a) Audit/review taxonomy, verified sourcing leads, and rubric alignment in `docs/COACH_ALIGNMENT_REVIEW.md`, and (b) draft/align the **Capstone Paper / Competition Pitch Deck / Problem Statement mapping** using verified test/evidence facts.
  - **Best role for Antigravity (Direct Repo Owner):** Own TypeScript engines, Node 24 REST API endpoints, Vue/Ionic Blue Frosted-Glass UI, unit/API/Playwright E2E tests (59 total automated checks: 44 Vitest + 15 Playwright), and live browser verification.

---

## 6. Architecture & Design Constraints (Must Preserve)

1. **Commit & push** when ready (`origin/master`), keeping `.local-data/` gitignored.
2. **Interview-grounded capabilities already implemented (do not regress):**
   - **Modular Furniture / Edge Banding Machine** (`Macdesign / KLEBEN EBM180`) + **Supplier After-Sales & Warranty** unknown flags in `src/services/marketScoping.ts` and `src/services/matchingEngine.ts`.
   - **Phase 2+ Document Carry-Over** cues & 6 registration/permit proof uploads on `src/pages/msme/BusinessProfilePage.vue` auto-carrying over into the 12-item SETUP checklist (permanent DTI/SEC/CDA & BIR Form 2303 marked carry-over eligible while annual Mayor's Permit, FS, quotes, and Proposal refresh per phase).
3. **Hard Technical & Visual Constraints:**
   - Keep **Layered Blue Frosted-Glass** design tokens (`src/theme/variables.css`) on all authenticated workspaces and keep the **Blue Annnimate-style** system on `src/pages/LandingPage.vue`.
   - Use at most **2 font families** (`Space Grotesk Variable` + `Inter Variable`, `tabular-nums` for numbers), explicit CSS transition properties (never `transition: all`), `@media (prefers-reduced-motion: reduce)`, and keep `SignOutButton.vue` using Top-Layer native `<dialog>` (`showModal()`).
   - Because `node server/start.mjs` runs Node 24 native TS stripping, files in `server/` must use explicit `.ts` extensions on relative imports, and shared `src/services/*.ts` files imported by `server/` (`matchingEngine.ts`, `dostWorkflow.ts`, and `marketScoping.ts`) must not have runtime extensionless `.ts` imports between each other (only `import type`), and must remain listed in `tsconfig.node.json`.
