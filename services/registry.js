import { stage as novelty } from './novelty/src/index.js';
import { stage as composer } from './composer/src/index.js';
import { stage as verifier } from './verifier/src/index.js';
import { stage as submitter } from './submitter/src/index.js';
import { stage as ledger } from './ledger/src/index.js';
import { stage as learner } from './learner/src/index.js';
import { stage as feedback } from './feedback/src/index.js';
import { stage as marketPoller } from './market-poller/src/index.js';
import { stage as orchestrator } from './orchestrator/src/stage.js';

export const serviceCatalog = Object.freeze([marketPoller, orchestrator, novelty, composer, verifier, submitter, ledger, learner, feedback]);
export function getService(name) { return serviceCatalog.find(service => service.name === name) || null; }
export function assertServiceImplemented(name) {
  const service = getService(name);
  if (!service) throw new Error(`Unknown EriCore service: ${name}`);
  if (service.implementation !== 'implemented') throw new Error(`EriCore service "${name}" is ${service.implementation}; production use is not available`);
  return service;
}
