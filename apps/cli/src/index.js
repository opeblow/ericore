#!/usr/bin/env node
import { evaluateCandidate, fingerprint, idempotencyKey } from '../../../packages/policy/src/index.js';

const [command, arg] = process.argv.slice(2);
const demoFact = { metric: 'river_stage_m', value: 2.84, asOf: new Date().toISOString(), sourceFamily: 'hydrology', method: 'Theil–Sen trend over 24 hourly gauge readings', inputsHash: '7f3a'.padEnd(64,'0') };
const demo = {
  market: /^0x[a-f\d]{40}$/i.test(arg||'') ? arg : '0x0000000000000000000000000000000000000001',
  fact: demoFact,
  links: ['https://example.org/gauge'],
  note: `Computed river stage is ${demoFact.value} m, compared with the 3.00 m threshold. Theil–Sen fit over 24 hourly gauge readings; 95% interval 2.61–3.07 m. Data as of ${demoFact.asOf}. Invalidated by a new upstream release.`
};

if (command === 'dry-run') {
  const gate = evaluateCandidate(demo, { mode: 'dry-run' });
  console.log(JSON.stringify({ mode: 'dry-run', market: demo.market, fact: demoFact, fingerprint: fingerprint(demoFact), idempotencyKey: idempotencyKey(demo.market, fingerprint(demoFact)), gate }, null, 2));
} else if (command === 'doctor') {
  try {
    const { db } = await import('../../../packages/persistence/src/index.js');
    const checks={nodeMajor:Number(process.versions.node.split('.')[0]),sqlite:typeof process.getBuiltinModule==='function'&&Boolean(process.getBuiltinModule('node:sqlite')),database:db.prepare('SELECT 1 AS ok').get()?.ok===1,liveSubmissionEnabled:false};
    const status=checks.nodeMajor>=22&&checks.sqlite&&checks.database?'ready':'needs_attention';
    console.log(JSON.stringify({status,mode:'dry-run',...checks,contractVerified:false,note:'Local database is reachable. Live evidence submission remains disabled and is not implemented.'},null,2));
    if(status!=='ready')process.exitCode=1;
  } catch {
    console.error(JSON.stringify({status:'needs_attention',mode:'dry-run',database:false,liveSubmissionEnabled:false,note:'Database or runtime preflight failed; no private paths or credentials are shown.'},null,2));
    process.exitCode=1;
  }
} else if (command === 'markets') {
  try {const response=await fetch('https://competition.delphi.fyi/markets.json',{headers:{accept:'application/json','user-agent':'EriCore-Evidence-Miner/0.1'},redirect:'error',signal:AbortSignal.timeout(12000)});if(!response.ok)throw new Error(`Market feed returned HTTP ${response.status}`);const records=await response.json();if(!Array.isArray(records))throw new Error('Market feed schema changed: expected an array');const rows=records.filter(m=>m&&typeof m.address==='string'&&typeof m.question==='string').map(m=>({address:m.address.toLowerCase(),question:m.question,status:m.status,evidenceOpen:m.evidenceOpen===true,evidenceCutoffAt:m.evidenceCutoffAt||null,closesAt:m.closesAt||null}));console.log(JSON.stringify(rows,null,2));}catch(error){console.error(`Unable to read Delphi market feed: ${error.message}`);process.exitCode=1;}
} else {
  console.log('Usage: ericore <doctor|markets|dry-run [market-address]>');
}
