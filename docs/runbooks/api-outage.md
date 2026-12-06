# Runbook: Delphi API outage

1. Keep live submission disabled and leave queued candidates untouched.
2. Record UTC time, HTTP status, request ID, retry guidance, and contract-version header. Redact authorization and evidence content.
3. Never retry non-idempotently. When a submitter exists, retry only from its durable outbox with the original key and allowed backoff.
4. Check official service status and respect the documented rate limits.
5. Resume after health/contract checks pass and all in-flight receipts are reconciled.

The local build has no Delphi submitter; this is a future production procedure.
