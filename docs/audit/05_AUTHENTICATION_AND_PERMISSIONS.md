# 05 — Authentication & Permissions Audit

## 1. Authentication Flow Audit

### Critical Finding: Hardcoded Dev Auth Bypass in Production (`CRITICAL`)
Three files implement a local development bypass that is **active in production**:
1. **`src/actions/auth.ts`:**
   - `DEV_ACCOUNTS` (lines 13–44) maps 6 emails (`omarzaryah@gmail.com`, `owner@dariya.ma`, `omarzariah.dev@gmail.com`, `admin@dariya.ma`, `agent@dariya.ma`, `provider@dariya.ma`) to hardcoded UUIDs and roles (`owner`, `admin`, `agent`, `provider`).
   - `quickLogin()` (lines 69–105) immediately sets an **unsigned JSON cookie** `dariya_dev_session` (`httpOnly: true, sameSite: 'lax'`) for any `DEV_ACCOUNTS` email **without checking any password or calling Supabase**.
   - `login()` (lines 136–146) has a fast-path: if `known && (password === '[redacted]' || password === '[redacted]')`, it sets `dariya_dev_session` and skips Supabase completely. Even for unknown emails, if `isTestPassword` is true and Supabase fails, it creates an `owner` dev session.
2. **`src/lib/auth.ts`:**
   - `currentUser()` (lines 17–49) checks `dariya_dev_session` **before** calling `db.auth.getUser()`, trusting the raw JSON inside the cookie without signature verification.
3. **`src/middleware.ts`:**
   - Lines 31–54 check `dariya_dev_session` **before** Supabase auth and allow access to `/admin/*`, `/agent/*`, `/provider/*`, `/owner/*` based on `devSession.role`.
4. **`src/components/auth/LoginForm.tsx`:**
   - Lines 87–175 expose 4 "Connexion 1-Clic" buttons (including **Admin**) and print the shared password `[redacted]` directly on the public `/login` page!

**Impact:** Any visitor on `https://dariya-phi.vercel.app/login` can click the Admin button and enter `/admin/dashboard` as `admin` (note: while Supabase RLS still blocks database writes if there is no real Supabase JWT, the attacker gains access to admin UI routes, and if any server action uses `supabaseAdmin()` after `requireRole(['admin'])`, they could trigger privileged service-role operations!).

---

## 2. User Management & Onboarding Audit

| Flow | Implementation | Status | Gaps / Risks |
|---|---|---|---|
| **Registration (`/signup`)** | `signup()` in `src/actions/auth.ts` + `on_user_created` trigger (`001_initial.sql`) | Implemented | Trigger forces `role = 'owner'`; good. However, `signup()` has a dev-cookie fallback if Supabase throws, and `admin.auth.admin.updateUserById(..., { email_confirm: true })` auto-confirms emails without user verification! |
| **Login / Logout** | `login()`, `quickLogin()`, `logout()` | Broken (Security) | Remove `DEV_ACCOUNTS` / `quickLogin` / `dariya_dev_session` |
| **Email Verification** | `/auth/callback/route.ts` exchanges code | Bypassed | `signup()` uses `supabaseAdmin()` to auto-confirm email (`email_confirm: true`), defeating email ownership verification |
| **Password Recovery** | `/forgot-password`, `/reset-password` | Implemented | No rate-limiting; `updatePassword` swallows network errors and redirects with success notice |
| **Session Management** | `@supabase/ssr` cookies + `middleware.ts` + `proxy.ts` | Implemented | `src/lib/supabase/proxy.ts` is unused (`middleware.ts` implements its own refresh) |
| **Account Settings** | `updateProfile()` in `src/actions/auth.ts` | Implemented | Updates `full_name`, `phone`, `country`. DB column grant (`001:165-166`) blocks `role` updates. |
| **User Invitations** | None | Not Implemented | No admin invite flow for agents/providers/admins |
| **Role Assignment** | SQL-only (`profiles.role`) | Secure at DB level | Safe against self-promotion (`revoke update on profiles`, `grant update(full_name,phone,country,language)`). First admin must be promoted in Supabase SQL Editor or via `seed-admin-users.js` |
| **Account Suspension** | None | Not Implemented | No `is_suspended` / `disabled_at` flag on `profiles` |

