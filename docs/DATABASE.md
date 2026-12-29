# Database review
See [Phase 2](SECURITY_PHASE_2.md) for local verification and rollout. Findings below describe the original 001–008 baseline.
Use a new isolated Supabase development project. Review and apply files in supabase/migrations in numeric order. The README stops at 003. Check the actual migration ledger before applying anything to an existing environment.

| Migration | Review focus |
|---|---|
|001|Profiles, property ownership, rentals, expenses, service assignments, quotes, inspections, plans, support and audit tables|
|002|Workflow RPCs, role and state transitions|
|003|Inspection evidence and storage|
|004|Property access and RLS fixes|
|005|Schema additions including utility records|
|006|Manual payments, grants, notification writes and owner workflows|
|007|Audit fixes including document deletion|
|008|Invitations and inquiries with admin policies|
|009|Payment column grants, owner scope and transactional administrator decisions|
|010|Active sessions, intake controls, provider identity and invoker view|

## Release gates
006 lines 35–82 grant authenticated inserts on manual_payments. Owner matching alone does not constrain status, verified_by, verified_at or the ownership of linked records. Default pending is insufficient. In an additive migration allow only pending owner submissions with null verification, check linked resources and proof path, restrict verification to authorized reviewers and write the audit record atomically. Confirm the effective grants and any deployed triggers independently.

Use a rollback-only SQL suite plus real session tests. For each owner, verify own and foreign reads, edits, deletes, RPCs, private objects and exports. Test an assigned and unassigned technician and agent, suspended user, anonymous visitor and admin. Verify the reviewer transition separately. Assert expected policy denials and unchanged stored state. A failed request alone proves nothing.

Check query plans on representative development volumes before adding indexes. Compare owner and property filters plus date ordering. Reconcile migrations against a clean rebuild and record storage policies, backups and restore rehearsal before a pilot.
