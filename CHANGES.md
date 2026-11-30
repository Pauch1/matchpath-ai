# Review notes and changes

## Bugs fixed (the app could not build or sign in before)
- `src/router/index.ts`: stray route objects after `export default` broke the build; the MSME, expert and reports pages were never routed; every role landed on a placeholder page.
- `LoginPage.vue` / `RegisterPage.vue`: `<template>`, `<script setup>` and `<style>` were missing entirely. Rebuilt (shared `AuthShell.vue`).
- MSME pages used `auth.currentUser.displayName`, which is never set, so names were blank. They now read the profile from Firestore.
- Re-generating matches duplicated every recommendation. Matches for an assessment are now replaced in one batch.
- Forgot-password revealed whether an email was registered; message is now neutral.
- `dark.system.css` made light-themed pages unreadable on dark-mode devices; switched to `dark.class.css`.
- Removed the Ionic starter `HomePage` and its tests; tests now cover the real logic.

## Added to match the proposal
| Proposal feature | Where |
|---|---|
| Intelligent technology matching (needs, industry, budget, capacity, readiness) | `services/matchingEngine.ts` |
| Technology and financial feasibility screening | same, shown on `TechnologyMatchPage` |
| Personalized development pathway with timeline | `buildPathway()` + `TechnologyMatchPage` |
| Human review by DOST personnel | `components/staff/RecommendationReview.vue` |
| Expert and institutional linkages | `pages/shared/DirectoryPage.vue` |
| Knowledge-grounded assistant (retrieval first) | `pages/shared/AssistantPage.vue`, `services/knowledgeService.ts` |
| Case tracking, referrals, dashboards, reports | `CaseManager.vue`, `AdminDostDashboard.vue`, `ReportsAnalyticsPage.vue` |
| Role-based access | router guards + `firestore.rules` |

## To do before you run it
1. Keep your existing `.env` (see `.env.example`). Do not commit it.
2. Deploy rules and indexes: `firebase deploy --only firestore`.
3. Create your first admin by editing that user's `role` to `admin` in the Firestore console (sign-ups can only be `msme`).
4. Add real content: references (Technical Assistant page), directory entries, and replace the starter catalog and indicative costs in `matchingEngine.ts` with verified DOST data.

## Known limits
- The assistant answers by retrieval from your approved references. To add an LLM, point `VITE_AI_API_URL` at a server-side function; do not put an LLM key in the browser.
- Matching runs in the browser, so a user could forge their own recommendations (they stay `pending` and are flagged for DOST review). For production, move generation to a Cloud Function.
