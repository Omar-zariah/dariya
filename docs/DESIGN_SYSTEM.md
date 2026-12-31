# Proposed V1 design rules
The current globals.css uses forest #0D5C4A, paper #F7F9F7 and orange #D97746. Portal accents already differ. Confirm the brand direction before changing screens. These recommendations follow AGENTS.md.

|Token group|Recommendation|
|---|---|
|Color|Ink #142B3B on ivory #F7F5EF. White surface. Navy primary button with white label. Terracotta #C87955 and sage #82958A for accents. Check each text pairing. Pair status colors with words and icons.|
|Type|DM Sans and Noto Sans Arabic served locally after license review. Body 16/24, label 14/20, section 24/32, page 32/40, hero 36–56 fluid. Allow extra Arabic line height.|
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
