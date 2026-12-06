# OWASP ASVS Level 2 Readiness Checklist

**Assessment:** initial desk review, not independent verification. **Result:** not ready for Level 2. Confirm exact ASVS version/applicability with assessor before release. No pass is assigned based on planned architecture.

| Area | Status | Evidence / gap |
|---|---|---|
| V1 Architecture/threat model | Partial | Threat model exists; independent review outstanding |
| V2 Authentication | Fail | Local auth; no managed IdP, MFA/passkeys, recovery assurance or device controls |
| V3 Session management | Fail | Cookie exists; seven-day max age, no refresh rotation/reuse detection/step-up |
| V4 Access control | Fail | Tenant-filtered prototype; no central policy or Postgres FORCE RLS |
| V5 Validation/encoding | Fail | Manual conversions and some UI escaping; no strict schemas at every boundary |
| V6 Stored cryptography | Fail | No production KMS/envelope encryption/rotation evidence |
| V7 Errors/logging | Fail | API returns caught error messages; redaction and generic errors unproven |
| V8 Data protection | Fail | Data map drafted; encryption, retention, rights, residency and processor controls absent |
| V9 Communications | Partial | Some same-origin headers; no TLS/HSTS deployment or formal CORS evidence |
| V10 Malicious code | Pending | No upload/plugin system identified; reassess before addition |
| V11 Business logic | Fail | Live writes disabled; idempotency, concurrency and quota tests absent |
| V12 Files/resources | Partial | Body cap exists; uploads absent; deadlines and layered quotas incomplete |
| V13 API/web services | Fail | Routes exist; strict schemas, exhaustive authz, rate limits and fuzz tests absent |
| V14 Configuration | Fail | Syntax-only CI; no hardened deployment, secret scans or environment separation evidence |

## Exit criteria

Every applicable L2 requirement needs owner, implementation reference, automated/manual verification artifact and assessor result. Reassess after P0 tasks in [PRODUCTION-PLAN.md](PRODUCTION-PLAN.md).
