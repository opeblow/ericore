import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { evaluateCandidate } from '../packages/policy/src/index.js';
import { attachProvenance, theilSenProjection } from '../packages/compute/src/index.js';
import { submitEvidence } from '../services/submitter/src/index.js';

const validCandidate=()=>({
  market:'0x0000000000000000000000000000000000000001',
  fact:{metric:'gauge_level',value:3.5,unit:'cm',asOf:'2026-01-01T00:00:00.000Z',method:'Theil-Sen primary gauge readings',inputsHash:'a'.repeat(64),sourceFamily:'hydrology'},
  note:'Gauge readings project a level of 3.5 cm at the specified observation time.',links:[],novelty:0.9,
});

test('policy gate fails closed for missing provenance, unsupported source links, and dry-run approval',()=>{
  const missing=validCandidate();missing.fact.inputsHash='';
  assert.equal(evaluateCandidate(missing,{mode:'supervised'}).allowed,false);
  const unsafe=validCandidate();unsafe.links=['http://example.org/source'];
  assert.equal(evaluateCandidate(unsafe,{mode:'supervised'}).allowed,false);
  assert.equal(evaluateCandidate(validCandidate(),{mode:'dry-run'}).issues.includes('dry_run_only'),true);
});

test('Theil-Sen compute smoke has finite deterministic output and stable input hash',()=>{
  const samples=[0,1,2,3,4,5].map((hour,index)=>({t:new Date(Date.UTC(2026,0,1,hour)).toISOString(),v:100+index*2}));
  const settlement='2026-01-01T08:00:00.000Z';
  const first=theilSenProjection(samples,settlement,{seed:'deploy-smoke'});
  const second=theilSenProjection(samples,settlement,{seed:'deploy-smoke'});
  assert.ok(Number.isFinite(first.value));
  assert.deepEqual(first,second);
  const snapshot=JSON.stringify(samples);
  assert.equal(attachProvenance(first,{metric:'gauge_level',unit:'cm',snapshot}).inputsHash,createHash('sha256').update(snapshot).digest('hex'));
});

test('live Delphi submitter hard-fails closed',()=>{
  assert.throws(()=>submitEvidence(),/Live Delphi submission is disabled/);
});
