# 03 — Security Remediation & Containment Report

## 1. Immediate Containment Assessment (`SEC-01`)
- **Vulnerability:** The currently deployed production revision on `https://dariya-phi.vercel.app/` (prior to Phase 1 deployment) still contains `DEV_ACCOUNTS`, `quickLogin()`, and `dariya_dev_session` cookie handling on `/login`.
- **Containment Action Required from Project Owner (Vercel Access Unavailable):**
  1. In **Vercel Dashboard → Project Settings → Deployment Protection** (or Environment Variables), restrict public access or immediately deploy `phase-1-security-stabilization` after applying migrations `007` and `008`.
  2. **Credential Rotation & Session Revocation:**
     - Rotate `SUPABASE_SECRET_KEY` in **Supabase Dashboard → Project Settings → API** if any previously exposed test credentials were used.
     - Delete or reset passwords for all legacy test accounts (`omarzaryah@gmail.com`, `owner@dariya.ma`, `omarzariah.dev@gmail.com`, `admin@dariya.ma`, `agent@dariya.ma`, `provider@dariya.ma`) in **Supabase Auth → Users**.
     - Revoke all active refresh tokens in Supabase Auth (or via `supabase.auth.admin.signOut(userId)`).
  3. **Log Review:** Inspect **Supabase Dashboard → Logs → Auth Logs & Postgres Logs** and `public.activity_logs` for any unexpected `admin` actions or `properties`/`manual_payments` mutations prior to remediation. *(No breach is claimed; external log access was unavailable during this phase).*

## 2. Security Findings Resolved in Code
- **SEC-01 (CRITICAL) — Auth Bypass Removed:** Deleted `DEV_ACCOUNTS`, `quickLogin()`, `dariya_dev_session` acceptance, and 1-click role buttons. `middleware.ts` and `actions/auth.ts` actively delete obsolete `dariya_dev_session` cookies.
- **SEC-02 (HIGH) — Stored XSS Remediated:** All dynamic fields in `src/app/api/reports/inspection/route.ts` are escaped with `escapeHtml()`, and image URLs are validated with `isTrustedStorageUrl()` (`https://*.supabase.co` only).
- **SEC-03 (HIGH) — Email Verification Enforced:** Removed `email_confirm: true` auto-confirmation from `signup()`.
- **SEC-04 (MEDIUM) — Notification RLS Fixed:** `007_audit_fixes.sql` restricts `UPDATE` on `notifications` to `read_at` for `user_id = auth.uid()`.
- **SEC-05 (MEDIUM) — Document Deletion Hardened:** `deleteDocument` verifies `properties.owner_id = user.id` and blocks owners from deleting verified title deeds (`007_audit_fixes.sql`).
- **SEC-06 (MEDIUM) — Rate Limiting Added:** `checkRateLimit()` guards `login`, `signup`, `requestPasswordReset`, `acceptInvitation`, and `submitContactInquiry`.
- **SEC-07 (LOW) — Security Headers Added:** `next.config.ts` sets `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS`.
- **Magic-Byte File Validation:** `validateFileSignature()` verifies PDF/PNG/JPEG/WebP file headers before upload to Supabase Storage.
