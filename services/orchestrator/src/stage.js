export const stage = Object.freeze({ name: 'orchestrator', consumes: ['market_event', 'candidate_command'], produces: ['candidate_state', 'operator_event'], implementation: 'local_foundation' });
