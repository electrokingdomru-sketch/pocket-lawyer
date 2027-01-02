# Known limitations and blockers · 2027-01-02
- Eight historical legal excerpts only. Current applicability unknown; reviewed-edition import is staging and has no new approved current-law records. Legal review and official dated sources needed; see docs/LEGAL_SOURCE_RESEARCH_2027-01-02.md.
- Rule context and selected roles/negations improved; unusual syntax, punctuation, tables, exceptions, headings, parties and complex stages can still be misread. Cross-page clauses are not merged; a manual warning heuristic detects only some. Coverage checks keywords, not legal essentials or validity. No claim of complete detection.
- OCR works on synthetic scan/mixed PDF in Chromium. It may miss text/figures/signatures; pages with some existing text are not rerendered, so mixed text/image content within one page can be incomplete. No standalone image OCR, encrypted PDF, old DOC or reliable multi-column recognition. Limits and user-held file access are device dependent. First OCR needs fixed static model downloads.
- Actual iPhone/Safari/Telegram OCR, Windows/macOS P0, Docker and print verification in this candidate still need testing. Browser workers do not provide guaranteed heap caps; parser/resource risks remain. OCR allowlist is defense-in-depth; worker-scoped response CSP and full adversarial security review pending.
- No local LLM/RAG yet, models not measured. No authenticated cabinet, encryption-at-rest, persistent matters or certified masking. No paid infrastructure.
- GitHub Pages Actions not executed/activated; old gh-pages remains. Stable release and publication need explicit approval. Current site remains V4.
- No evidence of independent legal accuracy or adoption; internal tests are synthetic regression checks.

## P1 targeted benchmark and lexical limitations
- Russian word-number deadlines (e.g. «шестьдесят календарных дней») are not detected by digit-based matcher; explicit regression XFAIL.
- Conditional cancellation (e.g. only upon material delay) is manual-only when the recognized condition markers are present; broader semantics remain incomplete. Review full clause context.
- Aggregate-cap, warranty-independence and buyer-liability heuristics fixed for demonstrated synthetic cases, not exhaustive; met expectations do not imply absence of other issues.
- Lexical search uses exact normalized tokens and reviewed date-effective staging metadata; zero verified new current-law records. No morphological/semantic retrieval, ranking by legal applicability, or browser integration. No inference model.
