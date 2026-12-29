# Prioritized acceptance checklist
Phase 1 baseline. See [Phase 2 remediation](SECURITY_PHASE_2.md) before starting new work.
## P0
- [x] Engineering · Review npm advisory paths, apply compatible patched versions separately and rerun audit, typecheck, unit and production build. Document residual risk.
- [x] Database · Enforce pending-only owner payment inserts, scoped related records and authorized verification. Test direct table access and reviewer audit history.
- [ ] Security · Review tracked credential utilities privately. Retire embedded defaults, rotate any actual exposed credentials and require isolated targets. Verify secret-free logs.
- [ ] QA · Rebuild isolated dev from 001–008. Prove owner A/B, provider, agent, admin and suspended access across tables, objects, RPCs and exports. Require positive controls.
## P1
- [ ] Backend · Check every invitation write, serialize acceptance and test retries after partial failure. Verify confirmation, recovery and SMTP end to end.
- [ ] UI · Zero overflow and no unresolved contrast failures across all 42 cases. Repeat FR/AR/EN and keyboard review. Label every sample amount.
- [ ] Operations · Define ownership evidence review, technician authorization, dispute handling and receipt verification. Exercise notification retries without duplicates.
- [ ] QA · Add lint and browser assertions to CI. Fail on unexpected query errors and missing disposable environment in the release job.
## P2
- [ ] Performance · Remove duplicate plan fetch, benchmark bounded SQL totals and collect LCP, INP and CLS by device.
- [ ] Product · Review shared portal components, localized metadata, public sitemap and privacy-safe event definitions. Verify report failures never look like zero balances.
## P3
- [ ] Evaluate optional MCP adapters and design automation only for gaps left after the pilot.
