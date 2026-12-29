# Local development
Use Node 22 to match CI. This review ran Node 24.19.0 and npm 10.5.0. In a clean checkout review package scripts, run npm ci and configure .env.local from .env.example with an isolated project. Keep the server key private and out of logs. Never run reset-passwords.js, seed-admin-users.js or verify-login.js against real users.

Follow [database setup](DATABASE.md). Configure development callback and recovery redirects for localhost port 3000. Start with npm run dev. Check French, Arabic and English in a fresh browser profile. Use [testing](TESTING.md) before review.

Check git status and git diff --cached --stat first. Use a focused codex/ branch when creating one. Separate application and tool lockfiles. Review migrations, screenshots and redacted checks in a draft PR only when requested. CI in .github/workflows/ci.yml uses placeholder public build settings. Hosting, SMTP, production secrets and restore readiness require separate verification. No deployment is part of this audit.
