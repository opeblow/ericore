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
| Single-operator dry-run container deployment | Implemented; Docker execution unverified here | `docker-compose.yml`, `infra/docker/Dockerfile`, `docs/deploy.md` |
| Alerts, tracing, automated backup/restore | Not implemented | `docs/runbooks`, `infra/` |
| Full quality and end-to-end gates | Partial | CI runs syntax, config/policy/compute tests, a local HTTP fixture flow, doctor, and image build; broader security/tenant suites remain open |

## Release gate

Do not launch autonomous or live submission mode until contract compatibility, terms acceptance, negative policy cases, independent verification, tenant authorization, outbox idempotency, upstream failure simulations, security review, backup restoration, and supervised live qualification are implemented and passing.
