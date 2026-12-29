# 08 — Mock Data, Hardcoded Values & Placeholders Inventory

A repository-wide search was performed across `src/` for hardcoded statistics, fake personas, simulated flows, `localStorage`, and `TODO`/`FIXME` comments.

## 1. Public Marketing Page (`src/app/page.tsx`)
- **Sample Property Hero Card (lines 325–332):** Hardcodes `"Confirmed Rent: 4,500 MAD"`, `"Next Inspection: 12 Oct 2026"`, `"Pending Repairs: 0 issues"`.
- **Zigzag Feature Illustrations (lines 550–615):** Hardcodes `"4,500 MAD"`, `"350 MAD"`, `"+4,150 MAD"`, `"Titre Foncier (Moulkiya) #84920/06"`.
- **Dashboard Preview Section (line 708):** Hardcodes `"4,500 MAD"`, `"350 MAD"`, `"Oct 12"`, `"0 open"`.
- **Testimonials (lines 815–835):** Hardcodes fictional/unverified testimonials attributed to `"Yasmine B."` (Paris · Apartment in Tangier Marina), `"Karim M."` (Brussels · Villa in Malabata), and `"Mehdi T."` (Madrid · 2 Apartments in Tangier). Violates `AGENTS.md` rule: *"Never fabricate ... real customer testimonials"*.
- **Contact Information (lines 920–935):** Hardcodes `contact@dariya.ma` and placeholder phone `+212 539 00 00 00`.
- **Contact Form (line 945):** `<form action="/signup">` — submits as a GET navigation to `/signup` without saving any inquiry.

## 2. Authenticated Portals & Components
- **`src/app/owner/settings/page.tsx`:**
  - Lines 60–63: Hardcodes fallback `"Formule DARIYA Care"` and `<Status value={sub?.status || 'active'} />` when no subscription exists in DB.
  - Lines 79–83: Hardcodes fake bank RIB `007 640 0001234567890123 45`, `DARIYA Property Care S.A.R.L.`, `BCMAMAMC`, `Bd Mohamed VI, Tanger, Maroc`.
- **`src/app/provider/history/page.tsx`:**
  - Line 64: Hardcodes `'5.0' / 5` rating when `service_providers.rating` is null.
- **`src/app/provider/settings/page.tsx`:**
  - Line 58: Displays `"(Assurance RC Pro active)"` whenever `verified = true`, without any insurance document/expiry verification in DB.
- **`src/components/auth/LoginForm.tsx` & `src/actions/auth.ts`:**
  - `DEV_ACCOUNTS` maps 6 test accounts + hardcoded passwords `[redacted]` and `[redacted]`.
  - `dariya_dev_session` cookie allows full offline/mock auth without Supabase.
- **`src/app/api/reports/inspection/route.ts`:**
  - Line 352: Fallback `"Agent certifié DARIYA"` when `inspectorProfile?.full_name` is missing.
  - Line 363: Fallback `"Inspection conforme. Aucun désordre majeur constaté."` if `findings` were empty.

## 3. Code Hygiene Search Results
- `TODO` / `FIXME` in `src/`: **0 matches**.
- `localStorage` in `src/`: **0 matches** (only present in `legacy-prototype/assets/app.js`, which is intentionally preserved offline demo).
- `SUPABASE_SECRET_KEY` / `service_role` in client components: **0 matches** (strictly in `src/lib/supabase/admin.ts` and server-only callers).
