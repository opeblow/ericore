# Runbook: source adapter outage

1. Stop scheduling candidates that depend on the failing adapter; do not substitute an unapproved host.
2. Inspect adapter state, last successful fetch, status, timeout, and circuit-breaker state. Keep secrets and private bodies out of incident messages.
3. Preserve immutable snapshots and event IDs for replay. Do not relabel stale readings as fresh.
4. Resume in half-open mode after provider health recovers; recompute from a new timestamped snapshot and verify again.
