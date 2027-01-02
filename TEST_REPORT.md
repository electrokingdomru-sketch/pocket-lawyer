# P0 local test report · 2027-01-02
## Scope and provenance
Branch p0/contract-context-20270102, original main e2ce079; V4 source snapshot b58c23d; candidate integrates P0 contract analysis, reviewed source staging, source access research, and optional Pages build workflow. Only synthetic documents used. Existing Sites V4 and remote GitHub main/gh-pages/public-web-beta untouched.
## Executed on cloud Linux (Node 24.24) and Chromium
| Check | Result |
|---|---|
| npm test (original + context/roles/units/conditions/cross-page + reviewed edition registry) | 42/42 pass |
| npm run bench | 20/20 existing internal assertions pass |
| npm run test:public | 6/6 groups pass |
| npm run build | TypeScript + Node local web bundle pass |
| Static public asset allowlist | 18/18 expected files, no unexpected file; original page CSP unchanged |
| git diff --check | pass after whitespace correction |
| Public browser entry | Synthetic_P0.txt imported with 2 high risk findings (90-day payment split over lines, 0.7% supplier penalty on separate line), no risk for explicit buyer prohibition, coverage 4/10 with explicit caveat, source link labelled historical |
| Public browser entry UI | English checklist, feedback/issue links and real-data warning visible; theme toggles dark |
## Independent corrections addressed
Same-page CRLF and original offsets; irrelevant delivery periods; buyer-only penalty in both word orders including modal obligation; supplier-only cancellation; exceptions joined only when conditional continuation is recognizable; same payment-stage/same-unit grouping; mixed units not conflated; conditional alternate deadlines manual-only; detected cross-page fragment warnings and all associated findings manual-only and blocked from protocol; headings/signatures split.
Reviewed edition registry: unsupported retroactive periods rejected; 5/5 tests counted above. Independent official source investigation added no verified current-law records.
## Earlier V4 runtime evidence (not newly rerun for P0)
Actual Chromium synthetic raster PDF and mixed PDF recognized Russian/English with correct page numbers and a 90-day clause; protocol included OCR warning and cancellation worked. Tests do not establish native iPhone compatibility or OCR quality across real contracts.
## Not executed / blockers
Actual GitHub Actions run and Pages source switch, native Safari/iPhone/Telegram P0, full original Playwright E2E suite, Windows/macOS P0, clean Docker build, new live dependency audit, large independent labelled 100+100 benchmark and legal expert review remain pending. No new law date validity claimed. This is a local release candidate, not deployment or legal accuracy certification.
