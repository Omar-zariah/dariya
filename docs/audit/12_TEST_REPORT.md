# 12 — Test Report

**Audit Rule:** Only actually executed checks and observed outputs are reported below.

## 1. Build, Typecheck & Script Results

| Check | Command | Result | Evidence |
|---|---|---|---|
| TypeScript Check | `npm run typecheck` (`tsc --noEmit`) | **PASS (Exit 0)** | 0 type errors across all files |
| Production Build | `npm run build` (`next build`) | **PASS (Exit 0)** | 51/51 routes compiled; Middleware `94 kB` |
| Structure Check | `node scripts/verify-structure.mjs` | **PASS (Exit 0)** | `21/21 required files verified`; `001`–`003` RPC hardening check passed |
| CSS Check | `node scripts/test-css.js` | **FAIL (Exit 0 with error)** | Throws `TypeError [ERR_INVALID_URL]: Failed to parse URL from http://localhost:3000vendor/lenis.css` |
| Live Prod `/` | `Invoke-WebRequest https://dariya-phi.vercel.app/` | **PASS** | HTTP 200 (124,043 bytes) |
| Live Prod `/login` | `Invoke-WebRequest https://dariya-phi.vercel.app/login` | **PASS (UI)** | HTTP 200; `"Supabase non configuré"` absent |

## 2. Multi-Role & End-to-End Test Matrix

| Flow | Expected | Actual / Audit Status |
|---|---|---|
| Owner registration & email confirmation | Email sent, user confirms, `profiles.role = 'owner'` | **BLOCKED / NOT EXECUTED** (no live test execution on prod; `signup()` currently auto-confirms via admin API) |
| Role isolation (Owner A vs Owner B, Agent, Provider) | Cross-tenant reads/writes rejected by Postgres RLS | **NOT EXECUTED** (no automated SQL RLS test suite; static audit found `notifications` missing `UPDATE` policy, `properties_update` blocking `updatePropertyDetails`, `request_create` blocking agent anomaly creation) |
| Inspection completion & PDF report | Agent completes 10 zones + photo, Owner views & prints PDF | **FAIL (Code Audit)** — `owner/inspections`, `agent/dashboard`, `agent/assignments`, `agent/inspections`, and `/api/reports/inspection` all query non-existent `inspections.report` (and `inspection_media.created_at`) |
| Provider history & billing total | Shows approved quotes sum | **FAIL (Code Audit)** — `provider/history/page.tsx` queries `status = 'accepted'` instead of `'approved'` |
| Mark notification read | Marks notification `read_at` in DB | **FAIL (Code Audit)** — `notifications` table has no `UPDATE` RLS policy |
| Auth security (Admin portal protection) | Unauthenticated user cannot enter `/admin/*` | **FAIL (Code Audit)** — `/login` exposes 1-click Admin `quickLogin` setting `dariya_dev_session` cookie |
| Automated Unit / E2E Tests | Jest/Vitest + Playwright suite | **NOT IMPLEMENTED** — 0 test files in repo |
