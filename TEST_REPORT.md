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

# P1 extended supply benchmark · separate unreleased branch
Recovered from remote P0 branch 56d98ba (equivalent P0 source in PR #6) after cloud workspace reset. The original P0 checkout and V5 artifact were unchanged before reset (confirmed SHA256), P1 originally tested in a separate worktree based on 9cbee42. Both source patches were saved to durable Library before integration. No new AI model is downloaded or used.
The 24 cases in packages/benchmark-suite/supply-scenarios.ts are authored synthetic expectations, not independent lawyer adjudication, prevalence data or 100+100 benchmark completion. Each declares required/forbidden findings or manual-only requirements, checklist evidence and optional exact page/clause; every reported evidence quote must match its original page UTF-16 offsets. Assertions do not guarantee other risks are absent.

| Check | P0 baseline on same 24 fixtures | P1 result |
|---|---:|---:|
| Expected behavior met | 19 | 23 |
| Unexpected failures | 3 | 0 |
| Explicitly known unmet expectations (XFAIL) | 2 | 1 |
| Unexpected known-issue passes (XPASS) | 0 | 0 |

All baseline fixtures evaluated against original P0 analyzer read-only, before and after cloud reset. Three false positives actually observed and repaired:
- warranty-independent: an explicit warranty independence from commissioning must not become a launch-dependent warranty risk.
- aggregate-cap-not-rate: an overall 10% cap is not a daily 10% rate when actual accrual is 0.05% per day. Explicit daily cap or high 0.3% daily rate still remains a rate check; no legal interpretation inferred.
- buyer-liability-only: an explicit unlimited buyer liability is not unlimited supplier liability. The reciprocal supplier example still reports risk.
Known unmet expectation (not a functional pass): word-number-deadline (written-out Russian duration not parsed). The initial second XFAIL implicit-actor-conditional was fixed after independent audit: recognized conditional cancellation is manual-only, exact quote preserved and protocol rejects it. Exact XFAIL signatures: any extra failure, quote mismatch or caught exception fails regression; XPASS fails until expectation is reviewed.

Original worktree before reset: npm test 43/43 including one group evaluating all 24 cases; bench 20/20 existing + 22 PASS, 2 XFAIL; public 6/6; TypeScript/build pass. Recovered code reproduced the same 24-case baseline and final outcomes, existing 20/20 benchmark and targeted test. P1 uses no browser or production interaction and no new legal sources, model or native iPhone test.

## P1 reviewed-edition lexical staging integration
Integrated independently audited restored commit ed03bf0 into this separate branch (local cherry-pick 76615d2). The search module/CLI only read local, reviewed, date-effective staging metadata and exact text; ambiguous/invalid identity history, unreviewed dates and stale matches fail closed. No semantic retrieval, AI inference, actual law records or browser integration. Existing npm test wildcard includes the new synthetic tests automatically. See docs/REVIEWED_SEARCH.ru.md. Recovered combined targeted tests: 20/20 (5 edition registry, 14 lexical and one scenario group). No representation of independent legal precision/recall.

## Final recovered P1 verification (after conditional-cancellation safety fix)
Clean npm ci --ignore-scripts installed 40 existing locked packages after cloud reset, no new model/version. Node 24.24.0: npm test 57/57 including 14 lexical tests and one 24-scenario group; original bench 20/20; expanded bench 23 PASS, 1 XFAIL, 0 FAIL, 0 XPASS; test:public 6/6; TypeScript/build and git diff --check pass. Conditional cancellation regression confirms manualOnly and rejection from protocol; exact page quote verified. Candidate bundle SHA256 app.js a68f8139087cfdbd0a5081f87ae438d3bda9ad86fd3e7ca948992dcf57848e90, sw.js cd1c19a929ea7cf4a80b86ecc07395b1666b4cc1af63f3b2487620d641fab5ac. No production deployment.

## Isolated P1 photo OCR candidate
Base PR7 remote 3e4a26b. Public bundle tests 7/7, existing core tests 57/57, baseline benchmark 20/20 and expanded authored scenarios 23 PASS / 1 XFAIL / 0 FAIL, build/TypeScript passed. Added generated PNG/JPEG signature/dimension checks (including misleading MIME, HEIC, malformed and oversized headers, per-photo/group byte/count caps). Prepared synthetic mobile UI browser smoke in tests/image-browser-smoke.mjs. A local Chromium launch was attempted but the executable wrapper points to missing /usr/lib/chromium/chromium; native iOS camera/EXIF and browser OCR runtime not verified by this attempt. Not deployed.

Independent review found duplicate/conflicting PNG IHDR and JPEG SOF accepted before decode. Fixed by requiring one PNG IHDR and image data/end, scanning JPEG marker segments and entropy-coded scans (escaped FF/restarts), exactly one supported frame, valid SOS and EOI, no DNL. Synthetic regression includes conflicting/unsupported duplicate frames, truncation, DNL; 8/8 public tests pass. Managed browser preview also timed out when opening cloud tab; no successful real browser run for this candidate. JPEG strictness may reject unusual but benign trailing bytes or unsupported frame types. FileList order is browser-provided; no reorder UI. On decode/engine failure all later pages in the selected group are marked unread rather than silently analyzed.

Combined photo + opt-in CLI local-model candidate: exact reviewed adapter commits 428cd85/e4e3e928 cherry-picked without conflicts. Final `npm test`: 59/59 passing (including mock llama.cpp/Ollama, strict quote/ID/fallback and an actual 30-second transport timeout). `npm run bench`: 20/20 baseline; expanded 23 PASS / 1 XFAIL / 0 FAIL. `npm run test:public`: 8/8; `npm run build` includes TypeScript and passed. No model downloaded or actual AI performance measured. Browser UI/OCR runtime and native iPhone not verified. No changes published.

## P2 guided draft candidate
Base PR8 remote 8097071. 13 new synthetic tests cover all five kinds, required parties/channels, facts/request, unknown evidence, chronology, leap dates, prior correspondence pair, payment obligation and overdue date, decimal exactness, unsupported kind, consumer price vs claim amount, unverified legal basis/deadline, input control/length and DOCX escaping/caveat. Full npm test 72/72, baseline benchmark 20/20, expanded 23 PASS/1 known XFAIL/0 FAIL, test:public 8/8, TypeScript/build PASS. Updated affected Playwright consumer scenario to exercise required field errors, 4-step preview, confirmation-gated export and reset on edit. Attempted targeted Playwright; browser launch blocked because Chrome distribution /opt/google/chrome/chrome is absent. Mobile CSS responsive rules included; real browser, mobile viewport and export interaction not verified in this environment. No deployment.

Independent review reproduced invalid DOCX with U+FFFF and overly categorical deadline wording. Fixed by rejecting raw XML-invalid controls/noncharacters and lone surrogate code units before trimming (valid emoji preserved); deadline expressly user-proposed, conformity with law unverified. Targeted draft suite 14/14 after correction, including DOCX extract round trip with emoji; TypeScript/build PASS.

Final combined P2: calculator commit 103b7e7 cherry-picked exactly, no conflicts. npm test 88/88 (14 guided drafts, 15 explicit calculators, 59 inherited); npm run bench 20/20 baseline and expanded 23 PASS/1 known XFAIL/0 FAIL; npm run test:public 8/8; npm run build including TypeScript PASS. Independent wizard recheck GO after XML correction; calculator independent 1,000-case BigInt check reported GO. Existing penalty GUI unchanged. Browser launch remains blocked by absent Chrome; browser/native UX unverified. No release or action on real data.

## P2 explicit calculator GUI + ephemeral cabinet core
Base PR9 remote 12c8190. Eleven targeted synthetic UI adapter/source tests (all PASS): explicit choices, caller calendar/exceptions, no hidden calendar in calendar mode, leap/boundary dates, refused invalid/reversed input, exact decimal/cap zero vs omitted, explicit basis, duplicate payments, overpayment, bounded lists with CRLF and no maxlength truncation, local core reuse and retained legacy penalty. Calculator GUI independent review GO at 7d1ad9e. Mobile Playwright scenario authored for required choices, working dates, stale result clear, zero cap, bilingual output and horizontal overflow; not executed because Chrome was absent in previous local attempts. No real browser/mobile verification.
Cabinet independently reviewed 851b83fc cherry-picked exactly, no GUI connection. Thirteen synthetic Node WebCrypto tests cover case/task/note/version lifecycle, detached/atomic limits, encrypted backup roundtrip/fresh randomness, wrong passphrase/tamper, strict schema/header/KDF concurrency. Node test result 13/13; browser/native WebCrypto not verified. Combined final `npm test`: 112/112 (88 inherited +11 GUI adapter +13 cabinet). `npm run build` (TypeScript + local bundle) PASS; `npm run test:public` 8/8; `npm run bench` 20/20 baseline and expanded 23 PASS/1 known XFAIL/0 FAIL. Git diff --check PASS. No dependencies, outside data, publication or real-case storage. No browser/runtime claim, no inferred legal rules.

## P2 case cabinet UI and public-browser CI candidate
Base PR10 remote 2da8bfe. Seven new synthetic UI adapter/flow/source tests passed: case lifecycle and statuses/notes/task user date/completion/opaque markers; core atomic invalid mutation rejection; exact deletion confirmation; bounded local file read/invalid UTF-8/BOM; passphrase Unicode rules; encrypted download payload, separate import preview, wrong-passphrase/failure non-mutation and exact adoption confirmation; source guards for password DOM clearing, no network/storage and late async results. Independent review GO. The reviewed cabinet crypto core was not changed. Added mobile Playwright lifecycle/download/import/cancel/replace/leave clearing scenario; not executed locally because Chrome absent in preceding attempts. Actual relevant CI must pass before any browser-success claim.
Integrated independently reviewed public browser smoke CI commit 5050f6b exactly (no deployment): static public app Chromium scenario using synthetic PNG/JPEG/PDF/TXT/DOCX, OCR/warnings/limits/cancellation and request allowlist. Local full combined npm test 119/119, npm public static tests 8/8, TypeScript/build PASS, baseline benchmark 20/20 and expanded 23 PASS/1 known XFAIL/0 FAIL. Git diff --check PASS. Neither new browser workflow nor native iPhone/Telegram tested locally. No real data/models/new dependencies or publication.
