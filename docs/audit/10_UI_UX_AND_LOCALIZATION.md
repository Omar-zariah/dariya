# 10 — UI, UX & Localization Audit

## 1. Visual System & Responsive Design
- **Brand Palette:** Consistently uses DARIYA tokens in `src/app/globals.css` (`#142B3B` navy, `#F7F5EF` ivory, `#C87955` terracotta, `#82958A` sage), with role-specific accents in `portal-sidebar.tsx` (Owner `#C87955`, Admin `#3B82F6`, Agent `#10B981`, Provider `#D97706`).
- **Layout & Navigation:** Clean sidebar + header shell (`app-shell`), mobile responsive grids (`gridcards`, `two`, `three`), and `app/app/loading.tsx` + `app/app/error.tsx` (note: `/owner/*`, `/admin/*`, `/agent/*`, `/provider/*` do NOT have their own `loading.tsx` or `error.tsx` boundaries!).
- **Forms & Feedback:** Server actions redirect with `?notice=` or `?error=` query parameters rendered by `<Alert />`. No client-side inline validation or optimistic loading spinners on most portal forms (only `LoginForm` and `SignupForm` show `isSubmitting`).
- **Accessibility:** Semantic `<nav aria-label="Main navigation">`, `role="alert"` / `role="status"` on `<Alert />`, `<label className="field">` wrapping inputs. Missing `aria-current="page"` on active sidebar links and missing explicit confirmation modals before destructive actions (`deleteDocument`, `cancelInspection`).

## 2. Localization Audit (FR / EN / AR)
- **Language Switching:** `/api/locale?lang=fr|en|ar` sets an `httpOnly` `dariya_language` cookie; `src/app/layout.tsx` sets `<html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>`.
- **Critical Gap:**
  - `src/lib/i18n.ts` only contains **27 translation keys** (`home`, `properties`, `maintenance`, etc.).
  - `src/app/page.tsx` (landing page) is **95% hardcoded English** (with a few French strings like `"/ mois"`, `"LE PLUS POPULAIRE"`).
  - All 4 role portals (`/owner/*`, `/admin/*`, `/agent/*`, `/provider/*`) are **100% hardcoded French**, ignoring the `lang` cookie except for `money()` and `dateText()`.
  - `src/components/ui.tsx` `STATUS_LABELS` only has French labels (unlike `src/lib/status.ts`, which has `labelFr`, `labelEn`, `labelAr` but is unused by `ui.tsx`!).
- **Currency & Dates:** `money()` formats `MAD` via `Intl.NumberFormat` (`fr-MA` / `ar-MA` / `en-US`); `dateText()` formats dates via `Intl.DateTimeFormat`. Timezone is not explicitly pinned to `Africa/Casablanca` on server rendering (Vercel runs in UTC), which can cause off-by-one-hour timestamps in inspection PDFs.
