# Runbook: backup and restore

## Current local SQLite foundation

Stop the app before copying the database and WAL state, or use SQLite's online backup API when implemented. Store encrypted backups outside the repository with restricted access. Verify the restored file opens, authenticate locally, and validate the event chain.

## Production requirement

Use PostgreSQL point-in-time recovery and encrypted object-store snapshots. Restore into an isolated deployment, verify tenant boundaries and event chain, measure recovery time, and record the drill. No production backup schedule is configured yet.
