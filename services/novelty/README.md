# Novelty service

Owns canonical fingerprints, duplicate detection, source URL deduplication, and candidate similarity scoring. `src/` provides a Bloom filter and Jaccard n-gram scorer; the app currently wires only local market-scoped fingerprint checks. MinHash/LSH, headline comparison, and calibrated novelty are pending.
