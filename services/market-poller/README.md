# Market poller

Owns periodic market-feed requests, conditional caching, schema validation, content-addressed snapshots, market diff events, and `Retry-After` handling. It is currently embedded in the Command Center API; no independent worker or durable queue publisher exists yet.
