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
