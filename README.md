> **Live demo:** [https://ericore.onrender.com](https://ericore.onrender.com)
> Single-operator, dry-run demo. Free-hosted database records may reset after service restarts.

# EriCore Evidence Platform

<p align="center">
  <img src="apps/command-center/web/ericore-mark.svg" alt="EriCore logo" width="96" height="96">
</p>

<p align="center">
  <strong>Primary measurements in. Reproducible evidence out.</strong><br>
  A dry-run-first evidence-mining platform, organized as a multi-app, multi-service monorepo.
</p>

<p align="center">
  <img alt="Node.js 22.5+" src="https://img.shields.io/badge/Node.js-22.5%2B-339933?logo=node.js&logoColor=white">
  <img alt="JavaScript ES modules" src="https://img.shields.io/badge/JavaScript-ESM-F7DF1E?logo=javascript&logoColor=222">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-blue.svg">
  <img alt="Continuous integration workflow configured" src="https://img.shields.io/badge/CI-workflow%20configured-64748b">
  <img alt="Live submissions disabled" src="https://img.shields.io/badge/Delphi%20writes-disabled-lightgrey">
</p>

> **Project status:** This repository has a working local product slice and production-oriented service boundaries. It is not yet the complete production system described in the PRD. Live Delphi submissions are disabled. Synthetic data in screenshots is for illustration only.

---

## Table of contents

- [Hackathon submission readiness](#hackathon-submission-readiness)
- [1. Product at a glance](#1-product-at-a-glance)
- [2. The problem](#2-the-problem)
- [3. Product principles](#3-product-principles)
- [4. What the product does](#4-what-the-product-does)
- [5. Product tour and screenshots](#5-product-tour-and-screenshots)
- [6. How the system works](#6-how-the-system-works)
- [7. How we built it](#7-how-we-built-it)
- [8. Technology stack](#8-technology-stack)
- [9. Repository map](#9-repository-map)
- [10. Quick start](#10-quick-start)
- [Deploy the single-operator dry-run workbench](docs/deploy.md)
- [Deploy the static Command Center on Vercel](docs/vercel.md)
- [11. Operator workflow](#11-operator-workflow)
- [12. CLI reference](#12-cli-reference)
- [13. Local API reference](#13-local-api-reference)
- [14. Data model and persistence](#14-data-model-and-persistence)
- [15. Security, privacy, and trust boundaries](#15-security-privacy-and-trust-boundaries)
- [16. Configuration reference](#16-configuration-reference)
- [17. Container image](#17-container-image)
- [18. Quality, CI, and testing status](#18-quality-ci-and-testing-status)
- [19. Operations and runbooks](#19-operations-and-runbooks)
- [20. Implementation status and roadmap](#20-implementation-status-and-roadmap)
- [Security engineering documents](#security-engineering-documents)
- [21. Contributing](#21-contributing)
- [22. Governance and conduct](#22-governance-and-conduct)
- [23. License](#23-license)
- [24. Frequently asked questions](#24-frequently-asked-questions)
- [25. External references](#25-external-references)

---

## Hackathon submission readiness

**Checked:** 2026-12-08 against the [DoraHacks listing](https://dorahacks.io/hackathon/delphi-agent-competition2) and the [Delphi competition rules](https://competition.delphi.fyi/). **Verdict:** this repository is ready to submit as a **working dry-run demo**, but it does **not** yet satisfy the live competition requirements for prize eligibility. The Delphi submitter is intentionally disabled. Do not describe this build as a live competing agent.

### Submission package

| Requirement | Status | Evidence |
| --- | --- | --- |
| Public build repository | Met | [github.com/opeblow/ericore](https://github.com/opeblow/ericore) is public |
| Demo video | Met | [youtu.be/ZMmTcieclGw](https://youtu.be/ZMmTcieclGw) |
| Working demo URL | Met (dry-run) | `https://ericore.onrender.com` returned HTTP 200 on 2026-12-08; the free instance may sleep or reset |
| README explains product, architecture, operation, and limits | Met | this file and `docs/` |
| Reproducible local run | Met | `npm test` → 13 passed; `npm run check:syntax`; `npm run doctor` |
| CI configuration | Met (baseline) | `.github/workflows/ci.yml` runs install, syntax, tests, doctor, and image build |
| Vercel static frontend path | Prepared | `docs/vercel.md`, `vercel.json`, and `test/vercel-proxy.test.js`; deploy requires a Vercel login |
| Live agent entry | Not met | no live submit path; see the competition table below |

### Competition requirements

| Requirement | Status | Evidence |
| --- | --- | --- |
| Registered wallet, DoraHacks entry, and agent name | Operational | must be completed by the entrant; not verifiable in code |
| Delphi API key, live terms acceptance, and contract verification | Not met | `npm run doctor` reports `liveSubmissionEnabled: false`, `contractVerified: false` |
| Agent identity headers (`X-Agent-Id`, `X-Agent-Harness`, `X-Agent-Model`) | Not met | no Delphi client or sender exists; `services/submitter/src/index.js` |
| Live evidence submission and receipt polling | Not met (disabled) | `submitEvidence()` throws; `docs/product/implementation-status.md` |
| At least 10 judged submissions across 3 markets | Not met | requires live submission; this build has no judged receipts |
| 3 submissions per market; 3 files per submission | Partial | limits exist in `packages/policy/src/index.js`; no live quota ledger |
| 5 submissions per UTC hour | Partial | `LIMITS.hourly` gate check; no UTC token bucket wired |
| 8,000-character note; decisive fact in first 300 characters | Met (gate) | `evaluateCandidate` in `packages/policy/src/index.js`; `test/policy-compute.test.js` |
| Banned odds, prices, probability, and trading wording | Met (gate) | `BANNED` regex in `packages/policy/src/index.js`; policy test |
| WAF “table” pattern sanitizer | Implemented, test gap | `sanitizeWafPattern` exists; no dedicated WAF regression test |
| Deterministic idempotency key | Partial | `idempotencyKey()` exists; no submitter consumes it |
| Direction lock (no both sides of a market) | Not met | no direction enforcement in the gate or state machine |
| Duplicate refunds (10 per 24 hours) | Not met | limit constant only; no refund reconciliation |
| Duplicate and novelty scoring | Partial | fingerprint, Bloom filter, and Jaccard similarity in `services/novelty`; not wired to a submit path |
| Evidence cutoff and market status | Met (local) | market feed normalization removes odds; UI shows cutoff and status |
| New-market detection within 2 minutes | Partial | conditional poller exists; no continuous scheduler loop in this build |
| Primary-measurement compute with method and input hash | Met (one adapter end to end) | Theil–Sen, recession, ensemble, and counter methods in `packages/compute`; PEGELONLINE wired through the API |
| Snapshot-backed provenance | Met (local) | `source_snapshots`, `computed_facts`, and `attachProvenance` in `packages/persistence` and `packages/compute` |
| Independent verifier | Not met | `verifyRecomputation` boundary only; no independent worker or re-fetch |
| Hash-chained audit log | Met (local) | immutable `events` triggers and `appendEvent` in `packages/persistence`; `/api/audit/verify` |
| Strike guard and kill switch | Met (local) | gate halts at 2 strikes; control API covered by `test/deploy.integration.test.js` |
| Secrets kept out of the browser | Met (local) | no API-key input or submit path in the web tier; doctor checks presence only |
| PostgreSQL row-level security and multi-tenant isolation | Not met | local SQLite, single-operator slice |
| Alerts, tracing, and backup/restore | Not met | runbook and plan documents only |

### Verification run

```text
npm test                 13 passed, 0 failed
npm run check:syntax     JavaScript syntax checks passed
npm run doctor           status: ready; mode: dry-run; liveSubmissionEnabled: false
curl https://ericore.onrender.com/   HTTP 200
```

**Bottom line:** the submission package is ready for a dry-run demo, but the live prize requirements are not met. Closing them requires a reviewed Delphi adapter, terms acceptance, secret isolation, outbox and receipt handling, a UTC quota ledger, direction lock, and an independent verifier. The repository deliberately fails closed until those controls exist.

---

## 1. Product at a glance

EriCore is an evidence-mining workbench. Its name combines **Eri**, the Yoruba word for evidence, with **Core**: a dependable center for turning primary measurements into reviewable evidence. It takes machine-readable measurements, computes a reproducible value from a stored input snapshot, and prepares that fact for human review against market resolution criteria.

The current local application supports an authenticated operator workspace, public market metadata sync, an allowlisted PEGELONLINE gauge adapter, deterministic hydrology projections, snapshot-backed candidate facts, a deterministic policy gate, local review controls, and a hash-chained event view. It binds to loopback and starts in **dry-run** mode.

The full target is larger: independent pipeline workers, durable queues, PostgreSQL with row-level security, isolated secret management and Delphi submission, receipts and reward reconciliation, a complete numerical adapter library, alerting, and a multi-tenant Command Center. The repository is laid out for those product boundaries, and each boundary documents whether it is implemented, partial, disabled, or planned.

| | |
| --- | --- |
| Product category | Evidence research and operator tooling |
| Primary user | Evidence-mining operator |
| Main interface | Command Center web application |
| Additional interface | `ericore` CLI |
| Core runtime | Node.js, ECMAScript modules |
| Default mode | Dry-run |
| Live Delphi writes | Disabled |
| Production readiness | Not production-ready; see [implementation status](docs/product/implementation-status.md) |

## 2. The problem

Prediction-market evidence agents often repeat public reporting. If a forecaster has already absorbed the same article or obvious fact, another summary adds little information. At the same time, evidence submission has strict format limits, submission quotas, duplication rules, standing risks, and an upstream API contract that can change.

The product goal is to find evidence that is **computed from instruments and primary records**, preserve exactly which data produced each value, and block unsafe or low-quality submissions before they leave the system. This calls for more than a prompt and a submit button: it requires controlled data acquisition, reproducible calculations, novelty checks, deterministic policy, operator review, idempotency, and a traceable verdict ledger.

### Intended outcomes

- Produce evidence that is new, relevant to resolution criteria, and independently checkable.
- Keep restricted wording, quota violations, duplicate submissions, contradictory directions, and unsafe requests out of the submit path.
- Make every fact traceable from source snapshot through computation, note, review, submission, and verdict.
- Keep the operator in control until supervised operation has demonstrated that the system is safe.
- Grow from a local workbench into an isolated multi-tenant evidence platform without mixing tenants' keys or submissions.

## 3. Product principles

1. **Compute from primary records.** A derived value carries its method and input hash. An LLM never supplies a numeric result.
2. **Fail closed.** Unknown contracts, missing provenance, stale data, policy failures, and uncertain quota state stop the candidate.
3. **Review before risk.** Dry-run is the fresh-install default. Supervised review is the first intended live operating mode.
4. **Keep secrets out of the web tier.** The browser and Command Center must not receive the Delphi key.
5. **Make state inspectable.** Candidates, adapter health, mode, event history, and local policy results are visible to the operator.
6. **Do not confuse scaffolding with a running service.** Service descriptors and target architecture are marked separately from implemented workers.
7. **Keep competition intelligence private.** The source catalogue and tuning parameters stay private during the competition window.

## 4. What the product does

### Implemented in the local slice

- One-time local owner setup, salted password hashing, persistent sessions, and CSRF checks for mutations.
- Market metadata polling with conditional request validators and content-addressed source snapshots.
- Removal of odds fields from normalized market records and from browser/CLI display.
- Explicit source adapter allowlists, bounded HTTP responses, timeout and redirect controls, and DNS checks.
- PEGELONLINE gauge readings normalized into timestamp/value samples.
- Theil–Sen trend projection with deterministic bootstrap interval.
- Snapshot storage and exact candidate-fact matching against a server-created fact associated with a market.
- A deterministic gate for fact provenance, note size, item count, source URLs, restricted wording, WAF pattern, novelty threshold, hourly quota, market cap, strike state, and dry-run state.
- Kill switch, local supervised/dry-run mode control, candidate review state, hash-chained events, and chain verification.
- Local CLI doctor, metadata listing, and policy dry-run.
- A template-only note composer, a partial novelty module, verifier callback boundary, pure posterior update, feedback draft validator, and service registry that fails closed for non-production service statuses.

### Explicitly not available yet

- Live Delphi evidence submission or contract/terms verification.
- API-key vaulting, submitter-only egress, transactional outbox, receipt polling, duplicate-refund reconciliation, and live strike ingestion.
- Independent recomputation worker and complete novelty/MinHash pipeline.
- Durable BullMQ queues, PostgreSQL RLS, S3-compatible object storage, KMS envelope encryption, hosted authentication/MFA, or production alerting.
- Autonomous mode, production-qualified multi-tenant deployment, restore drills, multi-tenant authorization review, or evidence explorer. A single-operator dry-run Compose path is provided, but has not been Docker-runtime tested here.

An `approved` candidate is a local operator decision only. It does **not** send evidence to Delphi.

## 5. Product tour and screenshots

Screenshots below are actual captures of the local web UI using synthetic demo records in a disposable database. They do not show real market data, a real operator account, competition earnings, or live adapter results. The [screenshot guide](docs/screenshots/README.md) explains how to regenerate them.

The [public landing page](docs/screenshots/00-landing.png) introduces the product, its evidence workflow, and its current dry-run boundary.

### Landing page

Introduce EriCore's evidence-first approach, traceable workflow, operator review, and dry-run safety boundary.

![EriCore public landing page](docs/screenshots/00-landing.png)

### First-run setup

Create the private local workspace and initial owner account. Passwords are never stored in plaintext.

![First-run workspace setup screen](docs/screenshots/00-setup.png)

### Overview

See local ledger totals, judged-submission eligibility counters, hourly usage, account standing, system readiness, and next operator actions. Values are local records, not competition results.

![Command Center overview screen](docs/screenshots/01-overview.png)

### Markets

Inspect synced market questions, evidence cutoffs, evidence availability, and status. Odds are intentionally omitted from the interface.

![Market board screen](docs/screenshots/02-markets.png)

### Candidate queue

Review the candidate's computed value, note preview, method, timestamp, input hash, policy result, and local review controls.

![Candidate queue screen](docs/screenshots/03-candidate-queue.png)

### Submission timeline

The timeline is backed by local submission records. The current screenshot shows the empty state because no real Delphi submission path is implemented.

![Submission timeline empty state](docs/screenshots/04-timeline.png)

### Sources

View adapter health and identify which evidence source families are available in this build.

![Source adapters screen](docs/screenshots/05-sources.png)

### Audit log

Inspect the hash-linked local event stream and request event-chain verification.

![Audit log screen](docs/screenshots/06-audit-log.png)

### Settings and emergency controls

Inspect operating mode, integration readiness, and kill-switch state. Autonomous mode is unavailable.

![Settings screen](docs/screenshots/07-settings.png)

### New candidate

Choose a market, provide a supported PEGELONLINE endpoint, fetch readings, compute the projection, and then write a note for the policy gate.

![New candidate form](docs/screenshots/08-new-candidate.png)

## 6. How the system works

### Target evidence pipeline

![EriCore platform architecture: evidence pipeline, operator control plane, and target infrastructure](docs/architecture/ericore-system-architecture.svg)

The image is the quick visual guide. The Mermaid source below keeps the primary data-flow path editable in GitHub.

```mermaid
flowchart LR
  M[Market feed] --> P[Market poller]
  P --> S[Market snapshots]
  S --> R[Resolution spec]
  R --> PL[Planner]
  PL --> A[Allowlisted adapters]
  A --> SS[Immutable source snapshots]
  SS --> C[Deterministic compute]
  C --> N[Novelty]
  N --> CO[Composer]
  CO --> V[Independent verifier]
  V --> G[Deterministic policy gate]
  G --> Q[Durable approval queue]
  Q --> O[Operator review]
  O --> SU[Isolated submitter]
  SU --> D[Delphi Evidence API]
  D --> L[Verdict and bounty ledger]
  L --> LE[Planner learner]
```

### Current request path

```mermaid
sequenceDiagram
  actor Operator
  participant Browser as Command Center UI
  participant API as Local API
  participant Adapter as PEGELONLINE adapter
  participant Compute as Compute package
  participant DB as SQLite
  Operator->>Browser: Choose an open evidence market
  Browser->>API: Request source calculation (CSRF protected)
  API->>DB: Confirm market is present and open
  API->>Adapter: Fetch allowlisted gauge measurements
  Adapter-->>API: Normalized timestamp/value observations
  API->>Compute: Project to market close time
  Compute-->>API: Value, interval, method, timestamp
  API->>DB: Store snapshot and market-scoped computed fact
  API-->>Browser: Computed fact and input hash
  Operator->>Browser: Write evidence note
  Browser->>API: Create candidate
  API->>DB: Match submitted fact to stored computation
  API-->>Browser: Candidate and deterministic gate result
```

The second diagram is the implemented local path. The full target pipeline is architectural intent; services listed as pending are not silently simulated.

## 7. How we built it

The repository is split by product responsibility rather than a single application folder:

- **Apps** own user surfaces and entrypoints.
- **Packages** own reusable domain logic and platform interfaces.
- **Services** own isolated pipeline stages and worker contracts.
- **Infrastructure** owns runtime/deployment resources.
- **Docs and ADRs** preserve product context, decisions, and operational procedures.

The local slice uses direct Node.js modules so a developer can run it without provisioning Postgres, Redis, an LLM provider, or a Delphi key. Production design remains represented in service interfaces and documentation, but deployment-specific systems are not claimed to work until they have code and qualification.

### Design and data decisions

- The computation path stores normalized primary observations and a hash before candidate creation.
- A computed fact is scoped to both workspace and market; a browser cannot invent a hash and use it as proof.
- Market snapshot storage preserves the fetched feed for replay; normalized market records and UI omit odds.
- Source fetches deny arbitrary hosts and redirects, cap response sizes, and use finite timeouts.
- Events and source snapshots have SQLite update/delete triggers in the local foundation.
- The codebase marks worker status explicitly (`partial`, `local_foundation`, `disabled`, and similar); only an `implemented` stage may pass the production service guard.

### Important design limits

SQLite and a single local process are suitable for this development slice, not the PRD's scale or tenant model. The local API does not yet perform an independent second-process verification, and local code-level triggers are not a substitute for database roles and production tamper controls. See [ADR 0001](docs/adr/0001-local-foundation.md), [ADR 0002](docs/adr/0002-live-submission-gate.md), and [ADR 0003](docs/adr/0003-fact-provenance.md).

## 8. Technology stack

| Area | Current implementation | Production target from the PRD | Why / status |
| --- | --- | --- | --- |
| Runtime | Node.js 22.5+, native ECMAScript modules | Node.js 22 | Official Delphi SDK is TypeScript-compatible; current local slice uses native APIs |
| Web client | HTML, CSS, browser JavaScript | Next.js App Router, Tailwind, Lucide | Current UI is lightweight and dependency-free; production frontend migration remains open |
| HTTP API | Node `http` module | Versioned authenticated REST API | Local-only routes exist; production API contract/authz is pending |
| Local database | Built-in `node:sqlite`, WAL | PostgreSQL 16 + RLS | Local durability for the prototype; no production isolation claim |
| Queues | None in current app | Redis + BullMQ | Durable worker orchestration not implemented |
| Numerical compute | Pure JavaScript package | Python 3.12 scientific worker pool for advanced methods | Current adapter needs basic robust regression; Python pool remains planned |
| Validation | Domain-specific runtime guards | Shared Zod schemas | Contracts package has foundational validators; full shared schemas pending |
| Identity | Scrypt passwords, opaque sessions, CSRF | Clerk, MFA, passkeys, role-based tenant authz | Local first-run owner only |
| Source egress | Native fetch, DNS lookup, explicit allowlists | Egress proxy plus adapter pools | Local safeguards exist; production proxy/isolation pending |
| Secrets | Environment presence indicator only; no submitter | KMS envelope encryption and secret manager | No live key use/storage in this build |
| Observability | Local adapter health, audit events | OpenTelemetry, Sentry, alerts, metrics | Logging/metrics pipeline pending |
| Package workspace | npm workspaces and pnpm workspace map | pnpm + Turborepo | Monorepo boundaries are present; task orchestration is not enabled yet |
| CI | JavaScript syntax check and CodeQL workflow | Unit/property/numerical/contract/integration/security/E2E gates | Full CI suite remains a release blocker |
| Container | Dockerfile for isolated evaluation | Hardened, scanned, digest-pinned service images | Image security qualification is pending |

## 9. Repository map

```text
.
├── apps/
│   ├── cli/                         # EriCore CLI
│   └── command-center/
│       ├── api/                     # local authenticated HTTP server
│       └── web/                     # static operator interface
├── packages/
│   ├── compute/                     # robust projection and estimation methods
│   ├── config/                      # typed configuration and redaction helpers
│   ├── contracts/                   # domain fact and event contracts
│   ├── identity/                    # local owner setup and sessions
│   ├── observability/               # safe structured logging interface
│   ├── persistence/                 # SQLite schema and event chain
│   ├── planner/                     # EV, Beta sampling, and max heap
│   ├── policy/                      # deterministic gate and idempotency
│   └── source-adapters/             # bounded primary-source adapters
├── services/
│   ├── composer/                    # deterministic template helper; provider pending
│   ├── feedback/                    # manual draft validation; sending pending
│   ├── learner/                     # pure Beta posterior updates
│   ├── ledger/                      # local hash-chain facade
│   ├── market-poller/               # bounded feed fetch and normalization
│   ├── novelty/                     # Bloom filter and n-gram similarity primitives
│   ├── orchestrator/                # local candidate and operator workflow
│   ├── submitter/                   # intentionally disabled write boundary
│   ├── verifier/                    # recomputation boundary; worker pending
│   └── registry.js                  # explicit stage status and fail-closed guard
├── infra/
│   ├── docker/                      # single-host dry-run image and guidance
│   ├── postgres/                    # production DB plan and migration policy
│   ├── redis/                       # durable queue design notes
│   └── terraform/                   # cloud boundary and prerequisites
├── docs/
│   ├── adr/                         # accepted architecture decisions
│   ├── architecture/                # diagrams, trust model, service boundaries
│   ├── deploy.md                    # single-host dry-run deployment runbook
│   ├── product/                     # status and roadmap
│   ├── runbooks/                    # incident and recovery procedures
│   ├── screenshots/                 # product captures and capture guide
│   └── security/                    # data classification
├── scripts/                         # repo checks, deployment smoke, screenshot capture
├── test/                            # Node unit and deploy-flow integration tests
├── .env.example                     # deployment template with blank secrets
├── docker-compose.yml               # single-host dry-run stack
├── package-lock.json                # npm workspace lockfile
├── .github/                         # CI, CodeQL, issue forms, PR template
├── AGENTS.md                        # repository-specific agent instructions
├── PRIVACY.md
├── SECURITY.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── GOVERNANCE.md
├── SUPPORT.md
└── LICENSE
```

Every app, package, and service has its own README. Start with [apps](apps/README.md), [packages](packages/README.md), [services](services/README.md), [infrastructure](infra/README.md), or [architecture docs](docs/architecture/README.md).

## 10. Quick start

### Prerequisites

- Node.js 22.5 or later (the runtime uses the built-in SQLite module).
- Windows, macOS, or Linux for local development.
- No third-party npm dependencies are required for the current local app.

### Start the Command Center

```sh
npm start
```

Open <http://127.0.0.1:3000>. On first use, create the owner account with an email address and a password of at least 12 characters. Later launches show the sign-in form. The app binds to loopback by default and creates `./data/ericore.sqlite`.

### CLI

```sh
npm run ericore -- doctor
npm run ericore -- markets
npm run ericore -- dry-run
```

`markets` performs a public market-feed read. The web app also polls market metadata after startup. Candidate creation requires a currently evidence-open market and a successful supported primary-source computation.

### Data location

To put the SQLite file somewhere else, set `DATABASE_PATH` before starting the process. `ERICORE_DB_PATH` remains a compatibility alias. The database and its WAL files contain account/session records, market/source snapshots, candidate notes, computed facts, and audit events. Protect it as private operator data.

## 11. Operator workflow

1. **Create the local workspace.** Use the first-run screen. This creates a local owner identity; it does not register a Delphi competition entrant.
2. **Sync markets.** Use **Sync markets** on Overview or **Sync now** on Markets. The market feed is public; imported market rows omit odds.
3. **Wait for an evidence-open market.** Market status `open` alone is not enough; the feed must also report that evidence intake is open and the cutoff must not have passed.
4. **Draft a candidate.** Select the market and a PEGELONLINE measurement endpoint matching the adapter's host and path allowlist.
5. **Fetch and compute.** The API normalizes readings, stores the snapshot, computes a Theil–Sen projection to the market close timestamp, and returns the fact and input hash.
6. **Write the note.** Put the decisive number in the first 300 characters, identify the source and timestamp, explain the calculation and uncertainty, and say what new observation would invalidate it. The policy gate rejects restricted market/trading language.
7. **Review the gate.** A candidate is not approval-ready in dry-run mode. Supervised mode can represent a local operator review, but it still cannot submit to Delphi.
8. **Inspect audit and adapter status.** Use Sources and Audit log to understand the local pipeline history. Earnings, quotas, and eligibility are derived from local records only.

### Supported source endpoint shape

The first integrated adapter accepts PEGELONLINE measurement endpoints hosted at `pegelonline.wsv.de` under `/webservices/rest-api/v2/stations/<station-id>/W/measurements.json`. Do not use this adapter as a generic URL fetcher. GitHub release and Open-Meteo fetch helpers exist, but they are not wired to end-to-end candidate calculations.

## 12. CLI reference

| Command | Behavior | Network/write behavior |
| --- | --- | --- |
| `npm run ericore -- doctor` | Reports Node/SQLite prerequisites, API-key environment presence, and contract status | No writes; no API key is read or sent |
| `npm run ericore -- markets` | Fetches and prints public market metadata with odds removed | Read-only public request |
| `npm run ericore -- dry-run [0x…]` | Computes a sample fact fingerprint and idempotency key, then shows gate issues | No network or submission |
| `npm run check:syntax` | Parses JavaScript files under apps, packages, and services | Local static check |

The command surface in the PRD (`run`, `queue`, `approve`, `kill`, full `doctor`) is not complete yet. The current CLI does not connect to a running workspace API for candidate operations.

## 13. Local API reference

All current routes are local `/api/*` paths. They are not the production versioned `/api/v1` surface in the PRD. Authenticated mutations require the session CSRF token and an owner/operator role.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/session` | Read setup state or current local session |
| `POST` | `/api/setup` | Create the first local owner and workspace |
| `POST` | `/api/login` | Create a local authenticated session |
| `POST` | `/api/logout` | Revoke the current local session |
| `GET` | `/api/status` | Overview metrics from local SQLite records |
| `GET` | `/api/markets` | List workspace market metadata |
| `POST` | `/api/markets/sync` | Refresh market feed and store its snapshot |
| `POST` | `/api/facts/hydrology` | Fetch supported gauge observations and compute a market-scoped projection |
| `GET` / `POST` | `/api/candidates` | List candidates / create a fact-backed candidate |
| `GET` | `/api/candidates/:id` | Read candidate detail |
| `POST` | `/api/candidates/:id/approve` | Mark an eligible candidate locally approved |
| `POST` | `/api/candidates/:id/reject` | Reject a local candidate |
| `GET` | `/api/submissions` | Read local submission rows (none are sent by this build) |
| `GET` | `/api/timeline` | Read local audit events |
| `GET` | `/api/audit/verify` | Verify the local event hash chain |
| `GET` | `/api/sources` | Read adapter health state |
| `GET` | `/api/settings` | Read local operating/integration status |
| `POST` | `/api/control/mode` | Change local dry-run/supervised mode; autonomous is locked |
| `POST` | `/api/control/kill` | Engage the local kill switch |
| `POST` | `/api/control/kill/release` | Release local kill switch when allowed |
| `GET` | `/api/stream` | Receive local event/status updates over SSE |

There is **no** `POST /v1/submissions` integration in this product build. Do not infer live eligibility from the local dashboard.

## 14. Data model and persistence

The local SQLite database is initialized by [`packages/persistence`](packages/persistence/README.md). The main tables are:

| Table | Stores |
| --- | --- |
| `tenants`, `users`, `sessions` | Local workspace, owner identity, and session state |
| `settings` | Workspace mode, strike count, and kill-switch state |
| `markets`, `market_snapshots` | Normalized market rows and original content-addressed feed snapshots |
| `source_snapshots` | Normalized source readings keyed by tenant and SHA-256 |
| `computed_facts` | Server-generated fact and method scoped to tenant, market, and source hash |
| `candidates` | Note, links, novelty input, local state, and gate decision |
| `submissions` | Local submission record schema; no outbound submits exist |
| `quota_state` | Local quota ledger schema |
| `source_health` | Latest adapter state and error summary |
| `events` | Hash-chained local event history |

Source snapshots and events have SQLite update/delete guards. Those triggers help protect the local workflow; they do not provide production-grade tamper-proof storage. The local schema is not yet migrated through a versioned migration framework, and it does not provide PostgreSQL RLS.

## 15. Security, privacy, and trust boundaries

### Security controls in the local foundation

- Loopback binding by default. Production Compose binds `0.0.0.0` inside the container and publishes only on host loopback behind HTTPS termination.
- Password hashes use Node's scrypt; session tokens are random and stored as a digest.
- HttpOnly session cookie, SameSite cookie policy, optional Secure cookie, and CSRF checks on mutations.
- Request body size cap, static path containment, Content Security Policy, and `nosniff` header.
- Source host/path allowlists, HTTPS-only scheme, redirects denied, DNS results checked against private/reserved ranges, bounded response size, and timeouts.
- Deterministic policy gate and snapshot-backed candidate fact check.
- Server-side kill switch and live submission path absent.
- Secret redaction helper and data classification guidance.

### Current limitations and safe use

This local slice has no production auth rate limit, MFA/passkeys, key vault, KMS, tenant isolation review, egress proxy, database service roles, service-level alerting, or external penetration test. It is **not approved for internet exposure** or handling production Delphi credentials. Docker's network bind is for isolated evaluation only; follow [container security notes](infra/docker/SECURITY.md).

Read [SECURITY.md](SECURITY.md), [PRIVACY.md](PRIVACY.md), [data classification](docs/security/data-classification.md), and [the architecture trust model](docs/architecture/data-flow.md) before extending network or credential behavior.

See the [STRIDE threat model](docs/THREAT-MODEL.md), [production gap plan](docs/PRODUCTION-PLAN.md), [engineering decisions](docs/DECISIONS.md), [data map](docs/DATA-MAP.md), [compliance posture](docs/COMPLIANCE.md), [incident response plan](docs/INCIDENT-RESPONSE.md), [ASVS readiness checklist](docs/ASVS-CHECKLIST.md), [launch checklist](docs/LAUNCH-CHECKLIST.md), and [load-test plan](docs/LOAD-TEST.md). These documents identify unimplemented controls and do not certify readiness.

## Security engineering documents

- [Threat model (STRIDE)](docs/THREAT-MODEL.md)
- [Production plan and gap register](docs/PRODUCTION-PLAN.md)
- [Engineering decisions](docs/DECISIONS.md)
- [Data map](docs/DATA-MAP.md)
- [Compliance posture](docs/COMPLIANCE.md)
- [Incident response](docs/INCIDENT-RESPONSE.md)
- [ASVS Level 2 readiness](docs/ASVS-CHECKLIST.md)
- [Production launch checklist](docs/LAUNCH-CHECKLIST.md)
- [Load and abuse test plan](docs/LOAD-TEST.md)

## 16. Configuration reference

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | unset | Set to `production` in Compose to require deployment secrets and safety flags. |
| `HOST` | `127.0.0.1` | API bind address. Production Compose binds `0.0.0.0` inside the container. |
| `PORT` | `3000` | Local HTTP port; must be a positive integer. |
| `APP_URL` | Local URL derived from bind/port | Public browser origin in production; must be real HTTPS and is used for origin checks and secure cookies. |
| `DATABASE_PATH` | `./data/ericore.sqlite` | SQLite database file location. `ERICORE_DB_PATH` is a compatibility alias. |
| `SESSION_SECRET` | unset | Required in production; 32+ random characters; HMAC key for stored session token digests. |
| `CSRF_SECRET` | unset | Required in production; 32+ random characters; HMAC key for session CSRF tokens. |
| `DRY_RUN` | local workspace defaults to dry-run | Must be `true` in production. |
| `SUPERVISED_LIVE` | `false` in Compose | If set to `true`, production startup fails. |
| `LIVE_SUBMIT_ENABLED` | `false` in Compose | If set to `true`, production startup fails. Submitter is not implemented. |

Do not commit `.env` files or include secret values in logs, screenshots, issues, or support requests. The browser must never receive a Delphi API key.

## 17. Container image

The supported single-host path is [Docker Compose](docker-compose.yml) with the multi-stage image in [`infra/docker/Dockerfile`](infra/docker/Dockerfile). Compose runs as non-root, read-only outside `/data`, keeps SQLite in a named persistent volume, and exposes the port only on host loopback for a local HTTPS reverse proxy. Follow the exact steps in [docs/deploy.md](docs/deploy.md). This is a deployable dry-run workbench, not a production-qualified or multi-tenant service. Docker build/runtime were not available in the implementation environment and still need host verification.

## 18. Quality, CI, and testing status

GitHub Actions install from the lockfile, run syntax and Node's built-in unit/integration tests, run the local doctor, and build the container. `npm run check:syntax` checks source syntax; neither it nor a successful container build is a substitute for a production security review.

The following PRD suites remain required before live operation:

- Unit/property coverage for every policy rule, token bucket, planner, novelty operation, idempotency key, and state transition.
- Numerical fixtures for all compute methods and reproducibility from archived snapshots.
- Contract compatibility checks against the live Delphi OpenAPI document and skill revision.
- Mocked integration coverage for terms, limits, market entry-state, submit, 403 WAF, 429, duplicate refunds, and delayed/failed receipts.
- Independent verifier, prompt-injection, SSRF, authz, CSRF, cross-tenant, and secret-redaction security cases.
- Playwright end-to-end approval and kill-switch flows; WCAG AA and performance checks.
- Backup/restore drills, supervised run, strike simulation, and release qualification.

See [CI workflow](.github/workflows/ci.yml), [implementation status](docs/product/implementation-status.md), and [contributing requirements](CONTRIBUTING.md). Tests have not been added for every package; do not enable live operation based on CI passing.

## 19. Operations and runbooks

Runbooks cover a Delphi API outage, source outage, strike response, contract change, key rotation, and backup/restore. They are available in [`docs/runbooks`](docs/runbooks/README.md). The single-operator deploy and maintenance steps are in [`docs/deploy.md`](docs/deploy.md). The local build does not page operators or schedule backups.

## 20. Implementation status and roadmap

The full feature-by-feature status is in [`docs/product/implementation-status.md`](docs/product/implementation-status.md). The dependency-ordered roadmap is in [`docs/product/roadmap.md`](docs/product/roadmap.md).

### Immediate milestones

1. Pin and verify the current Delphi skill/OpenAPI contract at startup; implement terms, limits, and entry-state reads.
2. Add Postgres migrations/RLS and repository boundaries; add Redis queues and worker runtime.
3. Implement full novelty, independent verifier, and source families with reproducible fixture suites.
4. Implement isolated submitter with transactional outbox, idempotency, receipt polling, and refund reconciliation.
5. Add auth hardening, secret vault, deployment egress controls, observability, alerts, and recovery drills.
6. Qualify supervised live mode before considering autonomous mode.

Autonomous mode is not a configuration toggle. It requires measured release criteria from the PRD, a reviewed contract, and explicit production readiness.

## 21. Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), [`AGENTS.md`](AGENTS.md), and the README for the package/service being changed. Keep changes in the owning boundary, preserve fail-closed behavior, update docs and ADRs, and include tests when changing product behavior. Never contribute API keys, production notes, private source catalogues, or unredacted logs.

Changes affecting policy, auth, secrets, tenant boundaries, data egress, or submission require explicit security and maintainer review. Use the repository's pull request template.

## 22. Governance and conduct

- [Governance](GOVERNANCE.md) documents maintainer and release authority.
- [Code of conduct](CODE_OF_CONDUCT.md) sets participation expectations.
- [Support](SUPPORT.md) explains how to ask questions without exposing sensitive data.
- [Security reporting](SECURITY.md) describes the private vulnerability path.
- [Privacy notice](PRIVACY.md) describes current local data handling and production gaps.

## 23. License

This repository is licensed under the MIT License; see [`LICENSE`](LICENSE). Competition-sensitive source catalogues and tuning details must still remain in private deployment/repository controls during the applicable secrecy window.

## 24. Frequently asked questions

### Does clicking Approve submit the evidence to Delphi?

No. Approval changes local candidate state only. There is no live submitter in this build.

### Why does the candidate form need a supported source URL?

The server must fetch and store a primary-data snapshot before the fact can be accepted. A manually typed value and a user-provided hash are not provenance.

### Why is autonomous mode locked?

The current contract, terms, quota/entry-state checks, secure submitter, durable outbox, receipt reconciliation, and required release gates are not implemented.

### Can I use this as a multi-tenant hosted app?

No. Authentication and SQLite provide a single-operator workspace, not production tenant isolation. PostgreSQL RLS, hosted identity, distributed rate limiting, alerting, restore qualification, and independent security review remain pending.

### Why are there service folders that are not production services?

They provide explicit ownership, interfaces, fail-closed status descriptors, and implementation plans. Their READMEs say what code is present and what is missing; a directory is not evidence of a running worker.

### Where can I see the original product requirements?

The product requirements document is excluded from this repository. Current implementation differences are summarized in [implementation status](docs/product/implementation-status.md) and the [roadmap](docs/product/roadmap.md).

## 25. External references

- [Delphi Evidence Mining competition](https://competition.delphi.fyi/)
- [Gensyn Delphi skills repository](https://github.com/gensyn-ai/gensyn-delphi-skills)
- [Evidence API reference](https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/evidence-api.md)
- [Evidence mining guidance](https://github.com/gensyn-ai/gensyn-delphi-skills/blob/main/reference/evidence.md)
- [Original product requirements](EriCore%20Product%20Requirements.md)
