# Local integration

Start the server from the root. Use loopback only. All POST requests require X-Pocket set to 1. JSON endpoints require exactly application/json. For each file use application/octet-stream without multipart framing. Responses are JSON.

Method | Route | Input and result
---|---|---
GET | /api/sources | All dated records with checksums
POST | /api/research | q (1–900 characters), optional ISO date. Returns caution, results and reason
POST | /api/analyze | text and optional complete profile with days, rate and disabled. Returns findings with quote, page, clause, offsets, why and draft
POST | /api/file/pdf, /api/file/docx, /api/file/txt | Raw bytes. Returns pages, each with text and page or null

Errors include 400 malformed or unsupported input, 403 unauthorized origin, 404 path, 413 size, 415 headers, 429 rate. No persistence or public access. The CLI prints sensitive output to stdout by design. Do not redirect real documents to log collectors.

```sh
node cli.ts review examples/supply.txt
node cli.ts redact examples/supply.txt
node cli.ts ask "ст. 516 ГК РФ" 2026-01-01
curl -H 'Content-Type: application/json' -H 'X-Pocket: 1' --data '{"text":"Оплата через 60 дней."}' http://127.0.0.1:4173/api/analyze
node examples/integrate.ts
```

Offsets use UTF-16 indices into each returned page, start inclusive, end exclusive. TXT line endings are normalized. DOCX pages are logical segments between explicit breaks. Missing page numbers are null. PDF fragments refer to extracted text, not geometry. The analyzer caps lines at 6,000 characters, 6,000 lines and 200 findings to bound the UI. Nested tables, multiple columns and wrapped lines may change order or split relevant statements.

For a new jurisdiction pass a reviewed object with code, hosts and sources to register, then supply it as the third argument to research. Adapt local vocabulary before shipping. Local model adapters accept only predefined loopback endpoints and are disconnected from the product. An integrator must independently authorize any data transfer and validate outputs.

P0 parts combines likely same-page clause continuations; offsets refer to original extracted page string and are UTF-16. Findings remain rule-based. A manual-only page-context signal cannot be used in a generated protocol. coverage(pages) returns candidate keyword matches/evidence or not-found indicators; it does not infer legal absence, adequacy, or completeness.
