# Public visual review · Chrome
The local production build used an anonymous context with external browser requests blocked. Desktop viewport emulation at seven widths does not establish real device behavior. Full screenshots and axe results are in tools/visual/captures. The matrix shows viewport-width crops in the order home, login, signup, forgot-password, reset-password, invite.

|Width px|Home overflow px|Home contrast targets|Signup contrast targets|
|---:|---:|---:|---:|
|375|418|29|2|
|390|403|28|2|
|430|363|28|2|
|768|161|29|2|
|1024|0|29|2|
|1440|0|29|2|
|1920|0|29|2|

All 42 responses were 200, with one H1 and no missing same-page anchor targets. The five account pages had zero measured overflow. Other than the contrast findings above, axe reported no violations in the selected WCAG 2.0/2.1 A and AA tags. Counts repeat across widths. Manual accessibility testing remains necessary.

## Journey findings
- **Discovery** · The house illustration and dark hero give a recognizable local identity. Navigation wraps “How it works” word by word on narrow screens and pushes account actions off screen. Keep the wordmark and one account action visible, collapse links and check the fixed four-column stats grid at page.tsx line 712. Require zero document overflow without hiding content.
- **Trust** · The hero, services, FAQ and footer mix English with a French document language. Label the static dashboard amounts and “Confirmed payment” as examples at the point of display. Verify service promises before launch. Keep the explicit illustrative scenario disclaimer.
- **Account creation** · Home to signup worked. The signup panel uses a clear heading and tabs, but the inactive login tab is a low-contrast target. Login uses a different wordmark and alignment. Share one shell and field layout. At wide widths, compact recovery forms leave considerable blank space. Keep them readable without extra decoration.
- **Recovery** · Login to forgot-password worked. Reset and request screens are English. The bare invite route shows the missing-token state. Add consistent localized next steps and explicit invalid-session feedback. Test expired links and password visibility with keyboard and screen reader.
- **Interaction** · The active locale link is a flagged contrast target. Verify every primary and secondary button, helper label and focus ring. Keep functional icons consistent. Google Fonts import conflicts with self-only font CSP and restricted styles. Confirm final font metrics after local hosting.
- **Protected areas** · All four role dashboards and /app redirected to login. Source includes role loading and error boundaries and empty states. Dashboard reads that collapse errors into empty arrays could display misleading totals. Show unavailable data and retry separately from genuine zero. Prioritize pending decisions, then recent activity. Check tables and sidebar in Arabic.
- **Unverified** · Authenticated views, form submissions, email callbacks, valid tokens, contact delivery, translated journeys, motion preferences, screen readers, dark mode and live pricing. No independent dark theme was tested. No changes to product UI.
