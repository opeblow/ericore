# Planner package

Owns candidate prioritization, quota-aware scheduling, evidence-class learning priors, and deterministic job ordering. Current expected-value and heap primitives remain in `packages/compute`; the complete planner extraction is pending.

Prefer zero submissions when expected value, novelty, market eligibility, or quota cannot be established.
