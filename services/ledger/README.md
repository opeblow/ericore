# Ledger service

Owns append-only audit events, chain validation, submission receipts, bounty accounting, and evidence-to-verdict traceability. The local SQLite chain is a foundation, not an independently credentialed immutable ledger service.

Production requires insert-only database roles, transactional event writes, tamper monitoring, and verified restoration.
