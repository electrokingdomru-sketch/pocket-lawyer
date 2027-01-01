# Architecture

One local Node process serves immutable build outputs by path allowlist and a stateless HTTP API. React holds a single case in tab memory. Raw bytes travel to the loopback file endpoint. A bounded worker returns pages. The browser checks rules, saves annotations in memory and creates editable exports. Only submitted research queries use the local search endpoint. The server does not serve a history.

TypeScript throughout avoids maintaining two independent rule engines in Python and JavaScript. Native Node type stripping runs CLI and tests. esbuild generates the client bundle without SSR or an external asset host. Plain CSS provides themes and responsive layout. SQLite and PostgreSQL are deferred until an explicit durable storage and deletion design is reviewed.

## Source packages

Directory | Responsibility
---|---
packages/contract-analyzer | PocketLaw Contract Engine. Page and line extraction, configurable negotiation checks, protocol
packages/citation-validator | PocketLaw Citation Engine. Integrity, URL, date and exact substring checks
packages/jurisdiction-adapters | PocketLaw Jurisdiction SDK. Registry, host allowlist, versioned RU records
packages/legal-engine | Keyword stems, title and article matching plus date filtering and conservative refusals
packages/document-builder | DOCX parsing and generation, text PDF extraction, guided correspondence
packages/privacy-engine | Pattern-based text masking
packages/legal-calculators | Fixed point penalty computation
packages/model-adapters | Opt-in interface for local Ollama or llama.cpp, unused by the application
packages/benchmark-suite | Synthetic regression checks

Import packages from source. No npm releases yet. [Examples and API](docs/API.md). The application ships one RU ruleset. A new jurisdiction implements the registry and must provide its own query vocabulary, contract rules, date policy and review. Russian-specific ranking and refusal logic is in legal-engine. The HTTP routes currently select RU.

## Trust boundaries

Uploaded text is data. No agent, macro execution, retrieval from document URLs, shell interpolation or automatic transmission. Exports are user initiated. Historical source links open in a separate browser tab. Source ingestion runs only as an explicit local developer operation. See [threat model](SECURITY.md). MCP, cloud inference, multi-user authentication, persistent vaults and scheduled refreshes are out of scope for this candidate.
