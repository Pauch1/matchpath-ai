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
- The Technical Assistant uses DeepSeek Flash to draft cited answers from approved Firestore reference excerpts. If the model is unavailable or cannot support an answer, the app shows the retrieved excerpts.
- For local use, set the server-only `DEEPSEEK_API_KEY` in the ignored `.env.local` and run `npm run dev`. The same-origin endpoint is `/api/assistant`.
- For a hosted build, run `npm run assistant:serve` on Node 24, set `DEEPSEEK_API_KEY` and `FIREBASE_PROJECT_ID` as private server settings, and proxy both `/api/assistant` and `/api/assessment-follow-ups` through the site origin. Build the frontend with `VITE_AI_API_URL=/api/assistant`. Firebase Hosting by itself serves the static frontend and needs a backend rewrite to use the model.
- Keep the DeepSeek key out of any `VITE_*` variables. The model receives the submitted question and relevant approved excerpts. The endpoint uses the signed-in Firebase identity to read the reference library.
- Matching runs in the browser, so a user could forge their own recommendations (they stay `pending` and are flagged for DOST review). For production, move generation to a Cloud Function.
