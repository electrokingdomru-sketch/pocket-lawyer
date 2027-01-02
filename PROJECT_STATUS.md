# Project status · 2027-01-02
0.1.0-rc.1 (experimental), Apache-2.0. Repository: https://github.com/electrokingdomru-sketch/pocket-lawyer.
- Public Sites V4 is live per owner-thread deployment. It provides browser-only local PDF/DOCX/TXT and Russian/English OCR for PDF pages lacking extracted text. Chromium synthetic full scan, mixed PDF, risk retrieval, OCR warning in protocol and cancellation were tested. Native iPhone Telegram OCR remains unverified.
- GitHub main e2ce079; gh-pages 11dac246 is an older static build, public-web-beta 6bec00b is the earlier V1 source branch. This work preserves V4 source commit b58c23d in a new local branch p0/contract-context-20270102. P0 is not pushed, merged or published.
- P0 improves clause context, exact page-specific offsets, selected party/negation cases, exception review and same-stage same-unit deadline checks. Keyword coverage checklist is separate from negotiation risks. Detected cross-page and conditional ambiguous findings require manual review; no unified quote is fabricated. This is not general NLP or legal validity detection.
- Reviewed edition staging/import is implemented and tested; official source research documented; zero additional verified current legal editions added. Public legal search remains eight historical excerpts, applicability not established. No AI inference, RAG, accounts or network document processing.
- See TEST_REPORT.md, ROADMAP.md, DECISIONS.md, BLOCKERS.md and docs/PAGES_DEPLOYMENT.md.
Original project reports macOS Apple Silicon local tests (23 unit, 20 benchmark, six Playwright, dependency audit at that time); that historical verification is not a new P0 test.

## P1 separate experimental branch
P1 from remote P0 56d98ba adds 24 authored supply-context regression hypotheses (23 meet expected behavior, 1 specific XFAIL, 0 unexpected failures; not a legal accuracy benchmark) and three targeted false-positive corrections plus manual-only conditional cancellation. It also integrates an offline, read-only lexical search over the reviewed-edition staging registry, exact identifiers/date bounds and exact-token matching, fail-closed for invalid/ambiguous histories. No embedding model, semantic search, AI inference, current legal corpus or browser integration is claimed. Zero additional verified current legal records; browser search is unchanged. P1 is independent of P0/V5 live status.


Separate P1 image OCR candidate from PR7 remote 3e4a26b; no published update. PNG/JPEG photos grouped as pages, explicit camera file picker, local bounded decode/recognition, partial warning and manual-only OCR findings. No HEIC, no new dependencies. Native iPhone/Telegram unverified.

This photo candidate also integrates independently reviewed, opt-in local-model CLI adapter commits 428cd85/e4e3e928. The deterministic review still returns all findings; the daemon can only order existing exact evidence for manual review. Six excerpts / 3,000 UTF-16 units, explicit consent, incomplete identifier filter, fixed loopback endpoint, schema/quote validation and fallback. No model weights, real model run, public UI integration, new legal sources, or cloud AI; see docs/LOCAL_MODEL.md.
