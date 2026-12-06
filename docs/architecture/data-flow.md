# Data flow and trust model

1. The market poller retrieves the public Delphi market feed with conditional requests, bounds the body, validates its shape, and stores a content hash.
2. The source adapter accepts only registered host/path combinations. It denies redirects, non-HTTPS URLs, private DNS results, oversized replies, and invalid schemas.
3. The adapter normalizes source readings. Persistence stores the normalized snapshot keyed by SHA-256.
4. Deterministic compute consumes that snapshot and a settlement timestamp. Its fact records units, method, source family, timestamp, interval, and input hash.
5. Candidate creation looks up the server-computed fact for the selected market and requires an exact fact match. The note and links then pass deterministic policy checks.
6. An operator can inspect local results. No local approval sends a request to Delphi.

Production extension points must preserve this order and add independent recomputation, durable queues/outbox, tenant-derived authorization, encrypted credentials, upstream contract checks, and append-only receipt events.
