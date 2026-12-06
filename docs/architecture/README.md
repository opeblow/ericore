# Architecture

EriCore separates the operator control plane from evidence processing and the only network path that may submit to Delphi.

```mermaid
flowchart LR
  Sources[Primary data sources] --> Adapters[Allowlisted adapters]
  Adapters --> Snapshots[Immutable snapshots]
  Snapshots --> Compute[Deterministic compute]
  Compute --> Novelty[Novelty analysis]
  Novelty --> Composer[Note composition]
  Composer --> Verify[Independent verifier]
  Verify --> Gate[Deterministic policy gate]
  Gate --> Queue[Durable approval queue]
  Queue --> Submitter[Isolated submitter]
  Submitter --> Delphi[Delphi Evidence API]
  Delphi --> Ledger[Verdicts and bounty ledger]
  Ledger --> Learn[Planner learning]
  Console[Command Center] --> API[Authenticated API]
  API --> Queue
  API --> Ledger
```

The working local slice runs the Command Center API, market sync, PEGELONLINE adapter, compute, candidate gate, SQLite persistence, and audit view in one Node process. The diagram is the target boundary, not a claim that every worker exists.

## Trust boundaries

- **Browser:** untrusted input; never receives Delphi credentials or raw secrets.
- **API/control plane:** authenticates operators and issues review actions; it cannot submit evidence.
- **Source adapter:** accepts only hard-coded HTTPS hosts and supported paths; bounds responses and denies redirects.
- **Compute:** deterministic pure methods over normalized stored snapshots.
- **Submitter:** planned isolated Delphi-only egress. It is not implemented, so live writes are unavailable.
- **Persistence:** local SQLite now; PostgreSQL RLS, service roles, backups, and object storage are planned.

See [data flow](data-flow.md), [service boundaries](service-boundaries.md), and [ADRs](../adr/README.md).
