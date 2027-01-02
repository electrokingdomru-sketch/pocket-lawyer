# Security and threat model

This candidate is for a trusted single-user machine and trusted, synthetic inputs. Never publish the HTTP listener, use a tunnel or expose the Docker container to an untrusted network. There is no authentication, tenant boundary or assurance against a malicious local process.

Asset or threat | Current control | Residual risk
---|---|---
Document contents and personal information | Memory-only session, no request logs, no analytics or external model calls, no storage in service worker | Browser extensions, crash reports, swap, print spool, clipboard and exported files are outside our control
Hostile files | File type parsing, 5 MB input, ZIP entry count, bounded main part inflation, XML entity rejection, no external relationships followed, worker deadline 12 s, two concurrent workers | Worker threads share native memory. No antivirus, CDR or OS isolation. Never open unknown attachments. CLI is for trusted files and runs in process
Cross-site requests | Loopback, Host and Origin checks, Fetch Metadata, required POST header, no CORS, CSP, same-origin resource policy | Local tools can call the API. Global limit of 100 API requests per minute is best effort
Injection | React text escaping, XML encoding, no dynamic HTML, no SQL engine, commands or model instructions from documents | Pasted text can still mislead a human. Verify quotes in context and review exports
Source tampering | Reviewed host list, checksums and dates, source-controlled imports | Hashes do not authenticate legal text. Review changes and independently verify editions
Supply chain | Lockfile, disabled lifecycle scripts, audit and read-only CI permissions | Registry advisories do not prove absence of flaws

Reference checklist: [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Before any broader deployment require isolation, authentication, resource quotas, independent review and a deletion policy. Do not store keys in the project. No paid provider is configured.

For a vulnerability, use GitHub's private vulnerability reporting if available. Otherwise open a minimal issue asking for a private channel without exploit details, files, personal data or secrets. Include affected version, impact and a safe synthetic example privately. The current release candidate is the maintenance target.

## Static public beta boundary

The separate `npm run build:public` target is designed for static HTTPS hosting only. It never uses the Node listener or public upload endpoints; parsing and historical lookup run in a bounded same-origin browser worker, and the app-shell cache is limited to static assets. This is an experimental release, not a guarantee of immunity from malicious files or browser/host extensions. Use trusted inputs, check extraction and citations, and do not send confidential documents through Telegram bot messages. Native Telegram WebView file export and installed-device offline behavior require device testing. Do not change the local listener's security boundary to deploy this version.

Public OCR candidate: the original HTML Content-Security-Policy is not relaxed. OCR is opt-in by selecting scanned PDFs, and requires loading the bundled same-origin OCR assets over the normal static HTTPS host. A dedicated classic worker wrapper restricts fetch to fixed model GETs (or locally embedded data URI), rejects redirects/credentials/body-bearing requests, and blocks non-allowlisted script imports, XHR, sockets and nested workers. The wrapper is not a substitute for an enforced worker response CSP. PDF parsing and rendering run separately, one bounded raster (3.5 MP) per page; intermediate canvases are bounded individually and in aggregate. The parser is time-limited, but browser memory limits cannot be guaranteed. No OCR image is uploaded, persisted or cached; rendered text is marked approximate. Use trusted files and confirm OCR results manually.


Photo candidate: PNG/JPEG signatures and header dimensions checked in the worker before native decoding; maximum 5 MB / 16 MP / 6500 px per file, 20 MB / 10 photos per group, 3.5 MP raster and 5 minutes per group. Reject unsupported formats and animated PNG; native decoder vulnerabilities and device memory limits remain possible. No new dependencies, no changed CSP, no background camera. All OCR findings manual-only; no automatic protocol from unverified reconstructed text.

The optional local-model CLI accepts only regular up-to-5-MB documents, rejects final symlinks/FIFOs, detected file identity/size/time changes, requires explicit consent and validates exact evidence IDs/quotes. Its fixed loopback requests have bounded output/time and cannot replace deterministic findings or create legal claims. This is not a guarantee of daemon isolation; operator must verify it. Public builds do not invoke the adapter.
