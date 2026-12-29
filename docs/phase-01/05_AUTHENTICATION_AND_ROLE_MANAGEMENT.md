# 05 — Authentication & Role Management

## 1. Current Authentication Architecture
- **Supabase Auth Only:** `login()`, `signup()`, `logout()`, `requestPasswordReset()`, `updatePassword()`, and `/auth/callback` strictly use `@supabase/ssr` (`supabaseServer()`).
- **Profile & Suspension Resolution (`src/lib/auth.ts`):** `currentUser()` calls `db.auth.getUser()`, queries `public.profiles`, refuses to infer `role` from `user_metadata` (defaults missing profiles strictly to `'owner'`), and blocks any user with `is_suspended = true`.
- **Middleware (`src/middleware.ts`):** Refreshes Supabase session, deletes legacy `dariya_dev_session` cookies, redirects `/app/*` to `roleHome(role)`, and enforces `/owner`, `/admin`, `/agent`, `/provider` isolation.

## 2. Secure Provisioning of Roles
- **Initial Administrator:** Public signup always creates `'owner'` via `on_user_created` trigger. The first admin must be promoted once via privileged Supabase SQL Editor:
  `UPDATE public.profiles SET role = 'admin' WHERE id = '<trusted-user-uuid>';`
- **Agent / Provider / Additional Admin Invitations:**
  - Authenticated admins issue single-use 72-hour invitations on `/admin/customers` (`createInvitation`).
  - Only the SHA-256 hash (`token_hash`) is stored in `public.user_invitations`.
  - The recipient activates via `/invite?token=...` (`acceptInvitation`), which creates the Auth user, sets `profiles.role` from the verified invitation row, creates `service_providers` if `role = 'provider'`, and marks `accepted_at`.
- **Account Suspension:** Admins can suspend/reactivate accounts on `/admin/customers` (`toggleUserSuspension`). Enforced in both `middleware.ts` and `currentUser()`, immediately blocking even active sessions.
