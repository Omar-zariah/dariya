# 04 — Database Audit

**Migration Files Inspected:**
1. `supabase/migrations/001_initial.sql` (311 lines)
2. `supabase/migrations/002_workflows_and_hardening.sql` (87 lines)
3. `supabase/migrations/003_inspection_evidence.sql` (60 lines)
4. `supabase/migrations/004_fix_rls_and_properties.sql` (34 lines)
5. `supabase/migrations/005_schema_improvements.sql` (70 lines)
6. `supabase/migrations/006_end_to_end_hardening.sql` (82 lines)

---

## 1. Complete Table & View Inventory

| Object | Type | Migration | RLS Enabled | Purpose |
|---|---|---|---|---|
| `public.profiles` | Table | `001` | Yes | User profile, `role` (`owner`/`admin`/`agent`/`provider`), language, phone, country |
| `public.properties` | Table | `001`, `005`, `006` | Yes | Properties, owner FK, assigned agent FK, status, emergency limits, co-owner info |
| `public.property_images` | Table | `001` | Yes | Private storage paths for property gallery images |
| `public.tenants` | Table | `001` | Yes | Tenant contact info per property |
| `public.rental_contracts` | Table | `001` | Yes | Lease start/end dates, monthly rent, status (`draft`/`active`/`ended`) |
| `public.rent_payments` | Table | `001` | Yes | Recorded rent receipts |
| `public.expenses` | Table | `001` | Yes | Recorded expenses (`maintenance`/`utility`/`fee`/`cleaning`/`other`) |
| `public.maintenance_requests` | Table | `001` | Yes | Maintenance tickets and status state machine |
| `public.service_providers` | Table | `001`, `005` | Yes | Artisan/contractor registry, `profile_id`, `verified`, `rating` |
| `public.service_assignments` | Table | `001` | Yes | Many-to-many assignment of providers to requests (`unique(request_id, provider_id)`) |
| `public.maintenance_quotes` | Table | `001`, `006` | Yes | Quotes with itemized labor/materials/tax/coordination fee, exclusions, `valid_until` |
| `public.inspections` | Table | `001`, `006` | Yes | Scheduled/requested inspections, `agent_id`, `findings`, `cancellation_reason` |
| `public.inspection_checklists` | Table | `001` | Yes | 10-area condition records (`unique(inspection_id, area)`) |
| `public.inspection_media` | Table | `001` | Yes | Evidence storage paths in `inspection-evidence` bucket |
| `public.documents` | Table | `001`, `006` | Yes | Document metadata, `is_title_deed`, `verification_status` |
| `public.subscription_plans` | Table | `001` | Yes | Configurable plans (`basic`, `care`, `full`) |
| `public.subscriptions` | Table | `001` | Yes | Owner-property subscription status (`proposed`/`active`/`cancelled`/`expired`) |
| `public.notifications` | Table | `001` | Yes | In-app user notifications |
| `public.support_tickets` | Table | `001` | Yes | Support requests (`open`/`in_progress`/`resolved`) |
| `public.activity_logs` | Table | `001` | Yes | Audit log records (`actor_id`, `property_id`, `action`, `entity_type`, `entity_id`, `details`) |
| `public.utility_bills` | Table | `005` | Yes | Separate utility bill tracking (`electricity`/`water`/`gas`/`syndic`/`internet`/`other`) |
| `public.manual_payments` | Table | `006` | Yes | Offline/manual payment declarations & reconciliation (`pending`/`confirmed`/`failed`/`refunded`) |
| `public.active_contracts` | View | `005` | Invoker | Active rental contracts not past `end_date` |

