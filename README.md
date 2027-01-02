# Pocket Lawyer

[Русский](README.ru.md) · [Developer guide](docs/API.md) · [Safety](SECURITY.md) · [Benchmark results](docs/BENCH_RESULTS.md)

Local tools for checking a Russian equipment supply agreement from the supplier's side. Find a clause, inspect the exact extracted wording and choose changes to include in a negotiation draft. No paid API, database or model is required.

**0.1.0-rc.1 · Experimental.** Negotiation flags do not establish invalidity. The eight legal excerpts are historical. Their applicability today is unknown. Check the complete text and consult qualified counsel before acting.

![Supplier review on a synthetic contract](docs/screenshots/review.png)

## Run on macOS or Windows

Install Node.js 24.15+ (tested on 24.21.0) and Git. Run these commands in Terminal or PowerShell.

```sh
git clone https://github.com/electrokingdomru-sketch/pocket-lawyer.git
cd pocket-lawyer
npm ci --ignore-scripts
npm run build
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). Stop with Ctrl+C. The first install needs npm access. Subsequent starts use local assets. No login. Use a trusted single-user computer. See [installation](docs/INSTALL.md) for Docker, browser and Windows notes.

## Try the included synthetic case

1. Inspect clause 2.2 in the first card. Click the quote to see it in the source. The sample deferral is 90 days.
2. Select the 30-day proposal and create a draft. Edit before exporting to DOCX or printing to PDF. In Settings, set a 100-day threshold to see this finding disappear.
3. Upload a second version and select Compare. Open Legal search and ask about Article 516. Inspect the edition and verification date.
4. Remove documents or clear the query history. Reload to reset the whole workspace.

[Mobile screenshot](docs/screenshots/mobile.png) · [Example](examples/supply.txt)

## Coverage

- 16 configurable Russian supplier-side checks, clause-level context with exact offsets, cautious payment-stage and unit signals, keyword coverage checklist, clause notes, session batches, line comparison and a negotiation protocol.
- The loopback runtime reads text PDFs, basic DOCX and TXT; OCR is provided in the public browser build. No revision acceptance or reliable multi-column extraction. Files up to 5 MB, 80 pages and 250,000 extracted characters. Use trusted files only.
- Search-style Q&A over eight dated excerpts, guided Russian claims and letters, pattern redaction, contractual penalty arithmetic. English navigation is available. Legal content and generated terms remain Russian.
- Local TypeScript libraries, REST and CLI. No automatic legal updates or cloud inference. [Planned work](ROADMAP.md).

## Development

```sh
npm test
npm run bench
npm run e2e
npm audit
```

E2E uses an installed Chrome locally. The audit sends dependency metadata to npm. [Contributing](CONTRIBUTING.md) · [Architecture](ARCHITECTURE.md) · [Source policy](docs/SOURCES.md) · [Privacy](PRIVACY.md) · [Apache-2.0](LICENSE) · [Notices](THIRD_PARTY_NOTICES.md).

## Public browser-only beta (PWA and Telegram Mini App)

Run `npm ci --ignore-scripts`, `npm run build:public`, and `npm run test:public`. Serve only `dist-public-ocr/` over HTTPS; **do not expose the loopback Node server**. TXT (UTF-8), basic revision-free DOCX main text, text-layer PDF (up to 5 MB, 80 pages, 250,000 characters), and pasted text are analyzed locally with bundled PDF.js and a time-limited worker. The public browser build also performs local Russian/English OCR on up to 16 PDF pages without text. First model use needs internet. OCR is approximate; verify original. New experimental image input supports PNG/JPEG, grouped into up to 10 pages in picker order (5 MB/16 MP/6500 px per image, 20 MB combined). Camera capture is explicitly tapped; EXIF orientation is delegated to the browser. Five-minute group limit and cancellation. HEIC, animated PNG, encrypted PDFs and legacy DOC are unsupported. OCR-derived findings require manual comparison with the original; automatic negotiation protocol selection is disabled. In Telegram on iPhone, save attachments to Files and use Browse, or open in Safari. PDF export uses browser printing. The legal corpus remains historical, not an up-to-date legal opinion. Documents and questions stay in tab memory; the hosting provider still sees ordinary loading metadata. The PWA is installable on compatible browsers, and the same HTTPS URL can be configured as a Telegram Mini App with BotFather. No native-store release, Telegram bot credentials, or account creation are included.

For browser smoke testing, build the public package, make a **temporary copy** of dist-public-ocr, then copy tests/public-browser-smoke.html and tests/public-browser-smoke.js into that temporary copy. Serve it from localhost (or HTTPS) with the same CSP. Open public-browser-smoke.html. It verifies synthetic DOCX, text PDF, blank PDF, malformed PDF, UTF-8 TXT, and over-limit text. Do not deploy the QA fixture files.

[Local P0 report](TEST_REPORT.md) · [Reviewed edition staging](docs/REVIEWED_EDITIONS.ru.md) · [Pages build candidate](docs/PAGES_DEPLOYMENT.md). No current legal editions have been promoted to browser search.

Experimental opt-in CLI local-model ordering (not the browser application): see [local-model guide](docs/LOCAL_MODEL.md). No model downloaded and no hosted inference.

The separate P2 constructor candidate includes guided claims/complaints/applications/requests and overdue payment demands. It validates required entries, date ordering and positive RUB amounts, separates user-reported facts and unverified legal basis, and requires preview confirmation before DOCX/PDF/copy. It does not derive laws, evidence validity, deadlines or entitlement; output is an unsigned draft in Russian.

New P2 deterministic calculator API/CLI (not yet a browser UI feature): [explicit scenarios](docs/CALCULATORS.md). Exact RUB decimal arithmetic and user-specified calendars/bounds/rates; no implied legal date/rate or official holiday data.

Separate P2 candidate adds a RU/EN exact scenario GUI above the existing contractual penalty tool, using the same reviewed core as CLI. Explicit boundaries, working weekdays/exceptions, rate basis, absolute RUB cap and payment lists; no official calendar or rates. Results include assumptions and clear on edits. Local only; native browser/mobile runtime still awaits verification.

The separate P2 candidate connects the experimental in-memory case register to the public/loopback GUI with explicit encrypted backup and confirmation before replacement: [case cabinet limitations and API](docs/CASE_CABINET.md). No automatic persistence, document bodies, account or reminders. Synthetic Node WebCrypto tests only; no certified-vault claim.
