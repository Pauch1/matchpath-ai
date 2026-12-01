# Review notes and changes

## Localhost Migration (Firebase removed)
- Replaced Firebase Auth and Cloud Firestore with a self-contained Node 24 local REST API (`server/localApi.ts`, `server/localStore.ts`, `server/seedData.ts`, `server/start.mjs`) backed by `.local-data/matchpath-db.json` and signed HMAC-SHA256 Bearer sessions (`src/services/apiClient.ts`).
- Moved technology matching generation (`matchTechnologies`, `overallReadiness`) to run server-side inside `POST /api/recommendations/generate` and `POST /api/assessments` with server-enforced RBAC across `msme`, `expert`, `dost`, and `admin` roles.
- Removed `firebase` from `package.json`, deleted `src/firebase.ts`, `firebase.json`, `firestore.rules`, and `firestore.indexes.json`, and updated `.env.example` so `DEEPSEEK_API_KEY` is strictly optional (reference-excerpt fallback works offline).
- Added seeded accounts (`DemoUser#2026`), DOST-MIMAROPA / PSTO-Romblon sample directory & knowledge records, and teammate setup documentation in `README.md`.

## UI/UX & Engineering Overhaul
- Upgraded `MsmeDashboard.vue`, `BusinessProfilePage.vue`, `AssesmentPage.vue`, `TechnologyMatchPage.vue`, `AssistantPage.vue`, `DirectoryPage.vue`, `ExpertPortalPage.vue`, `AdminDostDashboard.vue`, and printable `ReportsAnalyticsPage.vue`.
- Enhanced `matchingEngine.ts` with condition-aware equipment profiles (`Mechanical Cabinet Dryer`, `Vacuum Sealer and Food-Grade Packaging Unit`, `Multi-Commodity Food Mill / Pulverizer`), guided power/water/flooding/space feasibility warnings, and top-8 slicing.
- Added client-side timestamp sorting (`toMillis`, `sortNewestFirst`, `recordTime`) supporting ISO-8601 timestamps alongside `Date` and numeric timestamps.
