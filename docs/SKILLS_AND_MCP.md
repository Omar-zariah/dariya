# Project tool inventory · 2026-12-29
Versions below are observed package or skill-bundle versions. Remote server versions are unknown. No global settings were changed. No production database permissions were requested.

|Tool|Purpose|Source|Version|Installation|Verification|Manual action|
|---|---|---|---|---|---|---|
|dariya-ui-ux|Responsive design, Tailwind, typography, WCAG, RTL, motion|.agents/skills|local v1|Created|Frontmatter checked|Reload skills|
|dariya-architecture|React, Next, TypeScript, API review, performance|.agents/skills|local v1|Created|Frontmatter checked|Reload skills|
|dariya-database|Schema, RLS, auth and storage|.agents/skills|local v1|Created|Frontmatter checked|Isolated dev for live tests|
|dariya-qa|TDD, debugging and E2E review|.agents/skills|local v1|Created|Frontmatter checked|Reload skills|
|dariya-seo|SEO, internationalization, journeys and analytics|.agents/skills|local v1|Created|Frontmatter checked|Review consent before tracking|
|Playwright Core|Screenshot and browser testing|[Microsoft](https://playwright.dev/docs/library)|1.58.2|Installed tools/visual|42 captures with Chrome|Use local Chrome|
|axe-core|Accessibility checks|[Deque](https://github.com/dequelabs/axe-core)|4.10.3|Installed tools/visual|42 scans|Manual AA review|
|Supabase MCP and Postgres skills|Database assistance|Codex Supabase bundle|1.0.0|Available|Project listing responded, no schema queried|Designate isolated project and restrict scope|
|Figma MCP|Design inspection|Codex Figma bundle|28.0.0|Tools available|Identity request returned error|Reconnect and verify file access|
|GitHub MCP|PR and issue context|[GitHub](https://github.com/github/github-mcp-server)|unknown|Not connected here|No session tools|Authorize read-only repository access|
|Context7|Library docs|[Upstash](https://github.com/upstash/context7)|unknown|Not connected here|Endpoint documented only|Optional OAuth|
|Playwright MCP|Interactive browser|[Microsoft](https://github.com/microsoft/playwright-mcp)|unknown|Deferred|Local library covers current need|None|
|Chrome DevTools MCP|Tracing and vitals|[Google](https://github.com/ChromeDevTools/chrome-devtools-mcp)|unknown|Deferred|No session tools|Review pinned package before adding|
|UI UX Pro Max, Frontend Design|Design guidance|[Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [Anthropic](https://github.com/anthropics/skills/tree/main/skills/frontend-design)|unselected|Not installed|Source review only|Local brand skill covers scope|
|React best practices, Web Design Guidelines, Next skills|Framework guidance|[Vercel](https://github.com/vercel-labs/agent-skills), [Next skills](https://github.com/vercel-labs/next-skills)|unselected|Not installed|Source review only|Avoid duplicate instructions|
|shadcn/ui|Component scaffolding|components.json|unknown|Config present|No direct CLI dependency found|Use existing components|
|Vitest, npm audit|Unit tests and dependencies|npm|5.1.2 / 10.5.0|Existing|Executed|Resolve findings|
|Node, Git, Docker|Runtime and local tooling|Host|24.19.0 / unknown / unknown|Detected|Node and Git used, Docker CLI only|Check daemon before local DB work|
|Supabase CLI, psql, gh|Local administration|Host PATH|unknown|Not found on PATH|Command lookup|Optional|
|Codex helpers|Skill creation, installation, plugin discovery, docs|Host catalog|bundled|Available|Guides inspected, node_repl config observed|No global edits|

The wider session also exposes computer use, Google Drive, Adobe, Canva, analytics, search, documents, spreadsheets, presentations and Sites. Availability does not establish an authenticated account. The five new skills follow [Codex repo discovery](https://developers.openai.com/codex/skills/). Checked names against folders and nonempty descriptions. Python validator lacked PyYAML. New-session discovery remains unverified.

## Optional project configuration
Use [Codex MCP settings](https://developers.openai.com/codex/mcp/) in a trusted project only after account scope review. This example is inert. Keep credentials out of source. Enable individually after authorization and verify read access on a non-sensitive resource.

```toml
[mcp_servers.github]
url = "https://api.githubcopilot.com/mcp/"
enabled = false
http_headers = { "X-MCP-Readonly" = "true" }

[mcp_servers.context7]
url = "https://mcp.context7.com/mcp"
enabled = false
```

For a future browser adapter, inspect a pinned local package and its install hooks, launch with a dedicated disposable profile and test localhost only. Do not attach a personal Chrome session. Current visual dependencies are isolated from the app lockfile, installed with lifecycle scripts disabled and audited separately.
