# Engineering Decisions

This log records the chosen direction, rejected alternative and status. Changes require review and must preserve the stricter security invariant.

## D-001: non-custodial boundary

**Decision:** EriCore never holds, requests, generates or uses customer private keys/seeds, signs transactions for users, or moves user funds. Payouts are read-only and go to each user's own wallet.

**Rejected:** server-side signing or pooled custody for automation; it creates theft/custody risk and changes the product's legal posture.

**Status:** Adopted; payout and live submission remain disabled.

## D-002: public repository excludes competition-sensitive material

**Decision:** Keep source catalogue, adapter implementation details and model parameters private until the competition closes. Exclude the product requirements document from version control.

**Rejected:** publishing the complete workspace to the supplied public GitHub repository; this discloses competition-sensitive implementation and violates the stricter handling instruction.

**Status:** Adopted. The supplied GitHub repository is public. Publication of sensitive files is blocked until a private destination or sanitized export is selected.

## D-003: fail closed for submission

**Decision:** Live submission stays disabled until contract/version verification, deterministic policy checks, operator approval, idempotency and audit append succeed. Any unavailable check blocks dispatch.

**Rejected:** best-effort submission when verification or audit is unavailable; it can create unreviewable or duplicate submissions.

**Status:** Adopted; current build is dry-run only.

## D-004: Postgres RLS for tenant isolation

**Decision:** Every production tenant table has tenant_id and FORCE RLS. Runtime role is not table owner and has no BYPASSRLS. Tenant context is transaction-local and derived from verified identity.

**Rejected:** relying only on query conventions or request-provided tenant IDs; one missed filter can expose another tenant.

**Status:** Target architecture; SQLite prototype does not meet this control.

## D-005: managed identity and key management

**Decision:** Managed identity with MFA/passkeys and managed KMS/secret storage with per-tenant envelope keys.

**Rejected:** extending local auth or inventing cryptographic key management; operational and review burden is unjustified.

**Status:** Target architecture. Provider selection requires documented procurement decision.

## D-006: isolate untrusted data

**Decision:** Third-party parsing runs in a separate sandbox without DB credentials/secrets and egresses only through allowlisting proxy.

**Rejected:** parsing source responses inside authenticated API process; parser compromise inherits application access.

**Status:** Target architecture; current adapter is in-process.

## D-007: claims require evidence

**Decision:** SLOs, capacity and security controls are unverified until supported by tests, measurements, drills or independent review.

**Rejected:** treating documentation or scaffolding as completed control; that misleads operators and users.

**Status:** Adopted.
