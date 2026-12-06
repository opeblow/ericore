# Submitter service

Will own the only authorized network path to Delphi evidence endpoints. Before sending, it must check terms, limits, market entry state, policy, direction lock, kill switch, and deterministic idempotency. It must commit an outbox record before sending and poll receipts using upstream retry guidance.

No submitter implementation exists. Never add a direct Delphi POST call to the browser or Command Center web API. Live submission is disabled.
