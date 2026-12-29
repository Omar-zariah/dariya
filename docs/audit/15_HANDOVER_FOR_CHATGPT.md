# 15 — Comprehensive Handover Document (For Independent / AI Engineering Review)

## 1. Project Identity & Current State
- **Product:** DARIYA — Property care, physical inspection, maintenance coordination, rental tracking, and financial ledger platform for Moroccans Living Abroad (MRE). Initial pilot city: **Tangier, Morocco**. Not a listing marketplace.
- **Repository:** `c:\Users\Lenovo\Downloads\DARIYA-Antigravity`
- **Production URL:** `https://dariya-phi.vercel.app/` (Live HTTP 200 on `/` and `/login`; `"Supabase non configuré"` banner is gone, indicating `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set on Vercel).
- **Build Health:** `npm run typecheck` passes (0 errors); `npm run build` passes (51/51 routes).
- **Overall Readiness:** Starter/MVP with solid database RLS architecture, **NOT production-ready** due to a critical dev-auth bypass in production code and 3 schema-query bugs.

## 2. Actual Technical Architecture
- **Frontend/SSR:** Next.js `15.5.27` (App Router), React `19.1.1`, TypeScript `5.9.2`, Tailwind CSS `3.4.17`, `lucide-react`. (`recharts` and `react-hook-form` are in `package.json` but unused).
- **Backend:** Next.js Server Actions (`src/actions/auth.ts`, `src/actions/data.ts`) + Route Handlers (`src/app/api/locale`, `src/app/api/reports/finance`, `src/app/api/reports/inspection`, `src/app/auth/callback`).
- **Database & Storage:** Supabase Postgres + Supabase Auth + Supabase Storage (private buckets `property-files` and `inspection-evidence`).
- **Migrations:** `supabase/migrations/001_initial.sql` through `006_end_to_end_hardening.sql`.
- **No external integrations active:** No custom SMTP/Resend, no WhatsApp, no CMI/Stripe, no Sentry, no background cron jobs.

## 3. Repository Structure
- `src/app/` — Public landing (`page.tsx`), auth (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`), 4 role portals (`/owner/*`, `/admin/*`, `/agent/*`, `/provider/*`), and legacy duplicate `/app/*`.
- `src/actions/` — `auth.ts` (login, quickLogin, signup, logout, reset, updateProfile) and `data.ts` (all domain mutations).
- `src/lib/` — `auth.ts` (`currentUser`, `requireRole`, `roleHome`), `activity.ts` (`recordActivity`, `notifyUser`, `notifyAdmins` via `supabaseAdmin()`), `i18n.ts`, `status.ts`, `supabase/{server,browser,admin,proxy}.ts`.
- `src/middleware.ts` — Role route protection + Supabase session refresh + dev-cookie check.
- `supabase/migrations/` — `001`..`006` SQL files.
- `docs/` — `MASTER-PRODUCT-BRIEF.txt`, `ANTIGRAVITY-BUILD-PLAN.md`, `PRODUCT-EVALUATION-REPORT.md`, and `docs/audit/01..15`.
- `legacy-prototype/` — Preserved offline HTML/JS concept demo (do not delete).

## 4. Verified Working vs Broken vs Missing

### Verified (Code + Build + Live Probe)
- TypeScript compilation (`tsc --noEmit`) and production build (`next build`, 51 routes).
- Public `/` and `/login` return HTTP 200 on `https://dariya-phi.vercel.app/` with Supabase public env vars active.
- Postgres schema (`001`–`006`) enforces role isolation, `SECURITY DEFINER` RPCs (`decide_maintenance_quote`, `advance_maintenance`, `add_inspection_check`, `finalize_inspection`), and private storage buckets.

