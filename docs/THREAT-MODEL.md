# EriCore Threat Model

**Status:** Initial, code-informed assessment; not an independent security review. **Scope:** current local Node.js/SQLite Command Center and target multi-tenant production architecture. Controls below are not necessarily implemented.

## Assets and boundaries

Protected assets: account credentials and sessions, tenant-owned market/source records, candidate facts, audit events, API credentials, payout metadata, service availability, and review integrity. The current product is a local dry-run slice: one owner account, SQLite, same-origin browser client, public market/source reads. Live submissions and wallet operations are disabled. Production adds managed identity, Postgres/RLS, queues, object storage, KMS, sandbox workers, egress proxy, CDN/WAF, Delphi, and read-only chain providers.

Data flows: (1) Browser to API via cookies, CSRF and JSON; (2) API to tenant data store; (3) API/poller to untrusted public source endpoints; (4) future queue to isolated parser via allowlisting egress proxy; (5) future isolated submitter to Delphi only after gate and approval; (6) future read-only reconciliation through pinned chain providers; (7) security events to an append-only audit store and separately administered immutable archive.

## STRIDE by component and flow

| Component / threat | Mitigation | Test / evidence required | Current state |
|---|---|---|---|
| Browser/API — Spoofing: stolen or replayed session | Managed IdP, MFA/passkeys, short access sessions, refresh rotation/reuse detection, device revocation and step-up | Auth lifecycle, refresh reuse, MFA and remote sign-out integration tests | Local auth only |
| Browser/API — Tampering: CSRF or altered request | CSRF + origin checks, strict Zod schemas rejecting unknown fields, idempotency keys | Negative CSRF tests and schema fuzz/property tests for every route | Partial CSRF; schemas/origin incomplete |
| API/data — Repudiation: action cannot be attributed | Append-only hash-chained events, actor/resource/request IDs, separate-account WORM copy and scheduled verifier | Mutation/deletion denial, tamper test and verifier alert test | Local hash chain only |
| API/data — Information disclosure: IDOR/cross-tenant query | Verified-session tenant context, Postgres FORCE RLS, runtime role not owner and no BYPASSRLS | Tenant A/B suite across reads, writes, exports, queues, caches, object paths and SSE | SQLite prototype; no RLS |
| API/data — Denial of service: costly requests | Body caps, deadlines, per-IP/user/tenant/route limits, queue budgets, load shedding | Oversize, slow client, burst and saturation tests | Body cap only |
| API/DB — Elevation: injection or privileged DB role | Parameterized SQL, strict schemas, least-privilege service role; migrations use separate role | Static scan, injection tests and DB privilege tests | Parameterized statements observed; prod roles absent |
| Source fetch — Spoofing/tampering: DNS rebinding, hostile response, redirect | Central allowlisting proxy; block private/loopback/link-local/metadata IPs; revalidate redirect; cap bytes/time; validate schema | IPv4/IPv6, rebinding, redirect, metadata, oversized and slow SSRF corpus | Adapter checks only; no central proxy |
| Source parser — Elevation: parser compromise reaches secrets/DB | Ephemeral sandbox, no DB credentials/secrets, strict egress proxy, read-only filesystem and dropped capabilities | Escape/egress integration tests and image policy scan | In-process today |
| Future LLM — Tampering/elevation: prompt injection or secret disclosure | No raw untrusted text in privileged/tool-enabled prompt; no secrets; schema validate output; deterministic gate authoritative | Versioned injection corpus in CI and gate-negative tests | No LLM path |
| Browser response — Information disclosure: XSS/error leakage | Contextual output encoding, strict CSP/nonces or no inline scripts, generic client errors, TLS-edge HSTS and frame denial | XSS corpus, CSP assertion and planted-secret error test | Partial; caught errors may leak |
| Auth endpoints — Spoofing/DoS: credential stuffing/enumeration | Managed IdP, uniform failures, bot defense, layered limits and anomaly alerts | Enumeration equivalence, burst, impossible-travel and new-device alert tests | Not implemented |
| Secret store — Information disclosure: leaked/broad credential | Managed store, per-service/environment scope, short-lived identity, rotation and access alerts | Canary secret scans, log redaction test and rotation drill | No production secret store |
| Queue/worker — Tampering/replay: forged or duplicate job | Trusted tenant context, ownership checks, idempotency record, bounded retries and DLQ | Cross-tenant injection and concurrent duplicate-delivery tests | No production queue |
| Ledger/reconciliation — Tampering/fraud: replay, race, rounding mismatch | Integer minor units, append-only double entry, uniqueness constraints, locks, receipt/chain reconciliation | Arithmetic properties, concurrent, replay, reorg and mismatch alert tests | Not a financial ledger |
| Audit archive — Insider tampering | Separate-account WORM retention, app cannot delete, dual control, cloud audit alerts | Runtime/operator overwrite denial and alert test | Not implemented |
| Edge/API — Denial of service | CDN/WAF managed rules, edge limits, public caching, tenant budgets, isolated worker/web failure domains | DDoS tabletop, load/abuse test and SLO alert exercise | Not deployed |
| Build/deploy — Supply chain tampering | Protected PRs, CODEOWNERS/two-person review for auth/gate/submitter/ledger/IaC, locked deps, scans, signed images/SBOM/provenance, OIDC deploy | CI policy, image signature, dependency and secret scans | Syntax-only CI |
| Wallet/payout — Spoofing/fraud/privacy or custody creep | Non-custodial/read-only; checksummed address, step-up, allowlist and cooling period; never collect keys/seeds | Address, cooling, redaction and architectural tests | Payout disabled |

## Security invariants

- Tenant identity comes only from a verified session, never request input or client-controlled job payload.
- Failure or uncertainty in policy, contract verification, authorization, tenant lookup or audit append blocks the action.
- Platform never holds/moves funds or signs; never requests or generates private keys or seed phrases.
- Secrets never enter commits, client responses, URLs, logs, analytics or LLM prompts.
- Money-adjacent changes are idempotent, append-only, integer-valued and reconcilable.
- Untrusted parsing receives neither credentials nor unrestricted network access.

## Residual risk

The current app lacks managed identity/MFA, Postgres RLS, production key management, central egress proxy, WORM audit archive, high availability, queue isolation and ledger reconciliation. Do not onboard public users, store production credentials, enable payouts, or turn on Delphi writes until launch evidence is complete. See [launch checklist](LAUNCH-CHECKLIST.md).
