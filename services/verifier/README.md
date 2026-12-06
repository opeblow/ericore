# Verifier service

Independently reloads the immutable source snapshot and recomputes each candidate claim. It rejects stale inputs, mismatched units, altered values, and irreproducible notes. The current API stores server-computed facts but does not run an independent verifier; live submission remains disabled.
