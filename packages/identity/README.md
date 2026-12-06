# Identity package

Owns local owner setup, password hashing, sessions, CSRF tokens, and session validation. Scope is one local owner and SQLite-backed sessions—not MFA, passkeys, invitations, role administration, or production tenant authorization.

Production requires rate-limited auth, session rotation/revocation, verified identity integration, tenant authorization, and audited re-authentication for control changes.
