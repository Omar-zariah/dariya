# Request and trust boundaries
46 page files and four route handlers sit under src/app. The App Router renders the marketing page and auth screens alongside /owner, /agent, /provider, /admin and a parallel /app tree. Trace bookmarks and links before consolidating /app. src/components/portals supplies the current shell. app-header.tsx, sidebar.tsx and lib/supabase/proxy.ts are candidates for an import audit before removal.

1. src/middleware.ts refreshes SSR cookies and redirects visitors. src/lib/auth.ts checks user and profile including suspension. Layouts enforce roles. API paths skip middleware.
2. Pages read through the session client. Server actions in auth.ts, data.ts and admin-users.ts mutate records. Keep Zod validation and role checks adjacent to each mutation. Centralize shared workflow logic behind small domain functions when touching data.ts.
3. Postgres RLS and RPCs arbitrate access. Private evidence uses storage links. src/lib/supabase/admin.ts is a privileged exception used by public invitation and inquiry flows. Add a server-only import guard and restrict callers.
4. /api/locale sets the language cookie. /auth/callback handles auth returns. /api/reports/finance emits CSV with spreadsheet formula escaping. /api/reports/inspection renders escaped HTML. Recheck suspension and per-record scope at both report endpoints.

## Change priorities
- src/app/page.tsx around 146 reads active plans twice, first outside the try. Fetch once, distinguish an empty result from an error and only cache approved public pricing with invalidation on edits.
- Owner dashboard parallelizes seven reads but treats missing data as empty. Rent and expenses are unbounded here and on admin. Move period totals to scoped SQL, page details and compare totals beyond the API row cap. Keep tenant responses private.
- Replace root hydration suppression and the extension-specific MutationObserver only after reproducing hydration behavior in clean Chrome. Keep forms interactive at the leaf. Use existing local house SVG and reserve image dimensions.
- Record operation, request ID and safe error category. Never log invitation URLs, signed media, financial notes or raw auth exceptions. Replace raw database messages with localized recovery actions.
