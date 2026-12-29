# 11 — Production Deployment Audit

**Target Production URL:** `https://dariya-phi.vercel.app/`

## 1. Verified Deployment Checks
- **HTTPS & Live Routing (`2026-12-11`):**
  - `GET https://dariya-phi.vercel.app/` → **HTTP 200 OK** (124,043 bytes).
  - `GET https://dariya-phi.vercel.app/login` → **HTTP 200 OK**, does **not** contain `"Supabase non configuré"`, confirming `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are configured in Vercel.
- **Local Production Build (`npm run build`):**
  - Compiled cleanly in 14.6s (`next build`, Next.js 15.5.27), 51/51 routes generated, middleware bundle `94 kB`.

## 2. Unverified Items (External Vercel / Supabase Dashboard Access Unavailable)
- Whether `SUPABASE_SECRET_KEY` and `NEXT_PUBLIC_SITE_URL=https://dariya-phi.vercel.app` are set in Vercel Environment Variables.
- Whether migrations `004`, `005`, and `006` have been executed on the production Supabase database (historically `README.md` only listed `001`–`003`).
- Supabase Auth **Site URL** and **Redirect URLs** (`https://dariya-phi.vercel.app/auth/callback`).
- Supabase **Custom SMTP** / email rate limits (built-in Supabase email is capped at ~2 emails/hour on free tier).
- Database backup / Point-in-Time Recovery (PITR) configuration.
- Staging environment separation (currently no dedicated staging branch/Supabase project documented).
- CI/CD automated test gates (no `.github/workflows/` exists in repository).
- Error monitoring (no Sentry or log drain configured).
