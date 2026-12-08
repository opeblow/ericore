import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const reservePort=async()=>{
  const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
  const port=probe.address().port;await new Promise((resolveClose,reject)=>probe.close(error=>error?reject(error):resolveClose()));return port;
};
const waitReady=async(url,child)=>{
  const end=Date.now()+10_000;
  while(Date.now()<end){if(child.exitCode!==null)throw new Error('Command Center exited before becoming healthy');try{const response=await fetch(`${url}/health/ready`);if(response.status===200)return;}catch{}await new Promise(resolveWait=>setTimeout(resolveWait,100));}
  throw new Error('Command Center did not become ready within 10 seconds');
};

test('deployed HTTP flow: health, owner setup, CSRF, candidate gate, local review, audit, and no live submit',async t=>{
  const dataDir=await mkdtemp(join(tmpdir(),'ericore-deploy-test-'));
  const port=await reservePort(),base=`http://127.0.0.1:${port}`;
  const databasePath=join(dataDir,'ericore.sqlite');
  let closeTestDatabase;
  const child=spawn(process.execPath,['apps/command-center/api/src/server.js'],{cwd:root,stdio:'ignore',env:{...process.env,NODE_ENV:'test',HOST:'127.0.0.1',PORT:String(port),APP_URL:base,DATABASE_PATH:databasePath,SESSION_SECRET:'t'.repeat(64),CSRF_SECRET:'c'.repeat(64)}});
  t.after(async()=>{closeTestDatabase?.();if(child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),new Promise(resolveWait=>setTimeout(resolveWait,2000))]);}await rm(dataDir,{recursive:true,force:true});});
  await waitReady(base,child);
  assert.deepEqual(await (await fetch(`${base}/health/live`)).json(),{status:'live'});
  assert.deepEqual(await (await fetch(`${base}/health/ready`)).json(),{status:'ready'});
  for(const path of ['/health/live','/health/ready']){
    const curl=spawnSync(process.platform==='win32'?'curl.exe':'curl',['--fail','--silent','--show-error',`${base}${path}`],{encoding:'utf8'});
    assert.equal(curl.status,0,curl.stderr);
    assert.equal(JSON.parse(curl.stdout).status,path.endsWith('/live')?'live':'ready');
  }
  const smoke=spawnSync(process.execPath,['scripts/smoke-deploy.mjs',base],{cwd:root,encoding:'utf8'});
  assert.equal(smoke.status,0,smoke.stderr||smoke.stdout);

  const setupRequest=(email)=>fetch(`${base}/api/setup`,{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify({email,password:'A-secure-local-passphrase-2026',workspace:'Deploy smoke'})});
  const setupResponses=await Promise.all([setupRequest('owner@example.test'),setupRequest('racing-owner@example.test')]);
  assert.deepEqual(setupResponses.map(response=>response.status).sort(),[201,409]);
  const setupResponse=setupResponses.find(response=>response.status===201);
  assert.equal(setupResponses.find(response=>response.status===409).status,409);
  const setup=await setupResponse.json();
  const cookie=setupResponse.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ');
  const loginAttempts=await Promise.all(Array.from({length:11},()=>fetch(`${base}/api/login`,{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify({email:'missing@example.test',password:'incorrect'})})));
  assert.equal(loginAttempts.filter(response=>response.status===401).length,10);
  assert.equal(loginAttempts.filter(response=>response.status===429).length,1);
  const sessionResponse=await fetch(`${base}/api/session`,{headers:{cookie}});
  const session=await sessionResponse.json();
  assert.equal(session.needsSetup,false);
  assert.ok(['owner@example.test','racing-owner@example.test'].includes(session.user.email));

  const noCsrf=await fetch(`${base}/api/control/mode`,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({mode:'supervised'})});
  assert.equal(noCsrf.status,403);
  const wrongOrigin=await fetch(`${base}/api/control/mode`,{method:'POST',headers:{cookie,'content-type':'application/json','x-csrf-token':setup.csrf,origin:'https://attacker.example'},body:JSON.stringify({mode:'supervised'})});
  assert.equal(wrongOrigin.status,403);
  const request=async(path,body)=>fetch(`${base}${path}`,{method:'POST',headers:{cookie,'content-type':'application/json','x-csrf-token':setup.csrf,origin:base},body:JSON.stringify(body)});
  const modeResponse=await request('/api/control/mode',{mode:'supervised'});
  assert.equal(modeResponse.status,200);

  process.env.DATABASE_PATH=databasePath;
  const {db,closeDatabase}=await import('../packages/persistence/src/index.js');
  closeTestDatabase=closeDatabase;
  const tenantId=session.user.tenantId,address='0x0000000000000000000000000000000000000001';
  const now=new Date(),settleAt=new Date(now.getTime()+60*60_000).toISOString(),cutoffAt=new Date(now.getTime()+30*60_000).toISOString();
  db.prepare('INSERT INTO markets(address,tenant_id,question,spec_json,status,cutoff_at,settle_at,snapshot_hash,updated_at) VALUES(?,?,?,?,?,?,?,?,?)').run(address,tenantId,'Synthetic gauge threshold','{"evidenceOpen":true}', 'open',cutoffAt,settleAt,'b'.repeat(64),now.toISOString());
  const fact={metric:'gauge_level',value:3.5,unit:'cm',interval:null,asOf:now.toISOString(),method:'Theil-Sen deterministic fixture projection',inputsHash:'a'.repeat(64),sourceFamily:'hydrology'};
  db.prepare('INSERT INTO computed_facts(id,tenant_id,market_address,inputs_hash,fact_json,result_json,created_at) VALUES(?,?,?,?,?,?,?)').run('fixture-fact',tenantId,address,fact.inputsHash,JSON.stringify(fact),JSON.stringify({value:fact.value}),now.toISOString());
  const candidateResponse=await request('/api/candidates',{market:address,fact,note:'Gauge readings project a level of 3.5 cm at the stated observation time.',links:[],novelty:0.9});
  assert.equal(candidateResponse.status,201,await candidateResponse.clone().text());
  const candidate=await candidateResponse.json();
  assert.equal(candidate.state,'queued');
  assert.equal(candidate.gate.allowed,true);
  const approveResponse=await request(`/api/candidates/${candidate.id}/approve`,{reason:'Local deploy smoke review'});
  assert.equal(approveResponse.status,200);
  assert.equal((await approveResponse.json()).state,'approved');
  const settings=await (await fetch(`${base}/api/settings`,{headers:{cookie}})).json();
  assert.equal(settings.liveSubmissionEnabled,false);
  assert.equal((await (await fetch(`${base}/api/audit/verify`,{headers:{cookie}})).json()).valid,true);
  assert.equal((await (await fetch(`${base}/api/submissions`,{headers:{cookie}})).json()).length,0);
  assert.equal((await request('/api/submissions',{})).status,404);
});

