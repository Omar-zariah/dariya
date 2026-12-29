# 02 — Current Technical Architecture

## 1. Verified Technology Stack

Measured directly from `package.json`, `next.config.ts`, `tsconfig.json`, and `src/`:

| Layer | Technology / Version | Evidence |
|---|---|---|
| Framework | Next.js `^15.5.3` (installed `15.5.27`, App Router) | `package.json`, `next build` output |
| UI Runtime | React `^19.1.1`, React DOM `^19.1.1` | `package.json` |
| Language | TypeScript `^5.9.2` (`tsc --noEmit`) | `package.json`, `tsconfig.json` |
| Styling | Tailwind CSS `^3.4.17`, PostCSS `^8.5.6`, custom CSS tokens in `src/app/globals.css` | `package.json`, `src/app/globals.css` |
| Icons | `lucide-react` `^0.468.0` | `package.json` |
| Validation | `zod` `^3.25.76` (installed; `react-hook-form` & `recharts` in `package.json` but unused in `src/`) | `package.json` |
| Backend / BaaS | Supabase (`@supabase/supabase-js` `^2.57.0`, `@supabase/ssr` `^0.6.1`) | `src/lib/supabase/*.ts` |
| Database | PostgreSQL (Supabase) with RLS + `SECURITY DEFINER` PL/pgSQL RPCs & triggers | `supabase/migrations/001..006` |
| Storage | Supabase Storage (private buckets `property-files`, `inspection-evidence`) | `001_initial.sql`, `003_inspection_evidence.sql` |
| Hosting | Vercel (`https://dariya-phi.vercel.app/`) | User deployment & live HTTP probe |
| Email | Supabase built-in Auth emails only (no custom SMTP/Resend/Postmark configured in repo) | `src/actions/auth.ts` |
| Payments | Manual offline declaration + admin reconciliation (`manual_payments` table); no Stripe/CMI SDK | `006_end_to_end_hardening.sql`, `src/actions/data.ts` |
| Background Jobs / Cron | None implemented (`pg_cron` / Edge Functions noted as future in `005_schema_improvements.sql`) | `005_schema_improvements.sql` |
| Monitoring / Logging | `console.error` only; no Sentry, Datadog, or structured logger | `src/lib/activity.ts` |

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    Browser["Browser (Owner / Admin / Agent / Provider)"] -->|HTTPS| MW["Next.js Middleware (src/middleware.ts)"]
    MW -->|Checks dariya_dev_session cookie OR Supabase auth.getUser| AppRouter["Next.js 15 App Router (SSR Pages + Server Actions)"]
    
    AppRouter -->|src/lib/supabase/server.ts (Anon Key + User Cookies)| SupaAuth["Supabase Auth"]
    AppRouter -->|RLS-enforced queries & RPCs| SupaDB[("Supabase Postgres (public.*)")]
    AppRouter -->|Signed URLs & Uploads| SupaStore[("Supabase Storage (private buckets)")]
    
    AppRouter -->|src/lib/supabase/admin.ts (SUPABASE_SECRET_KEY)| SupaAdmin["Supabase Service Role"]
    SupaAdmin -->|Bypass RLS for activity_logs, notifications, auto-expense| SupaDB
    
    AppRouter -->|GET /api/reports/finance| CSV["CSV Ledger Export"]
    AppRouter -->|GET /api/reports/inspection| HTMLPrint["Printable HTML Report"]
    AppRouter -->|GET /api/locale| Cookie["dariya_language Cookie"]
```

---

## 3. Architectural Strengths

- **Defense-in-Depth Schema Design:** Core invariants (`decide_maintenance_quote`, `advance_maintenance`, `add_inspection_check`, `finalize_inspection`) are enforced in Postgres `SECURITY DEFINER` functions with row-level locks (`FOR UPDATE`) and `auth.uid()` checks.
- **Server-Side Mutations:** Mutations run through Next.js Server Actions (`src/actions/data.ts`, `src/actions/auth.ts`) with Zod validation and `requireRole()`/`currentUser()` guards.
- **Private Storage Isolation:** Both `property-files` and `inspection-evidence` buckets are `public = false` with RLS policies on `storage.objects` and short-lived signed URLs (300s–3600s).

---

## 4. Architectural Weaknesses & Technical Debt

1. **Duplicate Legacy Route Tree (`/app/*` vs `/owner/*`):**
   - `src/app/app/` contains 11 routes (`/app`, `/app/admin`, `/app/properties`, `/app/maintenance`, `/app/inspections`, `/app/finances`, `/app/documents`, `/app/profile`, `/app/support`) from an earlier single-portal design.
   - `src/middleware.ts` redirects `/app` when `dariya_dev_session` is set, and redirects authenticated users to `roleHome()`, but `/app/*` remains accessible in `src/app/app/` and uses outdated `/app/*` links and English UI.
2. **Unused Dependencies:**
   - `recharts` (`^2.15.4`), `react-hook-form` (`^7.62.0`), and `@hookform/resolvers` (`^5.2.2`) are installed in `package.json` but not used anywhere in `src/`.
3. **Auth Dual-Path Debt:**
   - `src/lib/auth.ts`, `src/actions/auth.ts`, and `src/middleware.ts` mix real Supabase Auth with an unsigned `dariya_dev_session` JSON cookie.
   - Meanwhile, API routes (`/api/reports/finance`, `/api/reports/inspection`) only check `db.auth.getUser()`, creating inconsistent auth behavior between SSR pages and API routes.
4. **Silent Failure Pattern in `src/lib/activity.ts`:**
   - `recordActivity()`, `notifyUser()`, and `notifyAdmins()` silently no-op if `SUPABASE_SECRET_KEY` is missing (`if (!admin) return;`) and swallow errors with `console.error`, so audit logs and notifications can silently drop without operator visibility.
5. **Unbounded Queries (No Pagination):**
   - Most dashboard queries (`properties`, `maintenance_requests`, `inspections`, `documents`, `profiles`) fetch full tables without `.limit()` or pagination.
6. **Legacy Static Prototype & Root Utility Scripts:**
   - `legacy-prototype/` is preserved intentionally per `AGENTS.md`.
   - Root scripts `reset-passwords.js`, `seed-admin-users.js`, and `verify-login.js` sit at repo root rather than `scripts/`.
