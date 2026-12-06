export const stage = Object.freeze({ name: 'learner', consumes: ['judged_verdict'], produces: ['versioned_class_prior'], implementation: 'pure_update_only' });

export function updateBeta(prior, outcome) {
  if (!Number.isFinite(prior?.alpha) || !Number.isFinite(prior?.beta) || prior.alpha <= 0 || prior.beta <= 0) throw new Error('Beta prior parameters must be positive');
  if (outcome !== true && outcome !== false) throw new Error('Outcome must be a boolean');
  return { alpha: prior.alpha + (outcome ? 1 : 0), beta: prior.beta + (outcome ? 0 : 1) };
}

export function posteriorMean(prior) {
  if (prior.alpha <= 0 || prior.beta <= 0) throw new Error('Beta prior parameters must be positive');
  return prior.alpha / (prior.alpha + prior.beta);
}
