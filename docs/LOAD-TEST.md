# Load and Abuse Test Plan

**Status:** no production load test has run. Local SQLite does not prove capacity. Targets from the product brief: 1,000,000 registered users, 50,000 concurrent, 10,000 markets, API p95 below 200 ms, source freshness below two minutes.

## Preconditions

Use isolated staging account/project, synthetic data only, production-like sizing, no production secrets/data, tested stop switch. Record build SHA, IaC revision, region, DB/queue/cache sizing, tool version, scripts, seed parameters and dashboards.

## Scenarios

1. Ramp browser/API concurrency to 50k with representative read/write and session mix.
2. Track 10k markets under sustained poll/update workloads; measure freshness and contention.
3. Saturate one tenant's CPU/storage/queue and measure fairness and other tenants' latency.
4. Burst invalid logins; test large bodies, slow requests, SSRF probes and malformed source data.
5. Run parallel quota/idempotency/review calls; verify no duplicate effects.
6. Inject DB, queue and source outages; verify graceful shedding and separate failure domains.

## Pass criteria and report

Agree workload, duration, ramp, error budget, saturation and abort thresholds first. Report p50/p95/p99, errors, throughput, resource saturation, DB locks/pools, per-tenant queue delay, source freshness, recovery and cost. Pass requires p95 <200 ms at target, no cross-tenant SLO breach, no data loss/duplicate effects and stable recovery. Publish results and caveats; no results are available yet.
