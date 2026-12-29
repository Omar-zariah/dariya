# 06 — RLS & Multi-Role Isolation Tests

## Execution Status: **BLOCKED (Isolated Test Database Credentials Not Provided)**

An automated multi-role RLS & RPC test script was created at `tests/rls-integration.mjs` (`npm run test:rls`).
When executed without `TEST_SUPABASE_URL`, `TEST_SUPABASE_ANON_KEY`, and `TEST_SUPABASE_SECRET_KEY`, it intentionally exits with code `2` and refuses to run against production or fake test results.

### Output Observed
```text
> dariya-platform@0.1.0 test:rls
> node tests/rls-integration.mjs

BLOCKED: Isolated test database credentials (TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY, TEST_SUPABASE_SECRET_KEY) not configured.
Refusing to run against production or fake test results.
```

### Scenarios Covered by `tests/rls-integration.mjs` (Ready to Run Once Staging DB Set)
1. Owner A cannot escalate `profiles.role` to `'admin'`.
2. Owner A creates a property; Owner B cannot read it.
3. Owner A updates emergency details via `update_owner_property_details` RPC; Owner B is rejected.
4. Unassigned agent cannot read Owner A's property.

### How to Execute Against Staging
```powershell
$env:TEST_SUPABASE_URL="https://<staging-ref>.supabase.co"
$env:TEST_SUPABASE_ANON_KEY="<staging-anon-key>"
$env:TEST_SUPABASE_SECRET_KEY="<staging-service-role-key>"
npm run test:rls
```
