# Production Plan and Gap Register

This plan records gaps observed in the current local Node.js/SQLite dry-run slice. Priorities: **P0** blocks production credentials, public signup, money display or live submission; **P1** blocks general availability; **P2** is resilience and scale. A plan is not evidence of implementation.

## P0: safe service boundaries

1. Replace local auth with managed identity; require MFA/passkeys, short sessions, refresh rotation/reuse detection, recovery protection, device revocation and step-up. Centralize deny-by-default role/resource authorization and strict schemas.
2. Move to Postgres; tenant_id NOT NULL/indexed on tenant tables; FORCE RLS; runtime role is not owner and lacks BYPASSRLS; set tenant transaction-locally from verified identity. Prove isolation against adversarial tenant A/B access across routes, exports, queues, cache, storage and SSE.
3. Keep Delphi writes and payout-related writes disabled. Non-custodial only: no private keys, seeds, signing or fund movement. Isolated submitter only after contract verification, review, idempotency and audit controls.
4. Managed secret store and KMS envelope encryption with per-tenant keys, scoped service identities and tested rotation. Add pre-commit/CI secret scans.
5. Central allowlisting egress proxy; sandbox all third-party parsers without DB/secrets. Test DNS rebinding, redirects, metadata IPs, size/time bounds.
6. Harden API: strict Zod schemas; uniform auth errors; output encoding; CSP nonce or no inline code; origin-checked CSRF; CORS allowlist; edge HSTS/frame denial; generic client errors; layered rate limits and deadlines.
7. CI: unit/integration/auth/CSRF/cross-tenant/concurrency/SSRF/prompt-injection suites; gitleaks, dependency/OSV and container scans, SBOM, provenance and license review; protected branches and CODEOWNERS.

## P1: privacy and financial integrity

- Approved privacy notice, data inventory, lawful basis, consent where required, export/deletion, backup expiry, processor propagation and no authenticated-page trackers.
- Encrypted database/object storage/backups, credential field encryption, region pinning, retention and successful restore drill.
- Append-only double-entry integer-minor-unit ledger; receipt and read-only chain reconciliation; finality/reorg handling; mismatch alert and freeze.
- Per-tenant rate, compute, token, storage budgets, weighted fair queues, queue ownership and idempotent jobs.
- Separate-account WORM archive, scheduled verification, redaction, alerting on privileged changes and suspicious access.
- Runbooks, status/support/security.txt, incident communications, on-call, tested restore and rotation drills.

## P2: resilience and scale

- IaC for all infrastructure; private data network; deny-by-default security groups; per-service IAM; non-root read-only containers; dropped capabilities and verified images.
- CDN/WAF, edge limits, public cache, isolated worker/web failure domains, autoscale and load/abuse tests.
- Define SLO/error budgets and burn alerts; measure 99.9% API, p95 <200 ms and poll freshness <2 minutes. Load-test target of 1M registered/50k concurrent/10k markets; publish actual results.
- OIDC CI deploy identity; pipeline-only deployment; compatible migrations; canary/blue-green and rollback.
- Public status page and maintenance/incident banners.

## Evidence gates

Attach CI runs, dashboard, drill logs and reviewer evidence in [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md). Independent penetration test and legal review are required before public signup. Obtain an independent crypto-flow review before any custody-related proposal; product must remain non-custodial.
