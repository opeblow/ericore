# Service boundaries

| Component | Owns | Must not own |
| --- | --- | --- |
| Command Center | Operator UX and authenticated control API | Delphi secret decryption or submission egress |
| Market poller | Market feed cache, snapshots, diff events | Candidate policy decisions |
| Source adapters | Provider access and parsing | Composition or submission |
| Compute | Deterministic numerical results | Network access or LLM calls |
| Planner | Evidence ranking and scheduling | Credentials or direct submit calls |
| Novelty | Fingerprints and similarity | Policy override |
| Composer | Structured fact-to-note formatting | Arbitrary tools, secrets, raw HTML |
| Verifier | Independent fact/note recomputation | Candidate mutation beyond verification result |
| Policy gate | Deterministic hard constraints | Probabilistic or model-only approval |
| Submitter | Delphi evidence requests and receipt polling | Browser/API traffic or source fetching |
| Ledger/learner | Immutable events and verdict-derived priors | Rewriting evidence or receipts |

Worker messages will include schema version, idempotency identity, trace ID, and a tenant ID assigned by trusted context—not an untrusted payload. Shared facts must not expose credentials, private source catalogues, or candidate notes.
