# Phase 2 · local security remediation
This supersedes the dependency and database baseline in PROJECT_AUDIT.md. Preserve the original audit for comparison. No production changes are part of this work.

## Handoff
Start with scripts/database-preflight.sql in the Supabase SQL editor. It reads metadata only. These markers do not prove whole migrations ran. Compare the migration history with the files before selecting the next migration. Stop on missing prerequisites, partial migrations or PostgreSQL below 15. A complete 006 baseline needs 007, 008, 009 and 010 in order. A complete 008 baseline needs only 009 and 010. Apply in isolated development first, then rerun the preflight. No authenticated UPDATE privileges or INSERT privileges on payment status, reviewer, timestamps or proof path should remain. Keep payment review unavailable until the schema is compatible.

Local Docker could not complete the Supabase image pull. The live suite is also configured on a fresh GitHub Actions runner. Require a green isolated-supabase job before considering rollout. No hosted Supabase migration job is configured.

## Database rollout for isolated development
- Use a fresh disposable project. In 002 the reference to service_providers.id is now qualified so a clean install works. Existing databases should review their migration ledger and apply new migrations in sequence. Never replay 001–008 against an existing database. Migration 010 also replaces the affected policy. Review any schema drift in the six replaced RPCs.
- 009 restricts owner declarations to pending rows. Column grants exclude status, reviewer, timestamps, IDs and proof paths. Optional subscription and approved quote references must correspond to the owner and property. Manual payments are declarations. No settlement or transfer is performed. The administrator must reconcile independently.
- review_manual_payment locks one row, validates an active administrator, rejects self-review and illegal transitions, stamps the reviewer, activates a matching subscription on confirmation, logs the decision and creates a notification in one transaction. Pending can become confirmed or failed. Only confirmed can become refunded. Refunds record a decision only. No automatic entitlement reversal was introduced.
- 010 adds restrictive policies for suspended sessions, storage and intake, protects role boundaries in privileged workflows and switches active_contracts to invoker rights. The service role remains privileged. Check every server-side exception independently.
- Deploy compatible application and migration revisions together in isolated dev. Old clients that explicitly send protected fields will fail. Reconcile historical confirmations, account assignments, verification records and prior subscription activations independently. No existing records are reclassified by these migrations.

## Local checks
1. Use npm ci and run the checks in TESTING.md. npm run test:postgres creates a fresh in-memory PostgreSQL instance, supplies minimal auth and storage interfaces, applies all SQL files in lexical order and runs tests/rls.sql in a rollback-only transaction. No network or credentials are needed. The SQL file is exclusively for this harness.
2. For real service tests use a fresh local Docker environment with unused ports. From the project root run npm ci --prefix tools/db --ignore-scripts. In tools/db copy ../../supabase/migrations into supabase/migrations as a fresh ignored directory. Use only an empty project with the disposable identifier in config.jsonc. Do not reuse a linked or shared stack.
3. In tools/db run the local CLI from node_modules/.bin with the start options in .github/workflows/ci.yml. Keep its output private. From root run pwsh -NoProfile -File tools/db/test-local.ps1 in a dedicated process. The wrapper retrieves local credentials in memory. The test accepts only the literal IPv4 loopback origin on 54321 and rejects redirects. Stop only this stack with the same local CLI from tools/db.
4. The live suite creates random accounts, exercises owner, admin, agent and technician policies, checks private storage, payment rejection and suspension, and cleans up its own fixtures. It uses no existing account. A missing environment exits 2. Run browser journeys separately before pilot sign-off.

## Dependencies and account utilities
Next remains on 15.5.31. Zod 4.6.7 required a consent validator change. The Next PostCSS override points to the project's patched 8.5.35. Recheck this override with each framework upgrade. The root lockfile also updates semver and postcss-selector-parser. Recharts 2 remains a maintenance follow-up.

The three legacy root credential utilities now exit without network access. Prior literals were removed from working code and compatibility checks. This does not redact Git history, undo past exposure or rotate credentials. Have the authorized operator identify any real affected accounts, revoke exposed sessions and rotate compromised secrets before release. Do not print credentials, commit local CLI output, or rewrite shared history.

## Release gates
Review migrated grants and RLS against the intended non-production environment. Confirm external account remediation, historical payment reconciliation, operational proof checks and end-to-end browser behavior. Local tests cannot certify hosted configuration or a real financial transaction.
