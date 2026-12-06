# Repository scripts

Cross-platform maintenance scripts for local development and CI. Scripts must not read secret files, access production deployments, or perform irreversible operations without explicit operator review.

- `check-syntax.mjs`: parse every JavaScript file under `apps/`, `packages/`, and `services/` with the active Node runtime.
