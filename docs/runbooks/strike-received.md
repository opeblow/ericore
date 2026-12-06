# Runbook: strike received

1. Engage the kill switch and force supervised mode. The current build cannot send live submissions, but preserve this sequence.
2. Capture submission/market IDs, verdict, reason, request ID, policy decision, candidate, fact, and input hash. Redact credentials.
3. Verify the event chain and reproduce the candidate from its immutable snapshot.
4. Do not resume after one strike without operator incident review. At two strikes, maintain the kill switch until explicit release review.
5. Record cause, correction, and release decision in the incident log.
