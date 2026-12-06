# Product screenshots

These are full-browser captures of the current EriCore Command Center. All market, observation, candidate, event and timestamp data in the authenticated views are synthetic and inserted into an isolated local SQLite file. They are not live submissions, earnings, judgments, quotas or eligibility claims.

The captures use Microsoft Edge at a 1600 × 1050 viewport. To regenerate them, start the app with `ERICORE_DB_PATH` pointing at `docs/screenshots/.capture.sqlite` and `PORT=3218`, then run `python scripts/capture-readme-screenshots.py`. The script captures the public landing page, opens local account setup, creates a disposable owner account, and inserts only synthetic records into that database.

| Image | Screen |
| --- | --- |
| [Landing page](00-landing.png) | Product introduction, evidence flow and safety posture |
| [Setup](00-setup.png) | First-run workspace and owner setup |
| [Overview](01-overview.png) | Workspace health, local ledger, quotas, standing and next actions |
| [Markets](02-markets.png) | Imported market metadata and evidence availability |
| [Candidate queue](03-candidate-queue.png) | Computed fact, note, provenance, gate result and review controls |
| [Timeline](04-timeline.png) | Submission history and empty-state behavior |
| [Sources](05-sources.png) | Adapter health and coverage |
| [Audit log](06-audit-log.png) | Hash-chained operator and pipeline events |
| [Settings](07-settings.png) | Operating mode, integration state and emergency controls |
| [New candidate](08-new-candidate.png) | Source-backed candidate entry and compute flow |
