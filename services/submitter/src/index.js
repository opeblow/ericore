export const stage = Object.freeze({ name: 'submitter', consumes: ['approved_candidate', 'current_contract', 'accepted_terms'], produces: ['outbox_record', 'delphi_receipt'], implementation: 'disabled' });

export function submitEvidence() {
  throw new Error('Live Delphi submission is disabled: contract verification, terms acceptance, secret isolation, outbox, and receipt polling are not implemented.');
}
