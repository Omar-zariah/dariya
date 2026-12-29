# 02 — Files Changed in Phase 1

## Created Files
- `supabase/migrations/007_audit_fixes.sql` — `inspection_media.created_at`, `profiles.is_suspended`, `notifications` `UPDATE` RLS, `update_owner_property_details` RPC, `create_maintenance_from_inspection` RPC, verified title-deed delete protection.
- `supabase/migrations/008_invitations_inquiries.sql` — `user_invitations` and `contact_inquiries` tables with admin-only RLS.
- `src/lib/rate-limit.ts` — Sliding-window rate limiter for auth and contact inquiries.
- `src/lib/security.ts` — `escapeHtml`, `validateFileSignature` (magic bytes), `isTrustedStorageUrl`.
- `src/actions/admin-users.ts` — `createInvitation`, `acceptInvitation`, `toggleUserSuspension`, `submitContactInquiry`, `updateInquiryStatus`.
- `src/app/invite/page.tsx` — Single-use admin invitation acceptance page.
- `src/components/portals/portal-boundaries.tsx` — Shared `PortalLoading` and `PortalError` components.
- `src/app/{owner,admin,agent,provider}/{loading,error}.tsx` (8 files) — Portal loading/error boundaries.
- `scripts/check-schema-compat.mjs` — Automated SQL migration & code compatibility check.
- `vitest.config.ts`, `tests/security.test.ts`, `tests/status.test.ts`, `tests/rls-integration.mjs` — Automated test suite.
- `.github/workflows/ci.yml` — GitHub Actions CI pipeline.

## Modified Files
- `src/lib/auth.ts` — Removed `dariya_dev_session` fallback and `user_metadata.role` inference; added `is_suspended` enforcement.
- `src/actions/auth.ts` — Removed `DEV_ACCOUNTS`, `quickLogin`, test password bypasses, and `email_confirm: true`; added rate limiting & suspension checks.
- `src/middleware.ts` — Removed `dariya_dev_session` bypass; deletes obsolete cookie; enforces `is_suspended` and role prefixes; added `/invite` to public routes.
- `src/components/auth/LoginForm.tsx` — Removed 1-click role login buttons and hardcoded test passwords.
- `src/actions/data.ts` — Wired `update_owner_property_details` & `create_maintenance_from_inspection` RPCs; added `validateFileSignature`; fixed `deleteDocument` & `recordUtilityBill` authz; removed `"certifié"` from inspection notification.
- `src/app/api/reports/inspection/route.ts` — Removed `report` column, added `escapeHtml` & `isTrustedStorageUrl`, replaced misleading fallbacks.
- `src/app/owner/inspections/page.tsx`, `src/app/agent/dashboard/page.tsx`, `src/app/agent/assignments/page.tsx`, `src/app/agent/inspections/page.tsx` — Removed non-existent `report` column & invalid inspection statuses.
- `src/app/provider/history/page.tsx` — Fixed `'accepted'` -> `'approved'`, removed hardcoded `'5.0 / 5'` rating.
- `src/app/owner/settings/page.tsx` — Removed fake active `"DARIYA Care"` fallback and placeholder bank RIB.
- `src/app/provider/settings/page.tsx` — Removed unverified `"Assurance RC Pro active"` claim.
- `src/app/page.tsx` — Replaced fictional testimonials & placeholder phone; wired real `submitContactInquiry` form.
- `src/app/admin/customers/page.tsx` — Added admin invitation form, invitation history, and user suspension toggle.
- `src/app/admin/support/page.tsx` — Added public `contact_inquiries` management queue.
- `next.config.ts` — Added CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`.
- `scripts/test-css.js` — Fixed URL resolution and non-zero exit code on failure.
- `package.json` — Added `vitest` devDependency and `test:*` scripts.
