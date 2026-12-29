# 01 — Executive Summary: DARIYA Audit

**Audit Date:** 2026-12-11  
**Target Repository:** `c:\Users\Lenovo\Downloads\DARIYA-Antigravity`  
**Production URL Probed:** `https://dariya-phi.vercel.app/`  
**Scope:** Full technical, functional, security, database, UI/UX, and operational readiness audit (read-only; no code modifications made during audit).

---

## 1. Verdict at a Glance

DARIYA is a **comprehensive, well-structured Next.js 15 + Supabase starter/MVP**, not yet a production-ready commercial platform. It has real Postgres migrations with Row Level Security (RLS), atomic RPCs, private Supabase Storage buckets, four distinct role portals (`owner`, `admin`, `agent`, `provider`), and clean TypeScript compilation (`tsc --noEmit` exit 0) and production build (`next build` 51/51 routes exit 0).

However, **critical security, schema-mismatch, and operational blockers prevent commercial launch today**:

1. **Critical Authentication Bypass / Backdoor in Production Code (`src/actions/auth.ts`, `src/lib/auth.ts`, `src/middleware.ts`):**
   - `login()` and `quickLogin()` contain hardcoded `DEV_ACCOUNTS` (`owner@dariya.ma`, `admin@dariya.ma`, `agent@dariya.ma`, `provider@dariya.ma`, etc.) and shared test passwords (`[redacted]`, `[redacted]`) that bypass Supabase Auth entirely and issue an **unsigned, unencrypted JSON cookie (`dariya_dev_session`)** accepted by `middleware.ts` and `currentUser()` (`src/lib/auth.ts`) **before** checking Supabase.
   - `LoginForm.tsx` renders 1-click login buttons for all 4 roles (including `admin`) directly on `/login` in production.
   - Anyone can forge or use the `dariya_dev_session` cookie or click the Admin button on `/login` to gain `admin` portal access unless disabled.

2. **Schema-Query Mismatch Breaking Inspection Pages & PDF Reports (`inspections.report`):**
   - `src/app/api/reports/inspection/route.ts`, `src/app/owner/inspections/page.tsx`, `src/app/agent/dashboard/page.tsx`, `src/app/agent/assignments/page.tsx`, and `src/app/agent/inspections/page.tsx` select `report` from `public.inspections`.
   - None of the 6 migrations (`001`–`006`) define a `report` column on `inspections` (the column is named `findings`). Against a live Postgres/Supabase database, PostgREST rejects these queries.

3. **Missing RLS Policy Breaking Notification Read-Marking (`notifications`):**
   - `001_initial.sql` defines `SELECT` and `INSERT` policies on `notifications`, but **no `UPDATE` policy**. `markNotificationRead()` and `markAllNotificationsRead()` in `src/actions/data.ts` are silently blocked by RLS on a real database.

4. **Missing Automated Tests & CI, Plus Real-World Operational Gaps:**
   - Zero unit, integration, RLS, or E2E Playwright tests exist (`scripts/test-css.js` fails with `ERR_INVALID_URL`).
   - No live email delivery (SMTP/Resend), no WhatsApp integration, no payment gateway (CMI/Stripe), and hardcoded placeholder bank RIB (`007 640 0001234567890123 45`) and testimonials on `/`.

---

## 2. Production Readiness Score Summary

