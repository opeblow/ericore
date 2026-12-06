# ADR 0003: Computed facts require provenance

- Status: Accepted
- Date: 2026-12-06

## Context

An operator-entered number and hash do not prove that a result came from primary measurements. A submission must be reproducible and independently checkable.

## Decision

The local candidate path accepts only server-computed facts associated with a stored primary-data snapshot, market, method, unit, and input hash. Numeric compute stays deterministic and outside the LLM.

## Consequences

Only PEGELONLINE can currently produce candidate facts end-to-end. Additional source/evidence classes need explicit adapters and compute paths.
