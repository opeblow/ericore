# Orchestrator service

Owns local market/candidate workflows, review state, operating mode, emergency controls, dashboard aggregation, and audit queries. `src/workflow.js` is called in-process by the local Command Center; this is not a durable queue consumer.
