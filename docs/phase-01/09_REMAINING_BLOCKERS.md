# 09 — Remaining Blockers & Incomplete Criteria

Phase 1 code remediation is complete on branch `phase-1-security-stabilization`, **but Phase 1 cannot be marked 100% signed-off until these external/verification blockers are cleared**:

1. **BLOCKED — Isolated Staging Database & Multi-Role RLS Execution:** `npm run test:rls` requires `TEST_SUPABASE_URL`, `TEST_SUPABASE_ANON_KEY`, and `TEST_SUPABASE_SECRET_KEY` to execute live Postgres RLS isolation tests.
2. **BLOCKED — Live Email Delivery (SMTP):** Supabase Custom SMTP is not verifiable from the repo; real email verification and password reset delivery remain unverified end-to-end.
3. **NOT EXECUTED — Migrations `007` & `008` in Production:** Requires owner execution in Supabase SQL Editor after taking a backup.
4. **NOT EXECUTED — Browser E2E Suite (Playwright):** Unit & schema tests pass, but full browser E2E flows across all 4 roles have not been executed against a live DB.
5. **OPEN BUSINESS DECISIONS:** Official corporate RIB/company registration (for `/owner/settings`), Tangier contact phone number, and Moroccan legal/CNDP privacy policy review.
