# Runbook: Delphi API key rotation

1. Provision the replacement key in a deployment secret manager; never paste it into chat, logs, or a browser form.
2. Validate it with a read-only authenticated endpoint from the isolated integration environment.
3. Switch the submitter secret reference, restart the submitter, and confirm health without logging the key.
4. Revoke the prior key after in-flight requests are reconciled.
5. Record who rotated it, when, and the secret-manager version—not the key value.

The current build has no key vault or submitter. Do not expose a raw `.env` key to the network-bound app.
