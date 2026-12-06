# Command Center

The Command Center is the operator surface for workspace health, markets, evidence candidates, approvals, verdict history, source health, settings, and the audit chain.

## Boundaries

- `api/src/server.js` owns the local HTTP API and serves `../web`.
- `web/` is a dependency-free browser client. It never receives server credentials.
- Shared policy, identity, persistence, compute, adapters, and orchestration are imported from their owning packages/services.
- This is a local single-process foundation, not a production multi-tenant web service.

## Run

From the repository root, run `npm start`, then open `http://127.0.0.1:3000`. Node.js 22.5+ is required. The API defaults to loopback and SQLite at `./data/ericore.sqlite`.

## API

The local API covers sessions, market sync, snapshot-backed hydrology computation, candidates, controls, timeline, source status, and audit verification. It is not yet the production versioned `/api/v1` API in the PRD. See [API notes](api/README.md).
