# Security policy

## Supported versions

Only the latest supported default branch is currently receiving security fixes. There are no published releases yet.

## Reporting a vulnerability

Please do not open a public issue for a vulnerability. Use GitHub's private vulnerability reporting for this repository. Include the affected component, impact, reproduction steps, and any safe mitigation. Do not include API keys, private keys, personal information, or Delphi account identifiers.

We will acknowledge reports within five business days and provide a status update within ten business days. We will coordinate a fix and disclosure timeline with the reporter.

## Security boundaries

- The current app is a local single-process foundation; it is not certified for internet exposure or multi-tenant production use.
- Live Delphi submission is disabled. Do not enable it by setting an environment variable or changing the UI alone.
- Do not store API keys in browser storage, source control, logs, fixtures, or SQLite plaintext.
- Source fetching must use explicit host/path allowlists, bounded responses, timeouts, and redirect denial.
- A production launch requires independent authz, tenant isolation, dependency, and threat-model review.
