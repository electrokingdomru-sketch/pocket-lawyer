# Roadmap · 2027-01-02
## P0 — safe MVP and evidence
- Preserve local processing, no real document transmission, no paid/cloud API by default. Keep Russian/English navigation, light/dark theme, PWA plus Telegram wrapper. V4 OCR source preserved; P0 candidate tested locally; independent legal and cross-platform review pending. Improve exact clause/page/citation or explicit refusal, roles/negation, incomplete text and coverage; do not treat keywords as legal proof.
- Reproducible GitHub Actions Pages candidate built with locked dependencies and allowlisted static assets; actual workflow run, settings change and release require owner approval. Keep existing working site until smoke testing confirms replacement.
- Historical statutory snippets only. Offline reviewed-edition staging importer with date/source/checksum validation added. Approve authoritative sources and complete effective dates before moving any record into legal corpus or retrieval. Zero new verified current-law records.
- Establish independent labelled benchmark, target 100 relevant + 100 negative/ambiguous scenarios, source/citation checks, precision/recall, platform and OCR stress. Internal 20 scenarios and targeted regression groups are not a population-level accuracy estimate; do not label them 100+100.
## P1 — real device and reliability
- iPhone Safari/Telegram, Windows/Linux/macOS clean installs, offline lifecycle, accessible mobile UI and export. OCR photographs (standalone images, rotation, resolution limits, partial-page images, multiple columns) not yet implemented. Improve OCR confidence and review of original page rendering. Stronger worker response CSP if supported, security tests and dependency audit.
- Extend dated law corpus with vetted official sources and update workflow; require exact quote, article, date, and link or refusal. Expand playbooks for sale, rent, services, employment only after expert review.
- Local AI/RAG evaluation (not shipped): candidates Ministral 3 3B Q4 (~2.15 GB reported) and Qwen3.5-4B Q4 (~3.3 GB reported); sizes and compatibility unmeasured, weights/licences/release versions/quantizations not yet confirmed. Test CPU/GPU/memory, Russian legal retrieval, hallucination and refusal before choosing; preserve deterministic rule engine and source-grounded check. No remote inference without explicit opt-in.
## P2 — features and product
- Additional generators (claims, agreements, protocol templates), legal calculators with dated assumptions, client workspace/account and encrypted multi-matter storage, permissions; integrate only after privacy/security review. Local-only by default.
- Integrations (MCP, Telegram, accessible API) with explicit authorization and minimal data, no credential exposure.
- Real competitor comparison of capabilities, costs and privacy using owner-provided references and independent source verification, not marketing claims. See separate docs/COMPETITIVE_ANALYSIS.md; verify current claims before relying on them.
- Independent usability tests, feedback and explicit release approval; no exaggerated adoption, market superiority or legal outcome guarantees.

## P1 progress: authored supply regression suite and lexical staging
An unreleased separate P1 branch adds 24 targeted supply-contract hypotheses with explicit positive/negative, evidence and manual-only assertions, plus before/after comparison. 23 currently meet expectations; one documented behavior remains unmet. Three observed false positives corrected (warranty negation, aggregate cap versus rate, buyer-only liability). Conditional cancellation is now manual-only for recognized condition/exception markers; written-out numeral parsing remains an explicit tracked failure, not silently counted as pass. These fixtures are NOT the planned independently adjudicated 100+100 corpus. Continue with representative redacted/synthetic fixtures, external legal review, missed-risk adjudication and precision/recall only after labelling.
The separate P1 lexical search candidate is implemented for manually reviewed date-effective staging records, with exact identifiers, normalized lexical tokens and conservative refusal. It is not semantic retrieval or a browser legal corpus. See docs/REVIEWED_SEARCH.ru.md. No model or real law records downloaded; still need verified corpus, human legal review, production integration, security and broader independently labelled benchmark.


Photo OCR candidate: local PNG/JPEG grouping and explicit capture implemented on isolated P1 branch. Native iOS camera/EXIF behavior, HEIC and human accuracy benchmark remain unverified; no deployment.

Opt-in local-model adapter prototype (CLI only) is implemented and tested with mock local daemons. Before end-user enablement, evaluate on real installed model with synthetic benchmark, device timing/RAM and privacy/log configuration. Local OCR browser QA and native iPhone remain release gates. No public AI route or model weights bundled.

P2 draft constructor candidate implemented: four-step local wizard, explicit evidence status, recipient/channel, chronological dates, payment demand reference and amount, unsigned draft and preview/export confirmation. Templates are not jurisdiction-specific procedural advice and do not establish claim eligibility; validated legal-source integration, procedural submission rules, native-device verification and counsel review remain future work.

P2 explicit scenario calculator core/CLI added; browser calculator UI remains the earlier penalty calculator. Future release may expose new calculators via a separate guided UI with verified user-selected calendar/rate bases. Do not infer statutory rules, official holidays, limitation periods or updated law from arithmetic alone.

P2 exact calculator GUI candidate implemented with same core as CLI, RU/EN, explicit parameters/results and input refusal. Existing penalty UI retained. Native browser/mobile layout and interaction must still be verified; legal calendar/rate data is not inferred or bundled.

Case cabinet core candidate integrated; future opt-in UI must present clear local-session and encrypted backup boundaries, explicit confirmation before replacement, no auto storage, no inferred legal due dates, and browser/native WebCrypto tests. No real client documents or sensitive use before independent review of client UI and privacy. No account/server sync yet.


P2 cabinet GUI candidate implemented with reviewed core, explicit confirmations, no persistence, secure-context checks and user-visible limits. Synthetic CI browser scenario prepared; actual browser/Telegram tests and independent application security review remain release gates.
