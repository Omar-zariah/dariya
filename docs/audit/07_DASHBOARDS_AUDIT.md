# 07 — Dashboards Audit (All 4 Roles)

## 1. Owner Portal (`/owner/*`)
- **Layout & Guard:** `src/app/owner/layout.tsx` checks `profile.role !== 'owner'` and redirects to `roleHome(profile.role)`.
- **Pages Audited:**
  - `/owner/dashboard`: Real DB queries for properties, requests, inspections, current-month rent/expenses, notifications, pending quotes banner. Clean empty states.
  - `/owner/properties` & `/owner/properties/[id]`: Registration, emergency auth form, co-owner/representative form, signed photo gallery, activity log. *(Bug: `updatePropertyDetails` blocked by `properties_update` RLS for owners).*
  - `/owner/inspections`: Request form + history + PDF button. *(Broken: selects non-existent `inspections.report` and `inspection_media.created_at`).*
  - `/owner/maintenance`: Create request, 6-step tracker, itemized quote approval/rejection, close completed work.
  - `/owner/rentals`: Read-only tenants, contracts, monthly expected vs received bar, 30-day expiry warnings.
  - `/owner/finances`: KPIs, 6-month CSS bar chart, CSV export, manual payment declaration, utility bills table.
  - `/owner/documents`: Upload, 5-min signed URL download, delete, title verification badge.
  - `/owner/notifications`: Filter all/unread, deep links, mark read. *(Broken: missing `UPDATE` RLS on `notifications`).*
  - `/owner/support`: Create & list tickets.
  - `/owner/settings`: Profile edit + subscription card. *(Issue: hardcodes `"Formule DARIYA Care"` / `active` fallback + fake Attijariwafa RIB `007 640 0001234567890123 45`).*

## 2. Administrator Portal (`/admin/*`)
- **Layout & Guard:** `src/app/admin/layout.tsx` enforces `role === 'admin'`.
- **Pages Audited:**
  - `/admin/dashboard`: 8 KPI cards, urgent attention callout, pending maintenance & property/inspection queues.
  - `/admin/customers`: Lists all `profiles` + subscription status. Read-only (no role management, no suspension, no search/filter).
  - `/admin/properties`: Title deed signed-URL viewer + `verifyDocument`, pending property approve/reject with reason, active/paused lists.
  - `/admin/maintenance`: Active requests, status advance, assign provider, create quote (basic form), quick rent/expense forms.
  - `/admin/inspections`: Schedule/assign agent, cancel visit, completed PDF links.
  - `/admin/providers`: Add provider, verify provider. *(Missing: no UI to link `profile_id` to an auth user).*
  - `/admin/finances`: KPIs, manual payment reconciliation queue, record rent/expense/utility bill, plan price config, propose subscription, add tenant/contract. *(Missing: `end_date` field on `addContract`).*
  - `/admin/support`: Ticket stats & status dropdown (`open`/`in_progress`/`resolved`). *(No reply/comment field).*
  - `/admin/settings`: Profile edit + static system/security info.

## 3. Field Agent Portal (`/agent/*`)
- **Layout & Guard:** `src/app/agent/layout.tsx` enforces `role === 'agent'`.
- **Pages Audited:**
  - `/agent/dashboard`: Assigned mission KPIs & upcoming list. *(Broken: selects `inspections.report`).*
  - `/agent/assignments`: All assigned inspections. *(Broken: selects `inspections.report`).*
  - `/agent/inspections`: 10-zone checklist form, photo upload, anomaly-to-maintenance button, finalize button, PDF link. *(Broken: selects `inspections.report` & `inspection_media.created_at`; anomaly button blocked by RLS for agents).*
  - `/agent/tasks`: Static key-handover SOP text + inspection list.
  - `/agent/settings`: Profile edit + static Tangier zone/neutrality cards.

## 4. Service Provider Portal (`/provider/*`)
- **Layout & Guard:** `src/app/provider/layout.tsx` enforces `role === 'provider'`.
- **Pages Audited:**
  - `/provider/dashboard`: Active jobs, pending/accepted quote KPIs, assigned request list.
  - `/provider/jobs`: Assigned work orders with "Démarrer" (`in_progress`) and "Déclarer travaux terminés" (`completed`) actions.
  - `/provider/quotations`: Itemized quote form (MO, materials, tax, logistics, valid_until, scope, exclusions) + quote history.
  - `/provider/history`: Completed jobs & volume. *(Broken: queries `status = 'accepted'` instead of `'approved'`; hardcodes `'5.0 / 5'` when `rating` is null).*
  - `/provider/settings`: Profile edit + business accreditation card (if `verified`, claims `"Assurance RC Pro active"` even though no insurance record exists in DB).
