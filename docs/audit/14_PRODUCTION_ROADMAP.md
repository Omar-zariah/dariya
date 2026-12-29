# 14 — Prioritized Production Roadmap

## P0 — Critical Security, Schema & Data Integrity Blockers (Before Any Real User)
1. **Remove Production Auth Backdoor (`SEC-01`, `SEC-03`):**
   - Delete `DEV_ACCOUNTS`, `quickLogin`, and `dariya_dev_session` fallback from `src/actions/auth.ts`, `src/lib/auth.ts`, `src/middleware.ts`, and `src/components/auth/LoginForm.tsx` (or strictly gate behind `NODE_ENV === 'development' && !process.env.VERCEL`).
   - Remove `email_confirm: true` auto-confirmation in `signup()`.
   - *Acceptance:* Unauthenticated user or forged cookie cannot reach `/admin/*`, `/agent/*`, `/provider/*`, `/owner/*`.
2. **Fix Schema & RLS Mismatches (`007_audit_fixes.sql` + Code):**
   - Remove `report` from `.select(...)` in `src/app/api/reports/inspection/route.ts`, `src/app/owner/inspections/page.tsx`, `src/app/agent/dashboard/page.tsx`, `src/app/agent/assignments/page.tsx`, `src/app/agent/inspections/page.tsx` (use `findings`).
   - Add `created_at timestamptz not null default now()` to `public.inspection_media` (or remove `created_at` from queries).
   - Add `UPDATE` RLS policy on `public.notifications` for `user_id = auth.uid()`.
   - Allow property owners to update safe fields (`emergency_authorized`, `emergency_limit_mad`, `co_owner_names`, `representative_contact`, `access_authorization_notes`) via a scoped RPC or column-restricted `UPDATE` policy.
   - Allow assigned agents to insert `maintenance_requests` from inspections (via scoped RPC `create_maintenance_from_inspection`).
   - Fix `status = 'approved'` in `src/app/provider/history/page.tsx` and remove hardcoded `5.0 / 5`.
3. **Fix Stored XSS (`SEC-02`):**
   - HTML-escape all dynamic fields in `src/app/api/reports/inspection/route.ts`.
4. **Clean Up Misleading Placeholders:**
   - Remove hardcoded fake RIB (`007 640...`) and fake active `"DARIYA Care"` fallback in `src/app/owner/settings/page.tsx`.
   - Remove/label fictional testimonials (`Yasmine B.`, `Karim M.`, `Mehdi T.`) and placeholder phone `+212 539 00 00 00` on `src/app/page.tsx`.
5. **Apply All Migrations (`001`–`007`) to Live Supabase & Verify Multi-Role RLS:**
   - Run automated SQL RLS isolation test with 2 Owners, 1 Agent, 1 Provider, 1 Admin.

## P1 — Core End-to-End Business Workflows (Tangier Controlled Pilot: 10–50 Properties)
1. **Provider Account Linking UI:** Allow Admin on `/admin/providers` to link a `service_providers` row to an existing `provider` `profiles.id`.
2. **Complete Inspection & Maintenance Evidence:** Require completion photo/invoice before `provider` marks maintenance `completed`; add `end_date` input to `addContract` form; add proof upload to `recordManualPayment`.
3. **Deprecate Legacy `/app/*` Routes:** Redirect `/app/*` to `roleHome()` so there is one canonical portal per role.
4. **Key Custody & Agent Assignment:** Add `assigned_agent_id` assignment UI on `/admin/properties` and a `key_custody_logs` table on `/agent/tasks`.
5. **Error/Loading Boundaries & Security Headers:** Add `error.tsx` / `loading.tsx` to `/owner`, `/admin`, `/agent`, `/provider`; add CSP & security headers in `next.config.ts`.

## P2 — Operational Readiness, Finances, Subscriptions & Notifications
1. **Transactional Email Delivery:** Configure custom SMTP / Resend in Supabase + notification worker for quotes, inspections, and lease expiries.
2. **Support Threading & Disputes:** Add two-way replies on `support_tickets` and quote revision/dispute states.
3. **Audit Trail Hardening:** Add `BEFORE UPDATE OR DELETE` audit/immutability triggers on `rent_payments`, `expenses`, and `manual_payments`.
4. **Self-Serve Subscription Selection:** Allow owners to request/switch plans and cancel cleanly without hardcoded fallbacks.

## P3 — Customer Experience, Testing & Commercial Launch Preparation
1. **Automated Test Suite & CI:** Add Playwright E2E tests for all 4 roles, Vitest unit tests, and GitHub Actions CI (`typecheck`, `lint`, `build`, `e2e`).
2. **Complete FR / EN / AR Localization:** Move all hardcoded French/English strings into `src/lib/i18n.ts` and test Arabic RTL across all 4 portals.
3. **Pagination & Performance:** Paginate lists and pin `Africa/Casablanca` timezone in date formatters.

## P4 — Future Improvements & Expansion
1. **Payment Gateway (CMI / Stripe) & Automated Invoicing.**
2. **WhatsApp Business Opt-in Notifications.**
3. **Multi-city Expansion (Nador, Oujda, Fes, Casablanca, Rabat) & V3 AI Assistant.**
