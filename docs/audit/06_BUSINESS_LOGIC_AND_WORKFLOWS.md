# 06 — Business Logic & Workflows Audit

## 1. Property Onboarding
- **Intended Flow:** Registration → property submission → ownership documents → administrator verification → service agreement → subscription selection → agent assignment → activation.
- **Currently Implemented:** Owner submits property (`addProperty`, status `pending_verification`) → uploads `ownership` document (`uploadFile`, sets `is_title_deed = true`, `verification_status = 'pending_review'`) → Admin reviews document (`verifyDocument`) and approves (`approveProperty`, sets `status = 'active'`) or rejects (`rejectProperty`, sets `status = 'paused'` + `rejection_reason`).
- **Missing Steps & Invalid States:**
  - No digital service agreement / mandate acceptance step.
  - No owner-facing subscription selection during onboarding.
  - No UI for Admin to assign a default `assigned_agent_id` on `properties` (column exists in `001_initial.sql:22` but is never populated by any action!).
  - `updatePropertyDetails` fails under RLS for owners (`properties_update` is admin-only).
  - No Tangier-only geographic enforcement in `addProperty` (`city` is free text).

## 2. Physical Inspections
- **Intended Flow:** Request/schedule → agent assignment → visit confirmation → access → mandatory 10-zone checklist → photo evidence → findings → report submission → admin review → owner notification → completed.
- **Currently Implemented:** Owner requests (`requestInspection`) → Admin schedules (`scheduleInspection` sets `agent_id`, `scheduled_for`, `status = 'scheduled'`) → Agent records 10 zones (`add_inspection_check` RPC) & uploads media (`uploadInspectionMedia`) → Agent/Admin calls `finalize_inspection` RPC (atomically enforces 10 checklist rows + >=1 media row + findings >= 5 chars) → `trg_inspection_notice` notifies owner.
- **Bugs & Gaps:**
  - **Broken Reads:** All inspection UI pages (`owner/inspections`, `agent/dashboard`, `agent/assignments`, `agent/inspections`) and `/api/reports/inspection` select non-existent `inspections.report` and `inspection_media.created_at`.
  - **Missing Steps:** No visit confirmation by agent, no failed-access/reschedule flow (only `cancelInspection`), no admin QA review gate before owner visibility, no meter reading structured fields, no GPS/EXIF timestamp verification.
  - **Agent Anomaly Bug:** `createMaintenanceFromInspection` fails RLS for `agent` because `request_create` requires `owns_property` or `is_admin`.

## 3. Maintenance & Repairs
- **Intended Flow:** Issue reported → assessment → provider assignment → quotation → admin review → owner approval/rejection → work authorization → intervention → completion evidence → verification → invoice → financial recording → closure.
- **Currently Implemented:** Owner/Admin creates (`submitted`) → Admin advances (`reviewed`) & assigns provider (`assignProvider`) → Provider/Admin submits itemized quote (`createQuote` sets `quoted`) → Owner calls `decide_maintenance_quote` RPC (`approved` or `rejected` -> `reviewed`) → Provider/Admin calls `advance_maintenance` RPC (`in_progress` -> `completed`, which auto-inserts an `expenses` row using `supabaseAdmin()`) → Owner closes (`closed`).
- **Gaps & Risks:**
  - **No Completion Evidence Required:** Provider can mark `completed` without uploading after-photos or an invoice.
  - **No Admin Review Gate on Provider Quotes:** `createQuote` notifies owner immediately; no admin margin/scope check before owner sees quote.
  - **No Quote Revision / Re-approval Workflow:** Once approved, a second quote cannot be approved (`decide_maintenance_quote` blocks), and there is no variation-order flow if scope changes mid-work.
  - **No Emergency Work Dispatch:** `emergency_authorized` and `emergency_limit_mad` fields were added in `006`, but `advance_maintenance` and `createQuote` do not yet enforce or use them for emergency auto-authorization.
  - **Admin Quote Form Mismatch:** `/admin/maintenance` only has `amount` + `scope`, whereas `/provider/quotations` has full itemized fields (`labor_amount`, `materials_amount`, `tax_amount`, `coordination_fee_mad`, `exclusions`, `valid_until`).

## 4. Rental Management
- **Currently Implemented:** Admin adds tenant (`addTenant`) and contract (`addContract`, sets `occupancy = 'occupied'`) on `/admin/finances`. Owner views tenants, contracts, expected vs received monthly progress, and 30-day expiry/expired alerts on `/owner/rentals`.
- **Missing Steps:**
  - `addContract` form lacks an `end_date` field (so expiry alerts on `/owner/rentals` never trigger unless edited in SQL).
  - No lease renewal, termination, move-in/move-out inspection linkage, rent schedule generation, overdue reminders, or rent receipt PDFs.

## 5. Financial Management
- **Currently Implemented:** Admin records `rent_payments`, `expenses`, and `utility_bills`; Owners declare offline payments (`recordManualPayment` -> `pending`); Admin reconciles (`verifyManualPayment` -> `confirmed`/`failed`/`refunded`); CSV ledger export (`/api/reports/finance`).
- **Gaps & Risks:**
  - **No Proof Upload on Manual Payments:** `manual_payments.proof_path` exists in `006`, but `recordManualPayment` and `/owner/finances` form have no file upload input.
  - **No Immutability:** Admin can update/delete `rent_payments` and `expenses` via SQL/service role without update/delete audit triggers (`audit_expense` and `audit_rent` in `001` only trigger `AFTER INSERT`).
  - **Management Fee Automation:** `full` plan (`10%` of collected rent) is not automatically calculated when `recordRent` is called.

## 6. Document Management
- **Currently Implemented:** Private `property-files` bucket, 8 categories, 10 MB limit, 5-min signed URLs on `/owner/documents` (1-hr on `/admin/properties`), delete action, `is_title_deed` review badge.
- **Gaps:** No category-level permission separation (e.g., preventing accidental deletion of verified legal deeds), no document expiry tracking (insurance, IDs, leases), no malware scanning.

## 7. Subscription Management
- **Currently Implemented:** `subscription_plans` (`basic` 99 MAD, `care` 249 MAD, `full` 10%), Admin can edit prices (`setPlanPrice`) and propose a subscription (`setSubscription` -> `proposed`). `verifyManualPayment` activates linked `subscription_id`.
- **Gaps:**
  - **No Billing Engine:** No Stripe/CMI integration, no recurring invoicing, no renewal/expiry cron, no owner self-serve plan selection, upgrade, downgrade, or cancellation.
  - **Misleading Fallback:** `/owner/settings` displays `"Formule DARIYA Care"` and status `active` if `sub` is null!
