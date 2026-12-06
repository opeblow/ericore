# Data classification

| Class | Examples | Handling |
| --- | --- | --- |
| Secret | Delphi API key, KMS key, session token | Secret manager only; never log, commit, or return to browser |
| Private operator data | Email, candidate note, audit event | Authenticated workspace scope; no analytics or public explorer |
| Competition-confidential | Source catalogue, adapter tuning, private parameters | Private repository/deployment until release window |
| Public upstream | Market metadata, primary measurements | Allowlisted adapters; retain provenance and source terms |
| Derived evidence | Computed values, intervals, methods | Private during competition; cite inputs and retain snapshot hashes |