**Storage Buckets:**
- `property-files` (`public = false`, 10 MB limit, JPEG/PNG/WebP/PDF) — `001_initial.sql`, tightened in `002`
- `inspection-evidence` (`public = false`, 10 MB limit, JPEG/PNG/WebP/PDF) — `003_inspection_evidence.sql`

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    PROFILES ||--o{ PROPERTIES : owns
    PROFILES ||--o{ PROPERTIES : "assigned_agent"
    PROFILES ||--o| SERVICE_PROVIDERS : "links profile_id"
    PROFILES ||--o{ SUBSCRIPTIONS : subscribes
    PROFILES ||--o{ NOTIFICATIONS : receives
    PROFILES ||--o{ SUPPORT_TICKETS : opens
    PROFILES ||--o{ MANUAL_PAYMENTS : declares

    PROPERTIES ||--o{ PROPERTY_IMAGES : has
    PROPERTIES ||--o{ TENANTS : houses
    PROPERTIES ||--o{ RENTAL_CONTRACTS : has
    PROPERTIES ||--o{ RENT_PAYMENTS : earns
    PROPERTIES ||--o{ EXPENSES : incurs
    PROPERTIES ||--o{ UTILITY_BILLS : incurs
    PROPERTIES ||--o{ MAINTENANCE_REQUESTS : needs
    PROPERTIES ||--o{ INSPECTIONS : undergoes
    PROPERTIES ||--o{ DOCUMENTS : stores
    PROPERTIES ||--o{ ACTIVITY_LOGS : logs

    TENANTS ||--o{ RENTAL_CONTRACTS : signs
    MAINTENANCE_REQUESTS ||--o{ SERVICE_ASSIGNMENTS : assigns
    SERVICE_PROVIDERS ||--o{ SERVICE_ASSIGNMENTS : receives
    MAINTENANCE_REQUESTS ||--o{ MAINTENANCE_QUOTES : receives
    INSPECTIONS ||--o{ INSPECTION_CHECKLISTS : contains
    INSPECTIONS ||--o{ INSPECTION_MEDIA : attaches
    SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : defines
```

---

## 3. Critical Database Bugs & Inconsistencies Found

### Bug 1 — `inspections.report` Column Does Not Exist (CRITICAL)
- **Schema (`001` & `006`):** `public.inspections` has `findings text`, NOT `report`.
- **Code:** 5 files query `.select('..., report, ...')` on `inspections`:
  1. `src/app/api/reports/inspection/route.ts:38`
  2. `src/app/owner/inspections/page.tsx:18`
  3. `src/app/agent/dashboard/page.tsx:15`
  4. `src/app/agent/assignments/page.tsx:15`
  5. `src/app/agent/inspections/page.tsx:34`
- **Impact:** PostgREST returns SQL error `column inspections.report does not exist`, breaking all 5 routes on a live database.

### Bug 2 — `notifications` Missing `UPDATE` RLS Policy (HIGH)
- `001_initial.sql:240-242` only creates `SELECT` (`notifications_read`) and `INSERT` (`notifications_admin`) policies.
- Owners calling `markNotificationRead` / `markAllNotificationsRead` (`src/actions/data.ts:801-817`) cannot update `read_at` under RLS.

### Bug 3 — `maintenance_quotes.status` Constraint vs `provider/history` Query (MEDIUM)
- `001_initial.sql:76`: `status text not null default 'pending' check(status in ('pending','approved','rejected'))`.
- `src/app/provider/history/page.tsx:34`: queries `.eq('status', 'accepted')`, always returning 0 rows.

### Bug 4 — `inspections.status` Constraint vs `agent/dashboard` Query (LOW)
- `001_initial.sql:83`: `status check(status in ('requested','scheduled','completed','cancelled'))`.
- `src/app/agent/dashboard/page.tsx:21` and `src/lib/status.ts` reference `'in_progress'` and `'pending'`, which cannot exist in DB.

### Bug 5 — `inspection_media` Missing `created_at` Column (HIGH)
- **Schema (`001_initial.sql:91-94`):** `public.inspection_media` only defines `(id, inspection_id, storage_path, caption)` — **no `created_at` column!**
- **Code:** `src/app/api/reports/inspection/route.ts:76`, `src/app/owner/inspections/page.tsx:29`, and `src/app/agent/inspections/page.tsx:54` all select `created_at` from `inspection_media`!
- **Impact:** Breaks `/api/reports/inspection`, `/owner/inspections`, and `/agent/inspections` when completed inspections have media.

### Bug 6 — `manual_payments.verified_at` / `utility_bills.created_by` & `004`/`005`/`006` Deployment Uncertainty
- `README.md` and `ANTIGRAVITY-BUILD-PLAN.md` only mention running `001`, `002`, `003`. Migrations `004`, `005`, `006` were added later. If the live Supabase database only ran `001`–`003`, then `manual_payments`, `utility_bills`, `properties.rejection_reason`, `properties.emergency_authorized`, `documents.is_title_deed`, and itemized quote columns will all fail.

### Bug 7 — `activity_logs` & `expenses` Immutability vs Audit Claims
- `activity_logs` has no `UPDATE`/`DELETE` policies for `authenticated` (good — prevents client tampering), and `audit_property_events` trigger logs `maintenance_requests`, `inspections`, `expenses` (insert only), `rent_payments` (insert only).
- However, `expenses` and `rent_payments` updates/deletes are NOT audited by trigger, and `activity_logs` has `ON DELETE` gaps if a property is deleted (FK `property_id references properties(id)` without `on delete set null` will block `properties` deletion if logs exist).

---

## 4. Production Connectivity & Backup Status

- **Live Probe (`2026-12-11`):** `https://dariya-phi.vercel.app/login` returned HTTP 200 without the "Supabase non configuré" banner, proving `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are set in Vercel.
- **Unverified (External Access Unavailable):** Whether migrations `004`–`006` have been executed on the production Supabase database, whether `SUPABASE_SECRET_KEY` is set in Vercel, and whether Supabase PITR/daily backups are enabled.
