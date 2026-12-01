# MatchPath AI (DOST TechAssist AI)

Local-first AI-assisted technology matching and referral workspace for DOST-MIMAROPA / PSTO-Romblon MSMEs, DOST personnel, technical experts, and administrators.

## Quick Localhost Setup

Requires **Node.js 24+** (`node -v`). No Firebase project, cloud database, or API keys are required to run the full application locally.

1. Clone and install dependencies:
   ```bash
   git clone https://github.com/ken24-Stack/Dost-techassist-ai.git
   cd Dost-techassist-ai
   npm install
   ```
2. Start the local dev server (frontend + local `/api/*` backend + seeded JSON store):
   ```bash
   npm run dev
   ```
3. Open **http://localhost:5173** in your browser.

On first boot, the server automatically creates `.local-data/matchpath-db.json` and `.local-data/session.secret` (both git-ignored) pre-seeded with demo accounts across all 4 roles, DOST knowledge references, directory contacts, and a sample MSME assessment/shortlist/case.

---

## Optional DeepSeek AI Setup

By default, `/api/assistant` and `/api/assessment-follow-ups` run cleanly without external API keys using grounded reference excerpts.

To enable live DeepSeek AI responses locally:

1. Copy `.env.example` to `.env.local` (already git-ignored):
   ```bash
   cp .env.example .env.local
   ```
2. Set `DEEPSEEK_API_KEY` in `.env.local` (leave `DEEPSEEK_MODEL=deepseek-flash`).
3. Restart `npm run dev`.

---

## Pre-Seeded Localhost Accounts

All demo accounts share password: **`DemoUser#2026`**

| Role | Email | Notes |
|---|---|---|
| Admin | `admin.demo@matchpath.test` | Full system admin dashboard & user management |
| DOST Staff | `dost.demo@matchpath.test` | Reviews matches, assigns expert cases, adds KB/directory docs |
| Expert | `expert.demo@matchpath.test` | Assigned `Drying process consultation` case |
| MSME (Populated) | `island.harvest@matchpath.test` | Sample profile, assessment, 3 recommendations, and expert referral |
| MSME (Clean) | `msme.demo@matchpath.test` | Blank MSME account for fresh walkthroughs |

You can also register new MSME accounts directly via `/register`.

---

## Useful Commands

- `npm run dev` — Run Vite frontend + local API middleware on `http://localhost:5173`
- `npm run build && npm run server` — Build `dist/` and serve the standalone Node 24 server (`http://127.0.0.1:8787`)
- `npm run db:reset` — Delete `.local-data/matchpath-db.json` so the database re-seeds cleanly on next start
- `npm run eslint` — Run ESLint (`--max-warnings 0`)
- `npm run typecheck:e2e` — Type-check Playwright E2E tests
- `npm run test:unit` — Run Vitest unit tests
- `npm run test:e2e` — Run Playwright E2E suite (on Windows without Chromium headless shell: `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e`)

## Address data

The business address picker uses the Philippine Statistics Authority’s [Philippine Standard Geographic Code](https://psa.gov.ph/classification/psgc), Q2 2026, via the [ph-psgc snapshot](https://github.com/Tenasia/ph-psgc/tree/2026-Q2).
