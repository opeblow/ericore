# Privacy notice

## Current local build

The current application runs on the operator's machine and binds to loopback by default. It stores the owner email, a salted password hash, session records, locally synced market metadata, source readings used for computations, candidate notes, and an audit event history in a SQLite database. Passwords are not stored in plaintext. Market rows omit odds fields; the content-addressed upstream market snapshot preserves the original feed for replay and may contain upstream odds fields. Those fields are not rendered or used by the evidence workflow.

When an operator explicitly syncs markets or requests a source computation, the server sends those requests to the configured public Delphi market-feed or allowlisted source host. The app currently has no telemetry or analytics integration. Do not enter personal, confidential, or sensitive data in evidence notes.

## Production service

No hosted service, retention period, subprocessors, account deletion workflow, or multi-tenant privacy guarantee has been established. This notice must be reviewed and replaced before a hosted or public launch. Operators should protect, back up, and securely delete the local database when it is no longer needed.

## Contact

Use the repository's private security reporting route for privacy or data exposure concerns.
