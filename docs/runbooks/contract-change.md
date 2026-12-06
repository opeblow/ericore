# Runbook: Delphi contract change

1. Halt submissions before deploying code that depends on a changed contract.
2. Save new skill/OpenAPI artifacts by content hash; compare fields, auth, terms, limits, errors, retry behavior, and multipart semantics.
3. Update the contracts package and tests; run the mock integration suite.
4. Have an authorized operator review and accept current terms.
5. Resume supervised mode only after compatibility, quota, and idempotency checks pass. The local build remains disabled.
