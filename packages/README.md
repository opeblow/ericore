# Shared packages

Reusable domain libraries and infrastructure clients live here. Packages do not own long-running service lifecycles or browser routes.

- `contracts`: API/domain schemas and compatibility versions.
- `policy`: deterministic gate and idempotency primitives.
- `compute`: reproducible evidence methods.
- `planner`: expected-value ranking and queue primitives.
- `source-adapters`: bounded primary-data access.
- `persistence`: schema, snapshots, and event ledger.
- `identity`: local authentication primitives.
- `config`: environment parsing and redaction.
- `observability`: log, metric, and trace interfaces.
