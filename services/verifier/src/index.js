import { assertComputedFact } from '../../../packages/contracts/src/index.js';

export const stage = Object.freeze({ name: 'verifier', consumes: ['candidate', 'immutable_snapshot'], produces: ['verification_result'], implementation: 'partial' });

export function verifyRecomputation({ submittedFact, recompute }) {
  const issues = [];
  try { assertComputedFact(submittedFact); } catch { return { verified: false, issues: ['invalid_submitted_fact'] }; }
  if (typeof recompute !== 'function') return { verified: false, issues: ['recompute_unavailable'] };
  let actual;
  try { actual = recompute(); assertComputedFact(actual); } catch { return { verified: false, issues: ['recomputation_failed'] }; }
  for (const key of ['metric', 'value', 'unit', 'asOf', 'method', 'inputsHash', 'sourceFamily']) if (actual[key] !== submittedFact[key]) issues.push(`mismatch_${key}`);
  if (JSON.stringify(actual.interval ?? null) !== JSON.stringify(submittedFact.interval ?? null)) issues.push('mismatch_interval');
  return { verified: issues.length === 0, issues };
}
