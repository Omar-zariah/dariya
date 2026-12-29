# 04 — Database Migrations & Safe Deployment Plan

## 1. New Forward-Only Migrations Created
1. **`supabase/migrations/007_audit_fixes.sql`**
   - Adds `inspection_media.created_at` (nullable for historical rows so no timestamps are fabricated; `DEFAULT now()` for new uploads).
   - Adds `profiles.is_suspended`, `suspended_at`, `suspension_reason`.
   - Adds column-scoped `UPDATE (read_at)` grant and `notifications_update_own` RLS policy on `notifications`.
   - Adds `SECURITY DEFINER` RPC `update_owner_property_details(...)` with ownership check, `[0, 50000]` MAD limit validation, and `activity_logs` audit entry.
   - Adds `SECURITY DEFINER` RPC `create_maintenance_from_inspection(...)` deriving `property_id` server-side from the assigned inspection and blocking duplicate area submissions.
   - Updates `documents_delete` RLS policy to protect verified title deeds from owner deletion.
2. **`supabase/migrations/008_invitations_inquiries.sql`**
   - Creates `public.user_invitations` (admin-only RLS, SHA-256 `token_hash`, 72h expiry, single-use `accepted_at`).
   - Creates `public.contact_inquiries` (admin-only RLS, `new`/`contacted`/`qualified`/`closed` statuses).

## 2. Production Migration Execution Plan (Owner Action Required)
*(External Supabase SQL Editor access was unavailable in this session; do NOT run against production without taking a backup first.)*
1. **Backup:** Create a manual snapshot/backup in Supabase Dashboard before applying any migration.
2. **Verify Existing Migrations:** Check which of `001`–`006` are already applied (`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';`). Apply any missing migrations from `004`–`006` in numerical order.
3. **Apply Phase 1 Migrations:** Execute `007_audit_fixes.sql`, then `008_invitations_inquiries.sql` in the Supabase SQL Editor.
4. **Verify:** Run `SELECT proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace;` to confirm `update_owner_property_details` and `create_maintenance_from_inspection` exist, and verify `RLS` is enabled on `user_invitations` and `contact_inquiries`.
5. **Deploy App:** Deploy `phase-1-security-stabilization` to Vercel **only after** `007` and `008` are applied.
