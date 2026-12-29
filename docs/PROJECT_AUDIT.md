# DARIYA engineering audit · 29 December 2026
This is the original baseline. See [Phase 2 remediation](SECURITY_PHASE_2.md) for subsequent code changes and remaining external checks.
**Decision: hold the Tangier pilot.** The app builds and anonymous account navigation works. The highest priorities are database-enforced payment integrity, dependency remediation and proof of tenant isolation. No production changes or redesign were made.

## Baseline and scope
Branch phase-1-security-stabilization had 66 staged files (+3,684 / −731) including CI, tests, reports and migrations. Review covers the working tree including those changes. Earlier docs/audit and docs/phase-01 reports are historical evidence. This is a source and local runtime review, without production inspection or penetration testing.

Node 24.19.0, npm 10.5.0, Next 15.5.27 App Router, React and React DOM 19.3.0, TypeScript 5.9.3, Tailwind 3.4.19, PostCSS 8.5.35, Supabase SSR 0.6.1 and JS 2.117.2, Zod 3.25.76, React Hook Form 7.89.0, resolvers 5.9.1, Lucide 0.468.0, Recharts 2.15.4 and Vitest 5.1.2. npm ls also reported extraneous @emnapi/runtime and @img/sharp-wasm32. Compare a clean CI install before pruning.

## Findings in release order
1. **P0 · Payment integrity.** Migration 006 grants inserts with owner matching but leaves status and verification fields unconstrained by that policy. See [database evidence](DATABASE.md). Live policy state is unknown.
2. **P0 · Dependencies.** npm audit returned one critical, two high and two moderate findings. Production-only audit named Next critical, PostCSS and Zod high, semver moderate. Full audit also listed postcss-selector-parser. These are registry classifications. Runtime applicability needs review. Review patched ranges, avoid forced upgrades and test Zod compatibility separately. Visual tool audit returned zero.
3. **P0 · Access assurance.** No isolated credentials in this environment. RLS, storage, export and role enforcement remain unproved. verify-login.js contains a password literal. Review that and tracked seed/reset utilities privately and rotate any real credentials. No account scripts ran.
4. **P1 · Identity and reliability.** src/actions/admin-users.ts around 125–155 awaits profile, provider and invitation writes without checking returned errors. An Auth account may survive partial provisioning. Use a transaction for database writes, idempotent recovery for Auth and checked outcomes before reporting success. Rate limiting in src/lib/rate-limit.ts is process-local. Enforce shared limits and expiry before scaling.
5. **P1 · Public journey.** The landing page exceeds the phone viewport by more than a screen width at 375. Contrast and mixed-language content affect onboarding. Static example financial states need clearer labeling.
6. **P2 · Efficiency.** Duplicate plan queries, unbounded totals and overlapping portals raise maintenance and correctness costs. See [architecture](ARCHITECTURE.md).

## Scorecard
Judgment scores reflect observed implementation quality and risk. 90+ requires strong validation, 70–89 solid with gaps, 50–69 material work and below 50 major blockers. Public UI scores exclude signed-in areas.

|Category|/100|Evidence|
|---|---:|---|
|UI design|64|Distinct house imagery and strong heading hierarchy, inconsistent shells and brand tokens|
|User experience|56|Signup and recovery links work, language switches within journeys|
|Mobile experience|38|Account pages fit, homepage overflows at four widths|
|Frontend architecture|67|Server components and reusable portal primitives, parallel route trees and inline layout rules|
|Backend architecture|58|Server actions and role guards, unchecked privileged writes|
|Database|55|Eight migrations, RLS and RPCs, incomplete payment constraints|
|Code quality|61|Typecheck passes, duplicate fetches, broad types and inconsistent error handling|
|Performance|54|Static estimate from 103 kB shared JS and redundant queries. Field vitals unverified|
|Accessibility|49|Heading structure works, contrast and reflow failures. Screen readers unverified|
|Security practices|44|Headers, file validation and role checks, dependency and authorization risks|
|SEO|42|Root metadata and manifest, generic English copy, no dedicated sitemap or robots file found|
|Scalability|47|Parallel reads help, instance-local throttling and unbounded reporting queries|
|Testing|43|Seven unit tests and static CI checks, no demonstrated live multi-role gate|
|Documentation|72|Extensive brief, plan and handovers, outdated README migration sequence|
|Production readiness|30|Build passes, release gates include isolation, SMTP, payment integrity and operational verification|

## Evidence and next phase
- [Product and implemented features](PROJECT_OVERVIEW.md) · [Development](DEVELOPMENT_GUIDE.md) · [Tests](TESTING.md)
- [Visual findings](UI_UX_AUDIT.md) · [Design proposal](DESIGN_SYSTEM.md) · [Tool and MCP inventory](SKILLS_AND_MCP.md)
- [Roadmap](ROADMAP.md) · [P0–P3 checklist](TASKS.md)

Changed AGENTS.md and added these eleven documents, five .agents/skills folders and tools/visual with manifest, lockfile, ignore rules and review script. Local screenshots and results are ignored. No application, migration, global configuration or root dependency edits. Next increment should close P0 gates in isolated development before expanding the pilot.
