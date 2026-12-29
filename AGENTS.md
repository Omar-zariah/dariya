# DARIYA — instructions for Antigravity agents

## Read first
1. `docs/MASTER-PRODUCT-BRIEF.txt` = owner-provided product specification. Treat it as the product North Star.
2. `README.md` = real MVP implementation status and setup.
3. `docs/ANTIGRAVITY-BUILD-PLAN.md` = ordered milestones, acceptance tests, blockers.
4. `supabase/migrations/*.sql` = authoritative schema, RLS and secure workflows. Never bypass these in UI code.
5. `legacy-prototype/` = old offline illustrative demo, not a production backend. Keep it for reference, not live auth.

## Rules
- Build **Version 1 first**, city: Tangier. Do NOT build a marketplace.
- Stack: Next.js 15 App Router, React 19, TypeScript, Tailwind, Supabase Auth/Postgres/Storage, server actions. Use typed validation with Zod and server-side authentication + RLS.
- Brand: DARIYA (#142B3B navy, #F7F5EF ivory, #C87955 terracotta, #82958A sage). French default, Arabic RTL and English; complete missing translations before launch.
- Never fabricate inspections, real customer testimonials, invoices, payment confirmation, documents, technician verification, AI answers or maintenance completion. Empty states are honest.
- Real tenant isolation is mandatory. Never send service_role or other server secret to browser. Never allow self-assigned roles. Enforce authorization server-side and at Postgres RLS.
- Treat property ownership proof, identity verification, technician authorization and regulated payment flows as real operational/legal procedures, not button-click claims.
- After each increment: `npm run typecheck`, `npm run build`, then test on a **real Supabase dev project** using at least two owners and a technician to catch cross-tenant leaks.
- Do not remove `legacy-prototype/` or financial/research documents.

## Immediate next mission
Run and harden the app end to end with Supabase migrations, add automated SQL policy tests, owner verification onboarding, notification delivery jobs and real multi-role E2E tests. See the full plan in `docs/ANTIGRAVITY-BUILD-PLAN.md`.

## Engineering agreement
- Serve owners abroad managing Moroccan homes. Consult docs/PROJECT_AUDIT.md for release gates. Review every migration including 004–008 omitted by the README.
- Keep src/app server-rendered by default. Share labeled fields in src/components, validate FormData in src/actions and keep session utilities in src/lib. Prefer explicit types, narrow projections and checked errors. Review both /app and role routes.
- Authorize each handler independently including suspension checks. Redact logs. Use additive migrations, constrained grants and atomic transitions. Never run account scripts against shared data.
- Follow docs/DESIGN_SYSTEM.md for semantic tokens, keyboard focus, contrast, reduced motion and RTL. Bound lists, measure bundles and never share cached tenant responses.
- Inspect staged and working changes first. Use focused branches. Stage only intended files when requested. No push, deployment or global changes without approval.
- Done requires updated workflow docs and docs/TESTING.md evidence. Record blockers. Missing isolation evidence prevents release sign-off.
- In .agents/skills use dariya-ui-ux for design, dariya-architecture for frontend and code review, dariya-database for backend authorization, dariya-qa for debugging and visual tests, and dariya-seo for discovery and conversion.
