import { assertComputedFact } from '../../../packages/contracts/src/index.js';

export const stage = Object.freeze({ name: 'composer', consumes: ['verified_fact', 'resolution_spec'], produces: ['candidate_note'], implementation: 'partial' });

export function composeNote({ fact, sourceName, threshold, comparison, invalidatedBy }) {
  assertComputedFact(fact);
  const value = `${fact.value} ${fact.unit}`;
  const interval = fact.interval ? ` Estimated interval: ${fact.interval.lo} to ${fact.interval.hi} ${fact.unit}.` : '';
  const note = `${fact.metric} is ${value}${comparison ? `; ${comparison}` : ''}. ${sourceName ? `Source: ${sourceName}. ` : ''}Method: ${fact.method}. Data as of ${fact.asOf}.${interval}${threshold !== undefined ? ` Market threshold: ${threshold}.` : ''}${invalidatedBy ? ` This result is invalidated by ${invalidatedBy}.` : ''}`;
  return { note, decisiveFactWithin300: note.slice(0, 300).includes(String(fact.value)) };
}
