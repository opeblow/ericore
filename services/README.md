# Pipeline services

Each worker owns one durable evidence-pipeline stage and communicates through versioned queue messages. Workers must be stateless, idempotent, tenant-scoped, observable, and restartable.

The pipeline service catalog lives in `registry.js`; stage contracts are in each service's `src/`. Except for the local orchestration module and partial market-poller/ledger foundations, these are contracts and status descriptors—not production workers. `assertServiceImplemented()` fails closed for planned and disabled stages.
