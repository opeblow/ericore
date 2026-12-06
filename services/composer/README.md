# Composer service

Owns note composition from verified structured facts. A deterministic template helper exists in `src/`; no LLM provider or worker is configured. Raw source text and secrets must never enter model context. Fixed schema validation, decisive fact placement, and a final policy check are mandatory.
