# 07 — Functional Test Report (Phase 1)

## 1. Executed & Verified Checks

| Check | Command | Result | Evidence |
|---|---|---|---|
| TypeScript Check | `npm run typecheck` | **PASS** (Exit 0) | 0 errors across all 52 routes & actions |
| Unit Tests | `npm run test:unit` | **PASS** (7/7 tests) | `tests/security.test.ts` (4/4), `tests/status.test.ts` (3/3) |
| Schema & Auth Check | `npm run test:schema` | **PASS** (Exit 0) | 8 migrations scanned; confirmed `inspections.report` & `DEV_ACCOUNTS`/`quickLogin` removed |
| Structure Check | `npm run test:structure` | **PASS** (Exit 0) | `21/21 required files verified` |
| Production Build | `npm run build` | **PASS** (Exit 0) | `52/52` routes compiled; Middleware `94.2 kB` |
| Isolated RLS Suite | `npm run test:rls` | **BLOCKED** (Exit 2) | Missing isolated staging `TEST_SUPABASE_*` env vars |
| CSS Check | `npm run test:css` | **NOT EXECUTED** | Requires running local dev server against valid Supabase env |
| Live Browser E2E (Playwright) | — | **NOT EXECUTED** | Playwright not installed; requires isolated staging DB + SMTP |
