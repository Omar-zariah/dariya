# Test record · 29 December 2026

## Phase 2
See [security setup and isolated tests](SECURITY_PHASE_2.md). After a clean install, typecheck, seven unit tests, schema, structure, test:postgres and build passed. The default parallel build hit a Windows process error while Docker was starting. Setting CIRCLE_NODE_TOTAL to 2 for the build resolved it. Anonymous report endpoints returned 401, both financial pages redirected and the CSS check passed. Root and tools/db audits reported zero vulnerabilities. Run live tests with the isolated wrapper only.

## Phase 1 baseline
|Command|Observed|
|---|---|
|npm run typecheck|Passed|
|npm run test:unit|2 suites, 7 passing security and status tests|
|npm run test:schema|Passed static compatibility checks|
|npm run test:structure|Passed|
|npm run build|Passed, 103 kB shared first load JS|
|npm run test:css|Initial connection timeout. Passed on port 3148, 200 and 34,678 CSS characters|
|npm run test:rls|Exit 2 in missing-credential mode. No live assertions|
|lint / npm test|No such scripts|
|npm audit|5 findings after using system trust store. See audit|
|node tools/visual/review.cjs|42 captures, navigation and anonymous redirect checks passed. Visual defects recorded separately|

## Reproduce
Run typecheck and build plus the named unit, structure and schema scripts. In tools/visual run npm ci --ignore-scripts. Use installed Chrome. From root run npm run start -- -H 127.0.0.1 -p 3148 with dev-only settings. In another shell set TEST_BASE_URL to the loopback origin on 3148, run npm run test:css and node tools/visual/review.cjs. Captures and results.json are ignored locally. Compare overflow and issue counts manually. The recorder does not fail on accessibility findings.

The original integration script lacked provider coverage and ignored some read errors. Phase 2 replaces it with loopback-only assertions and checked cleanup.

Add CI lint, browser assertions and an isolated database job. Exercise confirmation, recovery, invitation replay, suspension, inquiry, quote decision, inspection evidence, document expiry and finance reconciliation. Test failure recovery and duplicate submits. Never use production fixtures.

## Local service guide and dashboard refinement

Typecheck and Next build passed with loopback Supabase overrides. Home first load measured 112 kB. Chrome exercised four disclosures at 375, 430, 768, 801, 1024 and 1440 px in fr, ar and en. All 72 interactions showed one open disclosure and no horizontal page overflow. The visit link selected One-time Inspection in all three languages. Axe WCAG 2 A/AA and 2.1 A/AA scans at 375 px reported no violations with the visit panel open. No inquiry was submitted.

