# Contributing

Thanks for helping improve ERICORE. Read `AGENTS.md`, the package README for the area you are changing, and the relevant ADRs before opening a pull request.

## Development

- Use Node.js 22.5 or newer.
- Keep changes scoped to the owning app, package, or service.
- Add or update tests for behavior changes; policy and auth changes need negative cases.
- Never include credentials, private source catalogues, real user data, or unredacted production logs.
- Document new environment variables and operational requirements.

## Pull requests

Use the pull request template. Explain the user impact, design choice, verification performed, migrations, and operational risks. Changes to policy gates, submission behavior, secrets, or data isolation require a security review. Do not enable live Delphi submissions in a pull request without an approved release plan.

## Reporting vulnerabilities

Do not file exploitable security details in public issues. Follow `SECURITY.md`.
