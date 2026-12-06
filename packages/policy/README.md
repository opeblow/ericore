# Policy package

Owns deterministic pre-submission validation, restricted-content checks, link limits, WAF sanitization, fact fingerprints, and idempotency-key derivation. No LLM or network access belongs here. Contract changes require rule documentation and negative-case coverage before a live submitter can consume this package.