The [dashboard CI runs](https://github.com/Omar-zariah/dariya/actions/workflows/ci.yml?query=branch%3Acodex%2Fdashboard-checks) are the signed-in evidence for this change. Require both jobs green for the exact release commit. The isolated browser suite checks dashboard metrics in three languages, opens the administrator property queue, provider quotations, owner maintenance and agent inspection shortcuts, and checks that the second owner cannot see quotes belonging to the first owner.

## Forest palette and navigation

Local typecheck and Next build passed with database access disabled. Chrome checked the public landing page at 375, 390, 430, 768, 1024, 1440 and 1920 px across French, English and Arabic. All 21 combinations passed horizontal overflow and reduced-motion checks. At 375 and 1440 px the services and return links worked and axe reported no WCAG A/AA violations in all three languages. Reviewed the French mobile navigation after shortening labels. Signed-in dashboard visual checks and Supabase isolation were not rerun for this local theme change.

## Forest portal release

The [dashboard workflow](https://github.com/Omar-zariah/dariya/actions/workflows/ci.yml?query=branch%3Acodex%2Fdashboard-checks) now checks the mobile navigation for every role in French, Arabic and English at 375 px. It verifies the active overview, follows the second destination and returns using the breadcrumb before testing the full menu. Require both the verification and disposable Supabase jobs to pass on the same commit before promotion. No production fixtures.

## Quote-first landing checks

Local typecheck and Next build passed with Supabase disabled. Chrome checked seven widths in French, Arabic and English with reduced motion. At 375 and 1440 px, the hero reached the form, the fee helper preserved the draft and blocked duplicate insertion, editing re-enabled it, and the footer returned to the top. Axe reported no A/AA violations in these six samples. The single-visit link selected One-time Inspection in all three languages. No submission, signed-in retest or conversion measurement was performed. Verify inquiry persistence and administrator receipt on disposable Supabase before release.

## Quote workflow in GitHub Actions

The [isolated browser job](https://github.com/Omar-zariah/dariya/actions/workflows/ci.yml?query=branch%3Acodex%2Fdashboard-checks) submits three synthetic public inquiries. French uses the advice default, English selects Basic Care and Arabic selects a one-time inspection. Each scenario checks the hero link, message length, fee helper, consent, confirmation, stored message and service, administrator visibility and transition to contacted. The browser only connects to loopback services. Require both CI jobs green on the exact candidate before promotion.

The quote release also exercises administrator invitations. The administrator receives a one-time link in the form result without a query string on the account management page. The browser test requires a persisted invitation, visible link, successful activation, consumed invitation and unverified provider profile. Never print the link.

The first main repeat on f6e5f70 timed out in owner and administrator responsive navigation. Cleanup had overwritten the step label. The updated browser checks wait for the menu to become interactive, preserve the original step label, and verify both opening and closing in all locales.

## Typography and rounded landing UI

Local typecheck and Next build passed with Supabase disabled. Landing route first load was 114 kB. In Chrome, French, Arabic and English passed overflow and reduced-motion checks across 375, 390, 430, 768, 1024, 1440 and 1920 px. At 375 and 1440 px, confirmed the expected font families, quote anchor, editable helper, duplicate prevention and return link. Axe reported no A/AA violations in these six samples. Single-visit selection passed in all three languages. Live submission and signed-in regression tests remain pending.

## Rounded navigation and visit planner

Local build and typecheck passed with Supabase disabled. Chrome checked overflow and reduced motion in three languages across seven widths. At 375 and 1440 px, verified Lora and DM Sans for French and English, Alexandria for Arabic, all four floor plan buttons, checklist toggling and the quote helper. Axe reported no A/AA violations in six samples. The single visit link selected the correct service. No live submission or authenticated tests were run in this pass.

GitHub Actions exercises the illustrated floor plan and preparation checklist at 375 and 1440 px in French, English and Arabic. It checks room labels, keyboard selection, progress, reset and navigation to a blank quote message. The same run covers the seven-width public and four-role dashboard matrix, public quote submissions, account workflows and tenant isolation on disposable Supabase.

The main repeat on 434cf2f reported an intermittent English admin breadcrumb timeout. The return link now uses document navigation. CI checks the outbound destination before following the breadcrumb, then verifies the dashboard URL, metrics and retained locale separately.

## Local medina hero

Local typecheck and Next build passed. Chrome checked seven widths in French, English and Arabic for overflow and reduced motion. Quote navigation, fee helper and return links passed at 375 and 1440 px with no axe A/AA violations in six samples. The single-visit link selected correctly. No authenticated tests or production submission for this local artwork change.
Skyline-only revision: parsed the SVG and visually checked the updated local French hero at 375 and 1440 px in Chrome. No production changes.
Rounded skyline and account frame: local typecheck and build passed. Chrome checked home, login, signup and both password pages at 375, 768, 1024 and 1440 in fr, en and ar. No horizontal overflow. Axe A/AA on phone and desktop found no violations after correcting hint contrast. Password toggles responded to Enter. No form submissions or live Supabase tests.

### Responsive navigation and accounts
Local production build with Supabase disabled. Typecheck, build and workflow syntax check passed. Chrome checked landing, login, signup, forgot and reset pages in FR, AR and EN at 17 widths from 320 to 1920 including 820 × 390. No document overflow. Closed details navigation reported internal overflow while hidden. Open menu passed width, touch, Escape, Enter and room-link checks. Axe WCAG A/AA scans at 375 and 1440 reported no violations. Authenticated dashboard and tenant tests pending isolated CI.

### Superadmin
Local typecheck, unit suite and disposable PostgreSQL role checks passed. Migration 013 tests cover ignored signup metadata, admin denial and self-promotion, protected profile visibility, aggregate access, lack of ordinary admin inheritance and suspension. Browser workflow syntax checked. Five-role redirect and translated responsive overview checks require the disposable Supabase CI stack and remain pending.

### Platform controls (014)
Passed npm run typecheck, build (53 pages), test:unit (7 tests), test:schema (14 migrations), test:structure and test:postgres. The rollback-only PostgreSQL suite checks inherited operations, regular admin denial, plan updates, cancellation, staff promotion and suspension, protected superadmins, change history, quote fee cap and payment refund threshold. Workflow syntax checked with node --check. Browser assertions cover the six dashboard tabs in three languages, admin navigation and pricing persistence. These browser checks and real Supabase integration remain unexecuted because the isolated local stack on port 54321 is offline. No production testing or migration performed.

### System review following 27eb8dc
- DARIYA CI run 53214521404 passed verify and isolated-supabase on 27eb8dc. Browser tests were enabled. The disposable suite includes login, five-role routing, tenant isolation, manual payments, invitations, quotes and recovery. No live credentials used in CI.
- Live read-only checks on dariya-phi.vercel.app returned 200 for landing and login, private 307 redirects for five signed-out dashboard requests, and 401 for finance. DARIYA Supabase HEAD requests returned 200 for expected columns on platform_rules, platform_history, profiles, subscriptions, manual_payments and subscription_plans. This does not verify installed function bodies or policy equivalence.
- Root, tools/db and tools/visual npm audits returned zero advisories. Local unit suite passed 11 tests including multi-page reads, incomplete response rejection and Moroccan year boundary. PostgreSQL policy assertions, schema checks and structure checks passed.
- New financial reporting changes require fresh isolated CI before release. Browser assertions now include the superadmin CSV and no-store responses. Production writes, email delivery and real money movement were not tested.
Local follow-up passed 12 unit tests including centime arithmetic and rejection of malformed amounts. Finance pages report query failures instead of presenting empty records.
