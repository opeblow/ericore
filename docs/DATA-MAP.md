# Data Map

Initial inventory based on current code and target architecture. Retention periods below are **proposals requiring privacy/legal approval**, not implemented deletion guarantees. Do not process production data until lawful basis, notice and processor terms are approved.

| Data | Purpose | Location / readers | Proposed retention | Deletion path / state |
|---|---|---|---|---|
| Email | Account identity, future security notice | Current SQLite `users`; authenticated owner/API; future IdP/profile | Account lifetime + 30 days for security recovery | Local deletion is incomplete; production cascade/export required |
| Password hash | Prototype authentication | SQLite identity store; auth code only | Until account removal | Delete with account; production should use managed IdP |
| Session and CSRF tokens | Browser authentication and CSRF defense | Browser cookies/server session store; same-origin app can read CSRF | Current session max age 7 days; target short access + rotating refresh | Logout/revocation; rotation/reuse detection absent |
| Workspace and tenant/user IDs | Workspace ownership and access partitioning | SQLite tenant/user tables; API/UI | Account lifetime + approved grace period | Cascade export/deletion; production RLS required |
| IP, user agent and device/risk signals | Abuse detection and security audit | Not comprehensively collected now; future identity/security logs | Minimize; proposed 30 days raw telemetry | Automated expiry/access controls required |
| Market questions, addresses, criteria/status | Research and relevance | SQLite market snapshots; authenticated tenant UI | Proposed 90 days raw cache | Tenant export/delete; public upstream data may link to personal activity |
| Source observations, fetch times, URL/adapter metadata | Reproduce computed facts and source health | SQLite snapshots; API/operator UI | Proposed 90 days unless active dispute/legal hold | Purge raw payload; retain minimized digest if lawful |
| Computed values, method, interval and provenance hash | Reproducibility and candidate review | SQLite facts/candidates; authenticated tenant | Account lifetime + approved dispute window | Export; cascade after grace except minimized lawful audit data |
| Candidate notes, review reasons and states | Human decision and policy enforcement | SQLite candidates/events; operator | Account lifetime + proposed 1 year dispute trail | Delete content; keep minimized audit identifiers only if justified |
| Audit actor, tenant, action, resource IDs, timestamps, hashes | Security investigation | SQLite hash chain now; future separate-account WORM | Proposed 1 year, subject to counsel | Redact personal payload; expire archive by retention lock |
| Earnings, receipts, payout addresses, chain metadata | Future read-only reconciliation of user-owned payouts | No complete financial ledger now; future tenant DB | Counsel to determine accounting/statutory period | Export; legal retention may constrain deletion; never collect keys/seeds |
| API tokens/integration credentials | Future scoped integrations | Customer tokens not currently implemented; future KMS envelope ciphertext | Until expiry/revocation | Revoke immediately; destroy wrapped key and audit event |
| Support/incident reports | Requests and security response | No app ticketing now; future support processor | Proposed 2 years after closure, minimize | Request workflow and processor deletion |

## Processors and residency

No production identity, analytics, email or error-monitoring processor is configured. Current outbound reads contact public market metadata and allowlisted public source endpoints; those providers observe network metadata and requested paths. Before launch, list all identity, cloud, email, monitoring, support, KMS, storage and CDN/WAF processors, regions, subprocessors, data categories, retention and DPA status. No third-party trackers on authenticated pages. Production data must never be copied to dev/staging; use synthetic fixtures.

## Rights workflow

Production must provide machine-readable export and deletion, verification that does not bypass MFA, grace period, cascade across DB/Redis/object storage/search/cache/queues/processors, backup expiry by rotation schedule and completion receipt. Legal holds must be narrow, documented and reviewed.
