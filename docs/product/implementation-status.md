# Implementation status

This status distinguishes working code from planned architecture. A folder or README does not mean its service is implemented.

| PRD area | Status | Evidence |
| --- | --- | --- |
| Command Center screens and local auth | Local foundation | `apps/command-center` |
| Market feed polling/snapshots | Local API implementation | `apps/command-center/api/src/server.js`; extract to poller |
| Deterministic policy gate | Baseline implemented | `packages/policy` |
| Numeric methods | Core methods implemented | `packages/compute` |
| Source adapters | Partial | `packages/source-adapters`; only PEGELONLINE connected end-to-end |
| Candidate provenance | Local stored fact/snapshot association | `packages/persistence`, `services/orchestrator` |
| Novelty | Partial fingerprint check | `services/novelty` |
| Independent verification | Not implemented | `services/verifier` |
| Delphi contract, terms, submitter, outbox, receipt polling | Not implemented; live writes disabled | `services/submitter` |
| PostgreSQL RLS, Redis, S3/KMS | Not implemented | `infra/` |
| Production multi-user auth and isolation | Not ready | `packages/identity` |
| Alerts, tracing, backup/restore, deployment | Not implemented | `docs/runbooks`, `infra/` |
| Full quality and end-to-end gates | Not implemented | CI currently checks JavaScript syntax only |

## Release gate

Do not launch autonomous or live submission mode until contract compatibility, terms acceptance, negative policy cases, independent verification, tenant authorization, outbox idempotency, upstream failure simulations, security review, backup restoration, and supervised live qualification are implemented and passing.