---

## 3. Role-Permission Matrix (Database RLS + Server Actions)

| Resource | Owner | Admin | Field Agent | Service Provider |
|---|---|---|---|---|
| **profiles** | Read/Update own (`full_name, phone, country, language` only) | Read all; update via service role | Read/Update own | Read/Update own |
| **properties** | Create (`pending_verification` only), Read own, Update details via action (**Wait: RLS `properties_update` only allows `is_admin()`!** See note below) | Full CRUD + Approve/Reject | Read assigned properties (`assigned_agent_id` or `inspections.agent_id`) | Read properties linked to assigned `maintenance_requests` (`004` policy) |
| **property_images** | Read/Insert/Delete own | Full CRUD | Read via `can_view_property` | Read via `can_view_property` |
| **documents** | Read/Insert/Delete own | Full CRUD + Verify | **Blocked** (`owner_or_admin` in `002`) | **Blocked** (`owner_or_admin` in `002`) |
| **tenants / rental_contracts** | Read own | Full CRUD | **Blocked** (`002`) | **Blocked** (`002`) |
| **rent_payments / expenses / utility_bills** | Read own (`utility_bills` has `grant insert` in `005:69`, but RLS `utility_bills_admin_write` only allows admin!) | Full CRUD | **Blocked** | **Blocked** |
| **manual_payments** | Read/Insert own (`pending`) | Read/Insert/Update (`confirmed`/`failed`/`refunded`) | **Blocked** | **Blocked** |
| **inspections** | Read own, Create (`requested`) | Full CRUD (schedule, assign, finalize, cancel) | Read assigned; Update only via `finalize_inspection` RPC | **Blocked** |
| **inspection_checklists / media** | Read own | Full CRUD | Read/Insert assigned (`requested`/`scheduled`) | **Blocked** |
| **maintenance_requests** | Read own, Create (`submitted`), Close (`completed -> closed` via RPC) | Full CRUD + Assign + Advance | Read assigned properties; Create from inspection (`001` policy requires `owns_property` or `is_admin()` — **BUG: agent cannot insert into `maintenance_requests`!**) | Read assigned requests; Advance `approved -> in_progress -> completed` via RPC |
| **maintenance_quotes** | Read own; Approve/Reject via `decide_maintenance_quote` RPC | Read/Insert | **Blocked** | Read/Insert (`pending`) for assigned requests if `verified = true` |
| **service_providers** | Read providers assigned to own properties | Full CRUD | **Blocked** | Read own |
| **notifications** | Read own (**Update `read_at` BROKEN — no RLS `UPDATE` policy**) | Read/Insert | Read own | Read own |
| **support_tickets** | Read/Create own (`open`) | Read/Update status | Read/Create own | Read/Create own |
| **activity_logs** | Read own property logs | Read all | **Blocked** | **Blocked** |

### Two Subtle RLS Bugs Discovered in Matrix Analysis
1. **`updatePropertyDetails` (`src/actions/data.ts:167`) vs `properties_update` RLS (`001_initial.sql:171`):**
   - `001_initial.sql:171` states: `create policy properties_update on public.properties for update to authenticated using(public.is_admin()) with check(public.is_admin());`.
   - Yet `updatePropertyDetails` uses the user's `db` client to let an **owner** save emergency limits, co-owners, and access notes on `/owner/properties/[id]`! Postgres RLS will reject this `UPDATE` for owners!
2. **`createMaintenanceFromInspection` (`src/actions/data.ts:306`) vs `request_create` RLS (`001_initial.sql:194-195`):**
   - `request_create` requires `public.owns_property(property_id) or public.is_admin()`.
   - When a **Field Agent** clicks "Signaler anomalie -> Maintenance" on `/agent/inspections`, Postgres RLS will reject the `INSERT`!
3. **`recordUtilityBill` (`src/actions/data.ts:1305`) vs `utility_bills_admin_write` RLS (`005_schema_improvements.sql:50-53`):**
   - `recordUtilityBill` allows owners (`currentUser()`), but `utility_bills` RLS only allows `public.is_admin()` to write.
