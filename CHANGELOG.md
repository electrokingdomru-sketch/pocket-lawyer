# Changelog

## 0.1.0-rc.1 · 2027-01-01

Initial candidate with a supplier playbook, exact text offsets, guided drafts, comparison, masking, fixed-point penalties, dated RU excerpts, a bilingual interface and standalone tests.

During development, an inflected payment verb was missed, general supply results outranked payment terms and inconsistent terms were not surfaced. Added matching, ranking and a separate conflict signal. Browser checks exposed an unintended file control and mobile overlay. The print test had hidden its own trigger by activating print CSS too early. It now validates the printed PDF content. See [results](docs/BENCH_RESULTS.md).

## Local P0 candidate · 2027-01-02 (unreleased)
- Preserved public V1–V4 browser source including local PDF text/OCR, DOCX/TXT, limits, diagnostic import, partial/OCR warnings and PWA assets.
- Same-page multi-line clause context with exact offsets; selected negation and party-role corrections; cautious handling of payment stages, different time units and exception continuations; separate keyword coverage checklist. Suspected cross-page/conditional context stays manual-only. No claim of complete legal analysis.
- Added staging-only reviewed-edition importer and fail-closed date checks, including unsupported retroactive periods; no approved new legal records.
- Added locked GitHub Actions Pages build/asset allowlist and explicit deployment gate. Not executed in production.
