# 09 — Security Audit

## Findings Summary

| ID | Severity | Title | Location |
|---|---|---|---|
| SEC-01 | **CRITICAL** | Unauthenticated Admin/Role Bypass via `dariya_dev_session` & `quickLogin` | `src/actions/auth.ts`, `src/lib/auth.ts`, `src/middleware.ts`, `src/components/auth/LoginForm.tsx` |
| SEC-02 | **HIGH** | Reflected/Stored HTML Injection (XSS) in Printable Inspection Report | `src/app/api/reports/inspection/route.ts` |
| SEC-03 | **HIGH** | Email Ownership Verification Bypassed in `signup()` | `src/actions/auth.ts:228-235` |
| SEC-04 | **MEDIUM** | Missing `UPDATE` RLS Policy on `notifications` | `supabase/migrations/001_initial.sql:240-242` |
| SEC-05 | **MEDIUM** | `deleteDocument` Relies on `doc.uploaded_by` Instead of Property Ownership | `src/actions/data.ts:891` |
| SEC-06 | **MEDIUM** | No Rate Limiting / Brute-Force Protection on Auth & Server Actions | `src/actions/auth.ts`, `src/actions/data.ts` |
| SEC-07 | **LOW** | Missing Security Headers (CSP, `X-Frame-Options`, `X-Content-Type-Options`) | `next.config.ts` |
| SEC-08 | **LOW** | `dangerouslySetInnerHTML` Inline Script in Root Layout | `src/app/layout.tsx:16` |

---

## Detailed Analysis

### SEC-01 (CRITICAL): Production Auth Bypass via `dariya_dev_session`
- **Mechanism:** `LoginForm.tsx` exposes 1-click buttons for Owner, Admin, Agent, and Provider that invoke `quickLogin()`. `quickLogin()` sets an unsigned JSON cookie `dariya_dev_session` without checking a password or Supabase. Both `middleware.ts` and `currentUser()` (`src/lib/auth.ts`) check `dariya_dev_session` **before** Supabase Auth.
- **Impact:** Anyone on `https://dariya-phi.vercel.app/login` can click "Admin" (or forge a `dariya_dev_session={"id":"...","role":"admin"}` cookie) to pass `requireRole(['admin'])` in Next.js. While Supabase RLS blocks user-scoped queries without a JWT, server actions that call `supabaseAdmin()` (service role) after `requireRole(['admin'])` would execute with full database bypass if `SUPABASE_SECRET_KEY` is configured.

### SEC-02 (HIGH): Stored XSS in `/api/reports/inspection`
- **Mechanism:** `src/app/api/reports/inspection/route.ts` builds raw HTML using template literals interpolating `property.name`, `property.address`, `ownerProfile.full_name`, `inspection.findings`, `check.notes`, and `p.caption` directly without HTML-escaping (`&`, `<`, `>`, `"`, `'`), and returns `Content-Type: text/html`.
- **Impact:** Any script payload stored in property name, address, checklist notes, or photo caption executes in the origin of `dariya-phi.vercel.app` when an owner or admin opens the printable report.

### SEC-03 (HIGH): Auto-Confirming Emails on Signup
- **Mechanism:** `src/actions/auth.ts:229-234` calls `admin.auth.admin.updateUserById(signUpData.user.id, { email_confirm: true })` immediately after `signUp()` and logs the user in.
- **Impact:** Allows account creation with arbitrary unverified email addresses.

### SEC-05 (MEDIUM): `deleteDocument` Authorization Check
- `src/actions/data.ts:891` checks `doc.uploaded_by !== user.id`, whereas RLS (`001_initial.sql:232`) checks `owns_property(property_id) or is_admin()`. Should verify property ownership consistently.

### Secret Management (Verified Good)
- `SUPABASE_SECRET_KEY` is only referenced in `src/lib/supabase/admin.ts` (server-side) and CLI helper scripts (`reset-passwords.js`, `seed-admin-users.js`, now scrubbed to read `process.env`).
- `.env.local` is in `.gitignore`. No secrets found in `src/components/` or `NEXT_PUBLIC_*` vars.
- CSV export (`/api/reports/finance/route.ts:12`) properly neutralizes CSV formula injection (`=`, `+`, `-`, `@`).