### Broken (Confirmed in Source Code)
1. **CRITICAL Auth Bypass:** `src/actions/auth.ts` (`DEV_ACCOUNTS`, `quickLogin`), `src/lib/auth.ts` (`dariya_dev_session` checked before Supabase), `src/middleware.ts`, and `src/components/auth/LoginForm.tsx` (1-click Admin/Agent/Provider/Owner login buttons + visible password `[redacted]`).
2. **Inspection Queries Fail on Live DB:** `src/app/api/reports/inspection/route.ts`, `src/app/owner/inspections/page.tsx`, `src/app/agent/dashboard/page.tsx`, `src/app/agent/assignments/page.tsx`, `src/app/agent/inspections/page.tsx` select non-existent `inspections.report` (column is `findings`) and `inspection_media.created_at`.
3. **Stored XSS:** `src/app/api/reports/inspection/route.ts` interpolates unescaped DB strings into `text/html`.
4. **Notification Read-Marking Blocked by RLS:** `notifications` has no `UPDATE` RLS policy (`001_initial.sql:240-242`), breaking `markNotificationRead` / `markAllNotificationsRead`.
5. **Owner Property Details Update Blocked by RLS:** `updatePropertyDetails` (`src/actions/data.ts:167`) runs as owner, but `properties_update` RLS (`001_initial.sql:171`) only allows `is_admin()`.
6. **Agent Anomaly-to-Maintenance Blocked by RLS:** `createMaintenanceFromInspection` (`src/actions/data.ts:306`) runs as agent, but `request_create` RLS (`001_initial.sql:194`) only allows `owns_property` or `is_admin()`.
7. **Provider History Total Always 0:** `src/app/provider/history/page.tsx:34` filters `status = 'accepted'` instead of `'approved'`, and hardcodes `'5.0 / 5'` when rating is null.
8. **CSS Test Script Broken:** `scripts/test-css.js` throws `ERR_INVALID_URL`.

### Mock / Hardcoded Elements
- `src/app/page.tsx`: Fictional testimonials (`Yasmine B.`, `Karim M.`, `Mehdi T.`), placeholder phone (`+212 539 00 00 00`), sample metrics (`4,500 MAD`).
- `src/app/owner/settings/page.tsx`: Hardcoded fallback `"Formule DARIYA Care"` / `active` when no subscription exists + placeholder Attijariwafa RIB (`007 640 0001234567890123 45`).
- `src/app/provider/settings/page.tsx`: Displays `"Assurance RC Pro active"` without insurance verification records.

### External / Deployment Unknowns
- Whether `004`, `005`, `006` migrations are applied to the live Vercel-linked Supabase project.
- Whether `SUPABASE_SECRET_KEY` and `NEXT_PUBLIC_SITE_URL` are set in Vercel.
- Whether Supabase SMTP and backups are configured.

## 5. Recommended Implementation Order for Next Engineer
1. **Fix P0 security & schema bugs first** (`DEV_ACCOUNTS`/`dariya_dev_session` removal, `007_audit_fixes.sql` for `notifications` UPDATE RLS + `inspection_media.created_at` + owner property update + agent anomaly RPC, fix `inspections.report` -> `findings` across all 5 files, HTML-escape `/api/reports/inspection`, fix `provider/history`).
2. **Verify live Supabase** (apply `001`–`007`, verify `SUPABASE_SECRET_KEY` in Vercel, run 4-role RLS isolation tests).
3. **Complete Tangier pilot gaps** (provider `profile_id` linking UI, contract `end_date` input, manual payment proof upload, key custody table, email notifications, real corporate RIB & legal pages).

## 6. Decisions Requiring Business Owner Approval
1. **Legal Entity & Bank Details:** Confirm real Moroccan company name, ICE/RC, and corporate RIB to replace placeholder in `src/app/owner/settings/page.tsx`.
2. **CNDP / Law 09-08 & Legal Counsel:** Confirm data hosting region, privacy notice, and *mandat de gestion* contract wording.
3. **Pricing & Coordination Fee Model:** Confirm `Basic` (99 MAD), `Care` (249 MAD), `Full` (10%), and whether `coordination_fee_mad` is charged on maintenance quotes.
4. **Emergency Authorization Policy:** Confirm legal validity and MAD ceiling for `emergency_authorized` / `emergency_limit_mad`.
5. **Testimonials & Contact Info:** Provide real Tangier contact phone/email and remove or label sample marketing data on `/`.
