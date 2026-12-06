# Repository guide

## Product constraints

- This is a dry-run-first evidence-mining platform. Never enable live submissions without a reviewed contract adapter, accepted Delphi terms, a safe secret path, and release gates.
- Do not put market odds, private source catalogues, API keys, or wallet secrets in browser output, logs, fixtures, or public documentation.
- Computed facts must be deterministic and traceable to immutable source snapshots. LLM output is never a numerical computation.
- Fail closed when a contract, source, provenance record, quota, or policy result is missing or ambiguous.

## Structure

- `apps/`: operator-facing products and developer tools.
- `packages/`: reusable libraries with no service lifecycle.
- `services/`: independently deployable pipeline workers.
- `infra/`: local and production infrastructure definitions.
- `docs/`: architecture decisions, runbooks, product and security documentation.

Every top-level app, package, and service owns a README describing purpose, boundaries, interfaces, operation, and implementation status.

## Changes

- Keep imports inside declared package boundaries. Add tests alongside policy, state-machine, numerical, security, and integration changes.
- Update the owning README and relevant architecture/runbook docs when behavior changes.
- No credentials in source control. Use environment or deployment secret managers; do not inspect developer `.env` files.
- Preserve API compatibility unless an ADR records the migration.
