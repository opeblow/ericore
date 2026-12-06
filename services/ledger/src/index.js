import { appendEvent } from '../../../packages/persistence/src/index.js';
import { auditEvents, verifyLedger } from '../../orchestrator/src/workflow.js';

export const stage = Object.freeze({ name: 'ledger', consumes: ['decision_event', 'delphi_receipt'], produces: ['hash_chained_event', 'bounty_state'], implementation: 'local_foundation' });
export const appendLedgerEvent = appendEvent;
export const listLedgerEvents = auditEvents;
export const verifyLedgerChain = verifyLedger;
