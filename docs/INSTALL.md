# Installation and troubleshooting

Use Node 24 LTS (24.15+), npm and a current browser. Run from the checkout root. Use the commands in [README](../README.md). macOS arm64 has been tested. On Windows x64, use the official Node distribution and Git for Windows. If PowerShell does not allow npm.ps1, use npm.cmd for the same commands. No GPU or Python required. Do not disable TLS verification or OS policies.

- npm ci --ignore-scripts installs locked packages, including required platform-specific binaries. Keep optional packages enabled. npm run build checks TypeScript, bundles local assets, and writes dist. Restart the process and refresh the tab after source changes. A refresh clears case data.
- Port conflict on macOS: `PORT=4180 npm start`. On PowerShell set `$env:PORT="4180"` then run `npm.cmd start`. Use that port in the browser. Tests expect 4173.
- Optional Docker Compose: `docker compose up --build`, then `docker compose down`. The image build needs network access. Only the host loopback port should be mapped. Never set POCKET_CONTAINER on the host. This path has not been exercised on the development Mac.
- The manifest, two app icons and service worker are included. Use the install action in a compatible browser on localhost. An installed app still needs its server. A phone needs its own local runtime or a separately secured HTTPS deployment. Phone installation and remote access have not been tested. Do not expose this unauthenticated build to a network.
- Use a text PDF with text on every page. For unsupported layouts export selected paragraphs to UTF-8 TXT in a trusted viewer. Accept or reject Word tracked changes in a copy first. Review the extracted text against the original.
- Local Playwright expects Google Chrome. Hosted CI also uses Chrome. Verify that the system permits browser sandboxing. No account or environment file is required.

## Separate browser-only PWA / Telegram build
Run npm ci --ignore-scripts and npm run build:public; output is dist-public-ocr/ (or explicitly set POCKET_PUBLIC_OUT). Deploy only this static directory to an approved HTTPS host. Do not expose server.ts and do not deploy QA fixtures. OCR requires a modern browser with OffscreenCanvas, WebAssembly and Web Workers; first use loads same-origin model assets. Files remain on device. See PAGES_DEPLOYMENT.md. If OCR or file selection fails in Telegram, use the device browser with the same HTTPS URL; do not send confidential files to a bot chat.
