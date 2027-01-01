# Proposed V1 design rules
Use forest for navigation, headings and primary controls. Reserve gold for accents and active states. Use bronze for small accent text on ivory. These recommendations follow AGENTS.md.

|Token group|Recommendation|
|---|---|
|Color|Forest #1F3A2E on warm ivory #F4EFE6. Gold #C9A86A on forest. Bronze #79591F on light surfaces. Check each text pairing. Pair status colors with words and icons.|
|Type|DM Sans, Lora and Alexandria served locally. Body 16/24, label 14/20, section 24/32, page 32/40, hero 36–56 fluid. Allow extra Arabic line height.|
|Space|4, 8, 12, 16, 24, 32, 48, 64 px. Align form labels and errors with fields.|
|Grid|Single column below 640, two at 768, 12 tracks from 1024, max 1200 at 1280+. Gutters 16/24/32. Use minmax(0,1fr), wrap long French strings and isolate table scrolling.|
|Surface|8 px controls, 12 px cards, 16 px dialogs. Thin neutral border, shadow 0 4px 16px navy at 8% only for raised surfaces.|
|Controls|Primary, secondary, text and destructive variants. Minimum design target 44 px. Focus ring 3 px with offset, hover, pressed, disabled, pending, retry and success states. Preserve input on failure.|
|Motion|120–180 ms color and opacity transitions. Respect reduced motion. Avoid layout shifts.|
|Content|Lucide icons, accessible icon names, real evidence only. Show dates, currency and role in local format. Mirror directional icons and use inline-start/end spacing.|

Validate AA contrast, 200% zoom, keyboard order and all seven widths. Record changes against the [baseline](UI_UX_AUDIT.md).

## Service guide and dashboard shortcuts

Visitors can expand one service at a time with the keyboard or pointer. The visit link opens the inquiry form with One-time Inspection selected. It does not book an inspection. Confirm availability separately. Keep personal documents and access codes out of inquiries.

Owners see quotes before scheduled visits. Administrators see submitted requests before pending property reviews and support. Agents can open the first scheduled inspection. Providers see active jobs before pending quotes. These shortcuts navigate only. Existing role checks and approval workflows still apply.

## Navigation and spacing

On tall desktop screens keep the navigation visible and offset section anchors below it. On phones let the header scroll away to preserve reading space. Keep the footer return link and keyboard skip link available in all three languages. Use native scrolling and respect reduced motion.

## Portal navigation

Each mobile role has a bottom navigation bar for its first three destinations. The full menu stays available for less frequent tasks. Hide the shortcuts while editing fields and when the full menu opens. A breadcrumb returns to the dashboard. The profile link opens settings. Use a visible required marker, labeled inputs and text with status icons.

## Quote-first landing page

Visitors can ask for advice without signing up or choose a specific plan or a one-time visit. The optional fee question appends editable text to the draft. It requests cost details and alternatives without promising a discount. The form creates an inquiry only. Registration remains available under the onboarding steps.

## Type and interaction details

Use Alexandria for Arabic with natural spacing and upright headings. Use DM Sans for Latin copy and Lora for display text. Use the frame, panel and control radius variables for nested surfaces. Preserve visible focus rings and respect reduced motion. Enable the optional quote helper only after hydration.

## Visit planning on the landing page

The floating header uses a capsule on wide screens and a rounded two-row panel on narrow screens. The illustrative floor plan and labeled buttons select the same room and update a live description. The preparation checklist is optional and stays in component memory. It does not create an inspection or send personal information.

## Medina hero

The hero uses a static full-width original skyline from public/medina.svg. Keep the artwork decorative in behavior and provide its localized description. Fit the entire skyline on phones and keep the quote and services links above the illustration.
Keep the green medina buildings on ivory with subtle gold details. Omit the illuminated line and streetlights.
Use the shared account frame for login, signup and password recovery. Keep the full skyline within the rounded baseline. On mobile, place artwork after the form. The password toggle must remain keyboard accessible.

### Responsive navigation and forms
Keep sign-in visible alongside the wordmark. At 900px and below use the section menu. At 640px and below move language selection inside it. Preserve logical alignment in RTL, keyboard dismissal and scrollable landscape navigation. Stack the quote form below its introduction through tablet widths.