| Category | Score (0–100) | Status | Key Evidence |
|---|---:|---|---|
| Architecture | 74 | Verified | Clean Next.js 15 App Router + Supabase SSR + Zod, but legacy `/app/*` duplicates `/owner/*` and dev-cookie auth pollutes prod |
| Authentication | 25 | Verified (Critical Risk) | Hardcoded `DEV_ACCOUNTS`, 1-click admin login on `/login`, unsigned `dariya_dev_session` cookie |
| Authorization | 58 | Verified | Strong SQL RLS in `001`–`006`, but bypassed by dev cookie; `notifications` missing `UPDATE` RLS; `deleteDocument` lacks explicit property ownership check if admin |
| Database | 68 | Verified | 6 migrations with good RLS & `SECURITY DEFINER` RPCs; `inspections.report` mismatch; `004`/`005`/`006` not yet verified applied in prod |
| Owner Dashboard | 62 | Verified | Complete UI + server actions; `/owner/inspections` breaks on `report` col; `/owner/settings` fakes active Care plan & shows placeholder RIB |
| Administrator Dashboard | 66 | Verified | Rich operational queues, title verification, payment reconciliation; lacks user role/suspension UI and audit log viewer |
| Field Agent Dashboard | 45 | Verified | 10-zone checklist & evidence upload exist, but all 3 inspection pages query non-existent `inspections.report` |
| Service Provider Dashboard | 55 | Verified | Itemized quotes & job transitions work, but `provider/history` queries `status = 'accepted'` (DB only allows `'approved'`) and hardcodes `5.0 / 5` rating |
| Property Management | 65 | Verified | Registration, verification queue, emergency limits, co-owner fields; no key custody tracking or geographic Tangier enforcement |
| Inspections | 52 | Verified | Atomic 10-zone + media gate in `finalize_inspection` RPC is strong; broken by `report` column bug in UI/API |
| Maintenance | 70 | Verified | Strong state machine (`advance_maintenance`, `decide_maintenance_quote`); missing quote revisions, provider invoices, dispute workflow |
| Rentals | 58 | Verified | Admin tenant/contract creation + owner expiry alerts; missing lease termination, move-in/out linkage, rent receipt PDFs, overdue automation |
| Financial Management | 60 | Verified | Ledger + CSV export + `manual_payments` + `utility_bills`; no real payment gateway, no receipt uploads on `manual_payments` UI |
| Documents | 68 | Verified | Private bucket, 5-min signed URLs, title deed vs utility distinction; no category-level ACLs or retention/expiry alerts |
| Subscriptions | 40 | Verified | Plan table + manual payment linkage exist; no self-serve signup/upgrade/cancel flow; `/owner/settings` hardcodes fallback plan |
| Notifications | 45 | Verified | DB triggers + in-app center exist; `UPDATE` RLS missing; no email/WhatsApp worker |
| Security | 30 | Verified (Critical Risk) | Dev auth backdoor, XSS in HTML report (`src/app/api/reports/inspection/route.ts`), no rate limiting, CSP/headers absent |
| Testing | 10 | Verified | `typecheck` & `build` pass, `verify-structure.mjs` passes; 0 automated functional/RLS/E2E tests; `test-css.js` broken |
| Deployment | 55 | Partially Verified | `https://dariya-phi.vercel.app/` returns HTTP 200 on `/` and `/login` without "Supabase non configuré"; DB migrations & `SUPABASE_SECRET_KEY` status in Vercel unverified |
| Localization | 45 | Verified | `fr` default, `en`/`ar` RTL direction switch; `i18n.ts` has only 27 keys while 95%+ of UI is hardcoded French/English |
| Real-World Operations | 35 | Verified | Honest disclaimers added, but no key custody log, no agent/artisan KYC storage, no CNDP/Law 09-08 legal sign-off |

**Overall Weighted Readiness:** **50 / 100** — *Suitable only for controlled internal testing after fixing P0 blockers; NOT ready for Tangier pilot customers.*

---

## 3. Recommended Next Development Phase (Immediate Priorities)

1. **P0.1 — Remove Auth Backdoor:** Remove `DEV_ACCOUNTS`, `quickLogin`, and `dariya_dev_session` fallback from production (`src/actions/auth.ts`, `src/lib/auth.ts`, `src/middleware.ts`, `src/components/auth/LoginForm.tsx`).
2. **P0.2 — Fix Schema/Query Mismatches:** Replace `report` with `findings` in all 5 inspection files; fix `status = 'approved'` in `src/app/provider/history/page.tsx`; add `UPDATE` RLS policy on `notifications` in a new `007_audit_fixes.sql` migration.
3. **P0.3 — Fix XSS in Inspection HTML Report:** Escape all interpolated user/DB strings in `src/app/api/reports/inspection/route.ts`.
4. **P0.4 — Verify Live Supabase Project:** Confirm migrations `001`–`007` are applied to the Vercel-connected Supabase project, verify `SUPABASE_SECRET_KEY` is set in Vercel, and run multi-role RLS isolation tests.
