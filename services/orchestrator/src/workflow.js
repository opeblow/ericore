import { createHash } from 'node:crypto';
import { db, now, uuid, appendEvent } from '../../../packages/persistence/src/index.js';
import { evaluateCandidate, fingerprint, idempotencyKey } from '../../../packages/policy/src/index.js';


const setting = (tenantId,key,fallback='') => db.prepare('SELECT value FROM settings WHERE tenant_id=? AND key=?').get(tenantId,key)?.value ?? fallback;
const parseCandidate = row => row && ({...row,fact:JSON.parse(row.fact_json),links:JSON.parse(row.links_json),gate:row.gate_json?JSON.parse(row.gate_json):null});
export function listMarkets(tenantId) { return db.prepare('SELECT * FROM markets WHERE tenant_id=? ORDER BY updated_at DESC').all(tenantId).map(m=>({...m,...(JSON.parse(m.spec_json||'{}')),evidence_open:Boolean(JSON.parse(m.spec_json||'{}').evidenceOpen)})); }
export function listCandidates(tenantId,state) {
  const rows = state ? db.prepare('SELECT * FROM candidates WHERE tenant_id=? AND state=? ORDER BY created_at DESC').all(tenantId,state) : db.prepare('SELECT * FROM candidates WHERE tenant_id=? ORDER BY created_at DESC').all(tenantId);
  return rows.map(parseCandidate);
}
export function candidateDetail(tenantId,id) { return parseCandidate(db.prepare('SELECT * FROM candidates WHERE tenant_id=? AND id=?').get(tenantId,id)); }
export function createCandidate(tenantId,input) {
  const market = String(input.market||'').toLowerCase();
  const knownMarket=db.prepare('SELECT status,spec_json,cutoff_at FROM markets WHERE tenant_id=? AND address=?').get(tenantId,market);
  if(!knownMarket)throw Object.assign(new Error('Sync and select a market from the official market feed first'),{status:400});
  const marketData=JSON.parse(knownMarket.spec_json||'{}');
  if(knownMarket.status!=='open'||marketData.evidenceOpen!==true||(knownMarket.cutoff_at&&knownMarket.cutoff_at<=now()))throw Object.assign(new Error('This market is not currently open for evidence submissions'),{status:409});
  const at = now();
  const source = input.fact || {};
  if(input.direction!==undefined&&!['yes','no'].includes(input.direction))throw Object.assign(new Error('Direction must be yes or no'),{status:400});
  const fact = {metric:String(source.metric||''),value:Number(source.value),unit:String(source.unit||''),interval:source.interval||null,asOf:String(source.asOf||''),method:String(source.method||''),inputsHash:String(source.inputsHash||''),sourceFamily:String(source.sourceFamily||'')};
  const verifiedFact=db.prepare('SELECT fact_json FROM computed_facts WHERE tenant_id=? AND market_address=? AND inputs_hash=?').get(tenantId,market,fact.inputsHash);
  if(!verifiedFact||JSON.stringify(JSON.parse(verifiedFact.fact_json))!==JSON.stringify(fact))throw Object.assign(new Error('This fact was not computed from a stored primary-data snapshot. Run a supported source computation first.'),{status:422});
  const links = Array.isArray(input.links)?input.links.map(String):[];
  const id=uuid(), fp=fingerprint(fact), ev=Number(input.evScore)||0, novelty=Math.max(0,Math.min(1,Number(input.novelty)||0));
  const candidate = {market,fact,note:String(input.note||''),links,novelty};
  const hourStart=new Date();hourStart.setUTCMinutes(0,0,0);
  const hourlyUsed=Number(db.prepare('SELECT COUNT(*) n FROM submissions WHERE tenant_id=? AND created_at>=?').get(tenantId,hourStart.toISOString()).n);
  const marketUsed=Number(db.prepare('SELECT COUNT(*) n FROM submissions WHERE tenant_id=? AND candidate_id IN (SELECT id FROM candidates WHERE tenant_id=? AND market_address=?)').get(tenantId,tenantId,market).n);
  const mode=setting(tenantId,'mode','dry-run');
  const result = evaluateCandidate(candidate,{mode,hourlyUsed,marketUsed,strikes:Number(setting(tenantId,'strikes','0'))});
  const existing=listCandidates(tenantId).some(c=>c.market_address===market&&fingerprint(c.fact)===fp&&c.state!=='rejected');
  if(existing)result.issues.push('duplicate_fact_fingerprint');
  result.allowed=result.issues.length===0;
  const state = result.allowed ? 'queued':'drafted';
  db.prepare('INSERT INTO candidates(id,tenant_id,market_address,fact_json,note,links_json,novelty,ev_score,direction,state,gate_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,tenantId,market,JSON.stringify(fact),result.sanitizedNote,JSON.stringify(links),novelty,ev,input.direction||null,state,JSON.stringify(result),at,at);
  appendEvent(tenantId,'candidate.created',{id,market,fingerprint:fp,state,issues:result.issues});
  return candidateDetail(tenantId,id);
}
export function reviewCandidate(tenantId,id,action,reason='') {
  const c = candidateDetail(tenantId,id);
  if(!c) throw Object.assign(new Error('Candidate not found'),{status:404});
  if(action==='approve'&&(c.state!=='queued'||!c.gate?.allowed)) throw Object.assign(new Error('Only a candidate that passed every policy check can be approved'),{status:409});
  if(action==='approve'&&setting(tenantId,'mode','dry-run')==='dry-run')throw Object.assign(new Error('Switch to supervised mode before approving candidates'),{status:423});
  if(action==='approve'){const verified=db.prepare('SELECT fact_json FROM computed_facts WHERE tenant_id=? AND market_address=? AND inputs_hash=?').get(tenantId,c.market_address,c.fact.inputsHash);if(!verified||JSON.stringify(JSON.parse(verified.fact_json))!==JSON.stringify(c.fact))throw Object.assign(new Error('Candidate has no matching stored computation and cannot be approved'),{status:409});}
  if(action==='approve'&&setting(tenantId,'killed','false')==='true')throw Object.assign(new Error('Kill switch is engaged'),{status:423});
  if(action==='approve'&&c.direction){const opposite=c.direction==='yes'?'no':'yes';const locked=db.prepare("SELECT id FROM candidates WHERE tenant_id=? AND market_address=? AND direction=? AND state NOT IN ('rejected') AND id<>? LIMIT 1").get(tenantId,c.market_address,opposite,id);if(locked)throw Object.assign(new Error('Market direction lock prevents approval'),{status:409});}
  if(action==='reject'&&!['queued','verified','gated','drafted'].includes(c.state)) throw Object.assign(new Error(`Candidate cannot be ${action} from ${c.state}`),{status:409});
  const next=action==='approve'?'approved':'rejected', at=now();
  db.prepare('UPDATE candidates SET state=?,updated_at=? WHERE id=? AND tenant_id=?').run(next,at,id,tenantId);
  appendEvent(tenantId,`candidate.${next}`,{id,reason:String(reason).slice(0,500)});
  return candidateDetail(tenantId,id);
}
export function setMode(tenantId,mode) {
  if(!['dry-run','supervised','autonomous'].includes(mode)) throw Object.assign(new Error('Invalid operating mode'),{status:400});
  if(mode==='autonomous') {
    // Autonomous mode remains locked until the live contract adapter and all production release gates are implemented.
    throw Object.assign(new Error('Autonomous mode is locked until live contract verification and production release gates are complete'),{status:423});
  }
  db.prepare('INSERT INTO settings(tenant_id,key,value) VALUES(?,?,?) ON CONFLICT(tenant_id,key) DO UPDATE SET value=excluded.value').run(tenantId,'mode',mode);
  appendEvent(tenantId,'control.mode_changed',{mode}); return mode;
}
export function kill(tenantId) {
  db.prepare('INSERT INTO settings(tenant_id,key,value) VALUES(?,?,?) ON CONFLICT(tenant_id,key) DO UPDATE SET value=excluded.value').run(tenantId,'killed','true');
  appendEvent(tenantId,'control.kill_engaged',{}); return true;
}
export function releaseKill(tenantId) {
  if(setting(tenantId,'strikes','0')!=='0') throw Object.assign(new Error('Kill switch cannot be released while strikes are recorded'),{status:423});
  db.prepare('INSERT INTO settings(tenant_id,key,value) VALUES(?,?,?) ON CONFLICT(tenant_id,key) DO UPDATE SET value=excluded.value').run(tenantId,'killed','false');
  appendEvent(tenantId,'control.kill_released',{}); return true;
}
export function dashboard(tenantId) {
  const candidates=db.prepare('SELECT state,COUNT(*) n FROM candidates WHERE tenant_id=? GROUP BY state').all(tenantId);
  const submissions=db.prepare('SELECT COUNT(*) judged,COALESCE(SUM(judgment_bounty+settlement_bounty),0) earnings,COUNT(DISTINCT c.market_address) markets FROM submissions s JOIN candidates c ON c.id=s.candidate_id WHERE s.tenant_id=? AND s.verdict NOT IN (\'judging\',\'manipulation\')').get(tenantId);
  const hour=new Date().toISOString().slice(0,13);
  const hourStart=new Date();hourStart.setUTCMinutes(0,0,0);
  const used=Number(db.prepare('SELECT COUNT(*) n FROM submissions WHERE tenant_id=? AND created_at>=?').get(tenantId,hourStart.toISOString()).n);
  return {mode:setting(tenantId,'mode','dry-run'),killed:setting(tenantId,'killed','false')==='true',strikes:Number(setting(tenantId,'strikes','0')),hourlyUsed:used,hourlyLimit:5,candidateCounts:Object.fromEntries(candidates.map(r=>[r.state,r.n])),eligibility:{judged:submissions.judged,markets:submissions.markets,target:10,marketTarget:3},earnings:submissions.earnings,marketCount:db.prepare('SELECT COUNT(*) n FROM markets WHERE tenant_id=? AND status=\'open\'').get(tenantId).n,contract:{verified:false,version:null},hourBucket:hour,liveSubmissionEnabled:false};
}
export function auditEvents(tenantId,limit=100) { return db.prepare('SELECT seq,type,payload_json,prev_hash,hash,created_at FROM events WHERE tenant_id=? ORDER BY seq DESC LIMIT ?').all(tenantId,Math.min(500,Math.max(1,limit))).map(e=>({...e,payload:JSON.parse(e.payload_json)})); }
export function verifyLedger(tenantId) {
  const rows=db.prepare('SELECT * FROM events WHERE tenant_id=? ORDER BY seq').all(tenantId);let previous='';
  for(const row of rows){const hash=createHash('sha256').update(`${previous}|${tenantId}|${row.type}|${row.payload_json}|${row.created_at}`).digest('hex');if(hash!==row.hash||row.prev_hash!==previous)return {valid:false,seq:row.seq};previous=hash;}
  return {valid:true,events:rows.length};
}
export function outboxIdentity(candidate) { const fp=fingerprint(candidate.fact); return {fingerprint:fp,idempotencyKey:idempotencyKey(candidate.market_address,fp)}; }
export function sourceHealth(tenantId) { return db.prepare('SELECT adapter,state,last_fetch,error FROM source_health WHERE tenant_id=? ORDER BY adapter').all(tenantId); }
