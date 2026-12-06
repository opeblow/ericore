# Production Launch Checklist

**Current decision: NO-GO.** No production launch, full suite, cross-tenant suite, concurrency/SSRF/prompt-injection tests, authenticated ZAP, attack drill, restore drill or load test was performed in this review.

| Gate | Status | Evidence / residual risk |
|---|---|---|
| Managed identity, MFA, session rotation and step-up | Not met | Local auth only; account takeover risk |
| Authorization and tenant isolation across DB/queue/cache/export/storage/SSE | Not met | No Postgres RLS or adversarial suite; cross-tenant leak risk |
| Strict schemas, CSRF/origin/CORS, CSP, generic errors, rate limits/deadlines | Partial | CSRF/body cap/some CSP exist; coverage unverified |
| SSRF-safe central egress and parser sandbox | Not met | Adapter runs in API process; internal-network risk |
| Managed secrets, envelope encryption and rotation | Not met | No KMS/secret-manager evidence |
| Live submission fail-closed controls | Disabled | Keep disabled until contract verification, idempotency, gate, approval and audit pass |
| Non-custodial payouts and reconciliation | Not met for feature launch | No production ledger/reconciliation; custody prohibited |
| Privacy notice, processor register, rights and retention | Not met | Draft inventory only; legal review required |
| Independent WORM archive | Partial | Local hash chain only; no external archive/alert proof |
| Tenant/concurrency/auth/CSRF/SSRF/injection suites | Not met | No evidence artifact supplied |
| OWASP ZAP baseline/authenticated scans | Not run | Web/API findings unknown |
| Dependency/container/secret/SBOM/provenance scans | Not met | CI only checks syntax |
| ASVS L2 assessment | Not met | Desk checklist is not an independent assessment |
| Leaked session/key and malicious-source drill | Not run | No drill evidence or production alert pipeline |
| Encrypted backups/PITR/restore drill | Not met | Runbook exists; no production evidence |
| SLO 99.9%, p95 <200 ms, freshness <2 min | Not measured | No production telemetry/error-budget record |
| 1M users/50k concurrent capacity and abuse test | Not run | See [LOAD-TEST.md](LOAD-TEST.md) |
| PR-only deploy, OIDC, two-person review and rollback | Not met | Current workflow lacks these protections |
| Incident response, status page, security.txt and on-call | Partial | Draft plan; no configured on-call/status service |
| Independent penetration and legal review | Not done | Required before public signup |

## Evidence required for GO

Attach immutable CI run links and commit SHAs for security suites, scans with zero unresolved high/critical findings, signed image/SBOM/provenance, tenant isolation and concurrency results, attack/restore drills, measured SLO/load results, on-call ownership, privacy/legal approval and independent penetration-test closure. Exceptions require executive risk owner, expiry and compensating control.
