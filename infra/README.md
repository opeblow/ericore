# Infrastructure

Infrastructure is split by runtime concern. Local operation currently uses the API process and SQLite. Production topology in the PRD (web/API, isolated worker pools, PostgreSQL, Redis, object storage, KMS, egress proxy, CDN/WAF) is not deployable from this directory yet.

The repository includes a constrained single-operator dry-run Compose path in [`docker-compose.yml`](../docker-compose.yml). It is not a production-qualified or multi-tenant deployment workflow. Broader deployment automation still requires reviewed secret management, network boundaries, backup/restore, and rollback controls.
