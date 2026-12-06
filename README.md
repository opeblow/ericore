# EriCore — Public Security and Architecture Notes

<p align="center"><strong>Primary measurements in. Reproducible evidence out.</strong></p>

<p align="center">
  <img alt="Documentation export" src="https://img.shields.io/badge/repository-security%20documentation-355e4b">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-blue.svg">
  <img alt="Production readiness: no-go" src="https://img.shields.io/badge/production%20readiness-NO--GO-b3261e">
  <img alt="Live submissions disabled" src="https://img.shields.io/badge/live%20submissions-disabled-lightgrey">
</p>

EriCore is an evidence-mining product concept. **Eri** means “evidence” in Yoruba; **Core** represents the dependable center that makes evidence reproducible and reviewable.

## Table of contents

- [Repository scope](#repository-scope)
- [The problem](#the-problem)
- [Architecture](#architecture)
- [Interface previews](#interface-previews)
- [How this export was built](#how-this-export-was-built)
- [Security and privacy documentation](#security-and-privacy-documentation)
- [Readiness and limitations](#readiness-and-limitations)
- [Repository tree](#repository-tree)
- [Responsible disclosure](#responsible-disclosure)
- [License](#license)

## Repository scope

This public repository is a security and architecture documentation export. It intentionally excludes the product requirements document, runnable application, source catalogue, adapter implementation, and model parameters while the competition confidentiality window remains active. Those materials belong in an access-controlled private repository.

This repository is not a runnable application and does not contain the production system. The architecture describes target boundaries, not deployed services. Do not use it to store credentials, personal data, source snapshots, or operational secrets. Live submissions and wallet operations must remain disabled.

## The problem

Evidence products need to preserve the path from an external observation to a reproducible fact and a human decision. That path creates security boundaries around tenant data, credentials, untrusted sources, audit history and money-adjacent records. These documents record the intended controls, known gaps and evidence needed before launch.

## Architecture

The diagram describes target service boundaries. Dashed nodes and TARGET labels are planned capabilities; the image does not attest that they have been deployed.

![EriCore target architecture](docs/architecture/ericore-system-architecture.svg)

## Interface previews

These are UI-only previews captured from the local application. Account names, market records, measurements and audit entries are synthetic. Source labels and calculation details are generalized for this public export. The previews do not include or replace the application code.

<details><summary>00 - Landing page</summary>

An editorial introduction to the evidence workflow and its dry-run status.

![EriCore landing page](docs/previews/00-landing.png)

</details>

<details><summary>00 - Workspace setup</summary>

First-run owner and workspace creation screen.

![EriCore setup screen](docs/previews/00-setup.png)

</details>

<details><summary>01 - Overview</summary>

Workspace status, eligibility, local ledger and next actions.

![EriCore overview](docs/previews/01-overview.png)

</details>

<details><summary>02 - Markets</summary>

Synthetic market metadata and evidence availability.

![EriCore markets](docs/previews/02-markets.png)

</details>

<details><summary>03 - Candidate queue</summary>

Synthetic fact, provenance, policy result and review controls.

![EriCore candidate queue](docs/previews/03-candidate-queue.png)

</details>

<details><summary>04 - Timeline</summary>

Submission history and the disabled live-submission state.

![EriCore timeline](docs/previews/04-timeline.png)

</details>

<details><summary>05 - Sources</summary>

Generalized source connection health without publishing the source catalogue.

![EriCore source connections](docs/previews/05-sources.png)

</details>

<details><summary>06 - Audit log</summary>

Synthetic event history and audit-chain verification control.

![EriCore audit log](docs/previews/06-audit-log.png)

</details>

<details><summary>07 - Settings</summary>

Operating mode, integration readiness and emergency controls.

![EriCore settings](docs/previews/07-settings.png)

</details>

<details><summary>08 - New candidate</summary>

Candidate drafting form with generalized source endpoint fields.

![EriCore candidate form](docs/previews/08-new-candidate.png)

</details>

## How this export was built

The documents were prepared from a review of the local workspace and the attached production/security requirements. Each control is marked according to observed evidence or as a target. The current local implementation is not included in this public export because it contains competition-sensitive material. The documentation stack is Markdown, SVG, GitHub pull request review, and GitHub private vulnerability reporting.

## Security and privacy documentation

- [Threat model using STRIDE](docs/THREAT-MODEL.md)
- [Production plan and gap register](docs/PRODUCTION-PLAN.md)
- [Engineering decisions and rejected alternatives](docs/DECISIONS.md)
- [Data map](docs/DATA-MAP.md)
- [Compliance posture](docs/COMPLIANCE.md)
- [Incident response](docs/INCIDENT-RESPONSE.md)
- [ASVS Level 2 readiness](docs/ASVS-CHECKLIST.md)
- [Launch checklist](docs/LAUNCH-CHECKLIST.md)
- [Load and abuse test plan](docs/LOAD-TEST.md)
- [Security policy](SECURITY.md)
- [Privacy notice](PRIVACY.md)

## Readiness and limitations

**NO-GO for public signup, production credentials, payout features, or live submission.** Checklists are not certification. No independent penetration test, authenticated ZAP scan, cross-tenant suite, load test, or production attack drill is represented as complete. See [launch evidence gates](docs/LAUNCH-CHECKLIST.md).

## Repository tree

```text
.
|-- .well-known/
|   \-- security.txt
|-- docs/
|   |-- architecture/
|   |   \-- ericore-system-architecture.svg
|   |-- previews/
|   |   |-- 00-landing.png
|   |   |-- 00-setup.png
|   |   |-- 01-overview.png
|   |   |-- 02-markets.png
|   |   |-- 03-candidate-queue.png
|   |   |-- 04-timeline.png
|   |   |-- 05-sources.png
|   |   |-- 06-audit-log.png
|   |   |-- 07-settings.png
|   |   \-- 08-new-candidate.png
|   |-- ASVS-CHECKLIST.md
|   |-- COMPLIANCE.md
|   |-- DATA-MAP.md
|   |-- DECISIONS.md
|   |-- INCIDENT-RESPONSE.md
|   |-- LAUNCH-CHECKLIST.md
|   |-- LOAD-TEST.md
|   |-- PRODUCTION-PLAN.md
|   \-- THREAT-MODEL.md
|-- .gitignore
|-- CHANGELOG.md
|-- CODE_OF_CONDUCT.md
|-- CONTRIBUTING.md
|-- GOVERNANCE.md
|-- LICENSE
|-- PRIVACY.md
|-- README.md
|-- SECURITY.md
\-- SUPPORT.md
```

## Responsible disclosure

Do not publish exploitable details in public issues. Use [GitHub private vulnerability reporting](https://github.com/opeblow/ericore/security/advisories/new).

## License

Documentation and included assets are provided under the [MIT License](LICENSE).