test('invalid SQLite storage prevents the API from listening',async()=>{
  const dataDir=await mkdtemp(join(tmpdir(),'ericore-invalid-db-'));
  const port=await reservePort();
  const child=spawn(process.execPath,['apps/command-center/api/src/server.js'],{cwd:root,stdio:'ignore',env:{...process.env,NODE_ENV:'test',HOST:'127.0.0.1',PORT:String(port),APP_URL:`http://127.0.0.1:${port}`,DATABASE_PATH:dataDir}});
  let timer;
  try {
    const [code]=await Promise.race([once(child,'exit'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('API should fail before listening when the database path is invalid')),5000);timer.unref();})]);
    assert.notEqual(code,0);
  } finally {
    clearTimeout(timer);
    if(child.exitCode===null)child.kill('SIGTERM');
    await rm(dataDir,{recursive:true,force:true});
  }
});

test('production deployment starts dry-run with secure session cookies',async t=>{
  const dataDir=await mkdtemp(join(tmpdir(),'ericore-production-deploy-test-'));
  const port=await reservePort(),base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,['apps/command-center/api/src/server.js'],{cwd:root,stdio:'ignore',env:{
    ...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),APP_URL:'https://ericore.deploy.test',
    DATABASE_PATH:join(dataDir,'ericore.sqlite'),SESSION_SECRET:'s'.repeat(64),CSRF_SECRET:'c'.repeat(64),
    DRY_RUN:'true',SUPERVISED_LIVE:'false',LIVE_SUBMIT_ENABLED:'false',
  }});
  t.after(async()=>{if(child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),new Promise(resolveWait=>setTimeout(resolveWait,2000))]);}await rm(dataDir,{recursive:true,force:true});});
  await waitReady(base,child);
  const response=await fetch(`${base}/api/setup`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'deploy-owner@example.test',password:'A-secure-deploy-passphrase-2026',workspace:'Production dry-run'})});
  assert.equal(response.status,201,await response.clone().text());
  const cookies=response.headers.getSetCookie();
  assert.equal(cookies.length,2);
  assert.match(cookies.find(value=>value.startsWith('ericore_session=')),/HttpOnly; SameSite=Strict; Path=\/; Max-Age=604800; Secure/);
  assert.match(cookies.find(value=>value.startsWith('ericore_csrf=')),/SameSite=Strict; Path=\/; Max-Age=604800; Secure/);
  const cookie=cookies.map(value=>value.split(';')[0]).join('; ');
  const session=await (await fetch(`${base}/api/session`,{headers:{cookie}})).json();
  assert.equal(session.needsSetup,false);
  const settings=await (await fetch(`${base}/api/settings`,{headers:{cookie}})).json();
  assert.equal(settings.liveSubmissionEnabled,false);
  assert.equal(settings.contractVerified,false);
});
