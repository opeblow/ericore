# ADR 0002: Live submissions stay fail-closed

- Status: Accepted
- Date: 2026-12-06

## Context

Delphi contract details and terms may change. Submission can affect account standing, quotas, duplicate refunds, and rewards.

## Decision

Keep live submission disabled until runtime checks the current skill and OpenAPI contract, the operator accepts current terms, credentials are safely provisioned, and the submitter/outbox/receipt flow passes release gates. The browser and Command Center API never receive submit credentials.

## Consequences

Local approvals remain review decisions only. A separately reviewed release is required to enable production writes.
