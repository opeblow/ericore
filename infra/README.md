# Infrastructure

Infrastructure is split by runtime concern. Local operation currently uses the API process and SQLite. Production topology in the PRD (web/API, isolated worker pools, PostgreSQL, Redis, object storage, KMS, egress proxy, CDN/WAF) is not deployable from this directory yet.

Do not add a production deployment workflow until secrets, network boundaries, backups, migrations, and rollback are reviewed.
