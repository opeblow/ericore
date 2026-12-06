# Redis and queues

Redis/BullMQ is the planned durable work queue and pub/sub layer. Queue names, retry policy, dead-letter handling, idempotency keys, and per-tenant fairness need to be versioned before workers are deployed. The current app does not use Redis.
