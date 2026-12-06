# Persistence package

Owns the system-of-record interface and schema. The local implementation is SQLite WAL with workspaces, snapshots, computed facts, candidates, sessions, quotas, submissions, source health, and hash-chained events.

This is not the production target. PostgreSQL migrations/RLS, isolated service roles, object storage, and tested backup/restore are pending. Callers should migrate to a repository interface before adding a second database implementation.
