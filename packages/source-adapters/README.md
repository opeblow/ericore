# Source adapters

Owns outbound primary-data requests, host/path policy, response limits, parsing, conditional requests, and provider health. Current implementations include PEGELONLINE measurements, GitHub releases, and Open-Meteo ensembles; only PEGELONLINE is connected to the Command Center computation flow.

Use explicit allowlists and bounded parsers. Never follow arbitrary market-provided URLs or redirects to new hosts.
