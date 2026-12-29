# 08 — Deployment & Configuration Status

## 1. Environment Variables Required (Vercel & Local)
- `NEXT_PUBLIC_SUPABASE_URL` — Active Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase anon/publishable key
- `SUPABASE_SECRET_KEY` — Server-only `service_role` key (required for `createInvitation`, `acceptInvitation`, `submitContactInquiry`, `activity_logs`, `notifications`, and auto-expense creation)
- `NEXT_PUBLIC_SITE_URL` — `https://dariya-phi.vercel.app` (used in `emailRedirectTo` and `/invite` links)

## 2. Deployment Status
- **Production (`https://dariya-phi.vercel.app/`):** Still running the pre-Phase-1 `main` commit (`phase-1-security-stabilization` branch was **NOT** auto-deployed, per Phase 1 rules).
- **Supabase Auth Settings Required (External Access Unavailable):**
  - Enable **Confirm email** in Authentication → Providers → Email.
  - Set **Site URL** to `https://dariya-phi.vercel.app`.
  - Add `https://dariya-phi.vercel.app/auth/callback` and `https://dariya-phi.vercel.app/invite` to **Redirect URLs**.
  - Configure **Custom SMTP** (e.g., Resend/Postmark) for reliable verification & password reset emails.
