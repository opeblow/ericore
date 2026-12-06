export const CONTRACT_VERSION = 1;
export const EVENT_VERSION = 1;
const hashPattern = /^[a-f\d]{64}$/i;

export function isComputedFact(value) {
  return Boolean(value && typeof value.metric === 'string' && value.metric.length > 0 &&
    typeof value.unit === 'string' && value.unit.length > 0 && Number.isFinite(value.value) &&
    typeof value.asOf === 'string' && Number.isFinite(Date.parse(value.asOf)) &&
    typeof value.method === 'string' && value.method.length > 0 &&
    typeof value.sourceFamily === 'string' && value.sourceFamily.length > 0 &&
    hashPattern.test(value.inputsHash || '') &&
    (value.interval === null || value.interval === undefined ||
      (Number.isFinite(value.interval.lo) && Number.isFinite(value.interval.hi) && value.interval.lo <= value.interval.hi)));
}

export function assertComputedFact(value) {
  if (!isComputedFact(value)) throw new TypeError('Invalid ComputedFact contract');
  return value;
}

export function createEventEnvelope({ id, tenantId, type, occurredAt, payload }) {
  if (!id || !tenantId || !type || !Number.isFinite(Date.parse(occurredAt))) throw new TypeError('Invalid event envelope');
  return { version: EVENT_VERSION, id, tenantId, type, occurredAt, payload };
}
