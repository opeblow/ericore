# ADR 0001: Local foundation and production target

- Status: Accepted
- Date: 2026-12-06

## Context

The repository begins as a dependency-free local prototype. The product target calls for independently deployable services, PostgreSQL/RLS, Redis queues, object storage, and isolated submitter egress.

## Decision

Keep a local single-process slice runnable with Node.js and SQLite while assigning stable app/package/service boundaries. Do not represent local storage as production tenant isolation. Extract workers behind versioned contracts as durable infrastructure is provisioned.

## Consequences

The developer can run and inspect the local flow immediately. Production scale, isolation, recovery, and service-level reliability remain unproven until infrastructure and tests exist.
