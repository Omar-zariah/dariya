# 13 — Real-World Operational Readiness Audit (Morocco / Tangier)

DARIYA combines software with physical property care in Tangier. Code alone cannot establish legal or operational compliance.

## 1. Operational Capabilities vs Gaps

| Requirement | Software Support | Real-World Operational Gap |
|---|---|---|
| **Property Ownership Verification** | `is_title_deed` upload + Admin `verifyDocument` + `approveProperty` | No integration with ANCFCC; relies on manual admin review of uploaded PDF/photo (`Titre Foncier` / `Moulkiya`). No identity (CIN/Passport) KYC workflow. |
| **Service Agreement / Mandate** | None | No digital contract / *mandat de gestion* signature or timestamped consent storage. |
| **Key Custody & Access History** | Static instructions on `/agent/tasks` | No database table for key sets, custody transfers, lockbox codes, or access logs. |
| **Field Agent & Artisan Vetting** | `service_providers.verified` boolean; `/provider/settings` displays `"Assurance RC Pro active"` | No storage of CIN, auto-entrepreneur/RC/ICE numbers, insurance certificates, or expiry dates. |
| **Emergency Escalation** | `properties.emergency_authorized` & `emergency_limit_mad` columns (`006`) | Not wired into maintenance auto-dispatch or after-hours SLA escalation. |
| **Geographic Service Coverage** | Free-text `city` field (placeholder `"Tanger"`) | No Tangier-only validation or zone/neighborhood routing. |
| **Customer Support & Disputes** | `support_tickets` (`open`/`in_progress`/`resolved`) | No two-way messaging thread, SLA timers, or quote/work dispute resolution flow. |

## 2. Moroccan Legal, Privacy & Financial Requirements (Needs Qualified Counsel)

1. **CNDP & Law 09-08 (Personal Data Protection):** Storing owner passports/title deeds, tenant CIN/phone/email, and inspection photos in Supabase (hosted outside Morocco unless configured otherwise) requires CNDP declaration/authorization and cross-border transfer compliance, plus a real Privacy Policy and data deletion/export procedure.
2. **Payment & Escrow Regulations (Bank Al-Maghrib):** Rent collection on behalf of owners and contractor payouts may trigger regulated fiduciary/payment-intermediation rules. Current manual bank-transfer tracking (`manual_payments`) avoids automated payment processing, which is safer until legal/accounting structure is confirmed, **provided the hardcoded placeholder RIB in `/owner/settings` is replaced with a verified corporate account**.
3. **Property Management Mandate & Insurance:** Formal Moroccan *contrat de mandat de gestion* and professional liability (*RC Professionnelle*) coverage must be confirmed before onboarding paying Tangier pilot clients.
