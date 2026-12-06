# Incident Response Plan

**Status:** operational template; no production on-call or alert integration is configured. Assign named primary/secondary responders and counsel before launch. Preserve evidence and minimize personal data.

## Roles

- Incident commander: sets severity, coordinates responders, keeps timeline/decision log.
- Security lead: triage, containment, evidence, eradication and recovery verification.
- Service owner: rollback, disable feature, restore service, validate data integrity.
- Privacy/legal lead: assess personal-data exposure, applicable notice duties and deadlines.
- Communications lead: status page, user notices and support coordination.
- Executive approver: authorizes broad production actions and external statements.

High-impact production actions require separation of duties even if the prototype assigns multiple roles to one person.

## Severity

| Level | Examples | Response target |
|---|---|---|
| SEV-1 Critical | suspected credential/key compromise, cross-tenant exposure, ledger mismatch, unauthorized money-adjacent action, sensitive data exfiltration | Page immediately; commander within 15 minutes |
| SEV-2 High | privileged takeover attempt, sustained auth abuse, source integrity failure, audit-chain break, major outage | On-call within 30 minutes |
| SEV-3 Moderate | isolated degradation, contained policy bypass attempt, non-sensitive incident | One business day |
| SEV-4 Low | informational report without demonstrated impact | Acknowledge within 3 business days |

## Response sequence

1. Open incident record; assign commander/severity; use secure comms and UTC timeline.
2. Preserve audit/provider events, build IDs and snapshots in access-controlled immutable storage. Record hashes/chain of custody. Do not copy secrets or unnecessary personal data to tickets.
3. Scope tenants, identities, services, data and time window. Treat exposed credentials as compromised until revoked and rotated.
4. Contain with safe action: disable feature, revoke sessions/tokens, isolate worker/egress, freeze affected account or stop submissions. Fail closed if scope is unknown.
5. Eradicate root cause; patch through reviewed CI; rotate secrets; validate access policy.
6. Recover from known-good deploy/backup; verify tenant isolation, audit chain, reconciliation and health before reopening.
7. Counsel determines required user/regulator notices, scope and deadline. Track evidence-based decisions.
8. Hold review within five business days; assign corrective actions and update threat model/runbooks.

## Scenario playbooks

### Session or API credential leak

Revoke sessions/token; disable integration; rotate via secret manager; search redacted access logs and egress for abnormal use; notify affected users as required; prove old credential rejection before restoring. Never paste credentials into tickets or shell history.

### Malicious source or SSRF

Disable adapter and block destination at egress proxy; preserve metadata and payload digest; test private/metadata IP, redirect and DNS rebinding controls; inspect sandbox/DB/secret access logs; run SSRF corpus before re-enabling.

### Cross-tenant exposure

Disable affected route/worker and signup; preserve query/job/cache traces; enumerate affected tenants/data; repair RLS/policy; run full adversarial tenant suite and independent review; counsel assesses user/regulator notification.

### Audit-chain break or ledger mismatch

Freeze dependent balances/submissions; never edit records in place. Compare local chain with WORM copy, receipts and finalized chain records. Correct only with reversing entries after dual review; preserve evidence and alert owners.

### DDoS/outage

Engage CDN/WAF and rate limits; shed load; isolate public UI from workers; preserve auth/audit controls; publish status; verify SLOs during recovery.

## Notification templates

**User:** “We are investigating an incident involving [data/service] during [time]. We have [containment]. We recommend [steps]. Updates: [status URL/contact]. We will update you by [time].”

**Regulator:** prepare nature, affected categories/counts, likely consequences, containment, DPO/contact and timeline. Counsel determines whether notification is required and the applicable deadline; do not assume a universal 72-hour rule.

## Exercises

Before launch, record drills for leaked session, scoped API key, malicious source, tenant isolation, audit tamper, ledger mismatch and restore. This plan has not been exercised against production systems. Review quarterly and after any SEV-1/SEV-2 incident.
