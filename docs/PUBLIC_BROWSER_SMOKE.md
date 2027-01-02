# Public browser smoke (synthetic only)

`npm run build:public && node tests/image-browser-smoke.mjs`

Runs the actual static app at a project-subpath loopback server, with synthetic fixtures generated in memory (fixed DejaVu Sans from Ubuntu). Requires the preinstalled Chrome channel as used by the existing GitHub CI E2E config (or explicit `CHROMIUM_PATH` to an already installed working Chromium executable). No browser installation, real documents, external service, OCR-model download beyond the npm lockfile/build, or publication. Missing browser/font/asset is a test failure, not a skip.

Tests cover mobile viewport, single PNG, grouped PNG/JPEG with unreadable page, OCR scanned PDF, exact recognized/missing page warnings and manual-only findings, TXT/text PDF/DOCX exact source, invalid image refusal, deterministic import cancellation with a held local OCR worker request. Tests block service workers and route browser-visible requests to only exact local static GET URLs; local fixture server rejects other routes/methods/payloads. It checks observed requests and errors, not a proof of all browser engine networking or an external security audit.

The standalone `Public browser smoke` workflow on GitHub Actions uses only read permission and commits pinned official actions. Pull request workflows have no deployment, repository write permission or secrets. CI on the actual reviewed commit must succeed before claiming public-browser test success. This is Chromium, not native Telegram, WebKit or physical iPhone validation. Existing server-mode Playwright tests remain separate.
