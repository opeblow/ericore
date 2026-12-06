import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, now, appendEvent, uuid, closeDatabase } from '../../../../packages/persistence/src/index.js';
import { needsSetup, setupOwner, login, authenticate, logout } from '../../../../packages/identity/src/index.js';
import { recordAdapterResult, fetchPegelOnline } from '../../../../packages/source-adapters/src/index.js';
import { theilSenProjection, attachProvenance } from '../../../../packages/compute/src/index.js';
import { config } from '../../../../packages/config/src/index.js';
import { dashboard, listMarkets, listCandidates, candidateDetail, createCandidate, reviewCandidate, setMode, kill, releaseKill, auditEvents, verifyLedger, sourceHealth } from '../../../../services/orchestrator/src/workflow.js';
import { fetchMarketSnapshot, sanitizeMarket } from '../../../../services/market-poller/src/index.js';

const webRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'web');
const port = config.port;
const host = config.host;
const cookieName = 'ericore_session';
const marketValidators=new Map();
const requestBuckets=new Map();
const cookies = header => Object.fromEntries(String(header||'').split(';').map(x=>x.trim().split(/=(.*)/s)).filter(x=>x[0]).map(([k,v])=>[k,decodeURIComponent(v||'')]));
function json(res,value,status=200){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(value));}
async function body(req,max=1_000_000){let raw='',size=0;for await(const chunk of req){size+=chunk.length;if(size>max)throw Object.assign(new Error('Request too large'),{status:413});raw+=chunk;}try{return raw?JSON.parse(raw):{};}catch{throw Object.assign(new Error('Invalid JSON body'),{status:400});}}
function setSession(res,result){const secure=config.secureCookie?'; Secure':'';res.setHeader('Set-Cookie',[`${cookieName}=${encodeURIComponent(result.token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${secure}`,`ericore_csrf=${encodeURIComponent(result.csrf)}; SameSite=Strict; Path=/; Max-Age=604800${secure}`]);}
function clearSession(res){const secure=config.secureCookie?'; Secure':'';res.setHeader('Set-Cookie',[`${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`,`ericore_csrf=; SameSite=Strict; Path=/; Max-Age=0${secure}`]);}
function enforceRateLimit(req,res,limit,windowMs,bucketName='mutation'){
  const key=`${req.socket.remoteAddress||'unknown'}:${bucketName}`,at=Date.now(),bucket=requestBuckets.get(key);
  if(requestBuckets.size>5000)for(const [ip,value] of requestBuckets)if(at-value.startedAt>=windowMs)requestBuckets.delete(ip);
  if(!bucket||at-bucket.startedAt>=windowMs){
    if(requestBuckets.size>=10_000){json(res,{error:'Temporarily rate limited'},429);return true;}
    requestBuckets.set(key,{startedAt:at,count:1});
  }
  else if(bucket.count>=limit){res.setHeader('retry-after',String(Math.ceil((windowMs-(at-bucket.startedAt))/1000)));json(res,{error:'Too many requests'},429);return true;}
  else bucket.count++;
  return false;
}
async function syncMarketFeed(tenantId){
  const validators=marketValidators.get(tenantId)||{};
  let snapshot;try{snapshot=await fetchMarketSnapshot(validators)}catch(error){throw Object.assign(error,{status:502});}
  if(snapshot.unchanged)return {count:Number(db.prepare('SELECT COUNT(*) n FROM markets WHERE tenant_id=?').get(tenantId).n),unchanged:true};
  const {body:raw,markets:records}=snapshot;
  const seen=new Set(),at=now(),sha=createHash('sha256').update(raw).digest('hex'),isNewSnapshot=!db.prepare('SELECT 1 FROM market_snapshots WHERE sha256=?').get(sha);
  db.exec('BEGIN IMMEDIATE');try{
    db.prepare('INSERT OR IGNORE INTO market_snapshots(sha256,body,fetched_at) VALUES(?,?,?)').run(sha,raw,at);
    const upsert=db.prepare(`INSERT INTO markets(address,tenant_id,question,spec_json,status,cutoff_at,settle_at,snapshot_hash,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(address) DO UPDATE SET tenant_id=excluded.tenant_id,question=excluded.question,spec_json=excluded.spec_json,status=excluded.status,cutoff_at=excluded.cutoff_at,settle_at=excluded.settle_at,snapshot_hash=excluded.snapshot_hash,updated_at=excluded.updated_at`);
    for(const rawMarket of records){const m=sanitizeMarket(rawMarket);if(!m||!['open','settled','closed','expired'].includes(m.status))continue;seen.add(m.address.toLowerCase());upsert.run(m.address.toLowerCase(),tenantId,m.question,JSON.stringify(m),m.status,m.evidenceCutoffAt||null,m.closesAt||null,sha,at);}
    if(seen.size){const marks=[...seen].map(()=>'?').join(',');db.prepare(`UPDATE markets SET status='removed',updated_at=? WHERE tenant_id=? AND status='open' AND address NOT IN (${marks})`).run(at,tenantId,...seen);}
    if(isNewSnapshot)appendEvent(tenantId,'markets.synced',{count:seen.size,snapshotHash:sha});db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  marketValidators.set(tenantId,{etag:snapshot.etag||validators.etag,modified:snapshot.lastModified||validators.modified});
  return {count:seen.size,unchanged:false,snapshotHash:sha};
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,`http://${req.headers.host||'localhost'}`);
  const requestId=uuid();
  res.setHeader('x-request-id',requestId);
  if(['POST','PUT','PATCH','DELETE'].includes(req.method)&&req.headers.origin&&req.headers.origin!==config.appUrl)return json(res,{error:'Origin validation failed'},403);
  res.setHeader('x-content-type-options','nosniff');
  res.setHeader('referrer-policy','same-origin');
  res.setHeader('x-frame-options','DENY');
  res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');
  if(req.method==='GET'&&url.pathname==='/health/live')return json(res,{status:'live'});
  if(req.method==='GET'&&url.pathname==='/health/ready'){
    try{db.prepare('SELECT COUNT(*) AS tenants FROM tenants').get();return json(res,{status:'ready'});}
    catch{return json(res,{status:'not_ready'},503);}
  }
  if(url.pathname.startsWith('/api/')){
    try{
      if(url.pathname==='/api/session'&&req.method==='GET'){
        const session=authenticate(cookies(req.headers.cookie)[cookieName]);
        return json(res,{needsSetup:needsSetup(),user:session?.user||null,csrf:session?.csrf||null});
      }
      if(url.pathname==='/api/setup'&&req.method==='POST'){
        if(enforceRateLimit(req,res,10,15*60_000,'setup'))return;
        const input=await body(req);const result=await setupOwner(String(input.email||''),String(input.password||''),String(input.workspace||'My workspace'));
        setSession(res,result);return json(res,{user:result.user,csrf:result.csrf},201);
      }
      if(url.pathname==='/api/login'&&req.method==='POST'){
        if(enforceRateLimit(req,res,10,15*60_000,'login'))return;
        const input=await body(req);const result=await login(String(input.email||''),String(input.password||''));setSession(res,result);return json(res,{user:result.user,csrf:result.csrf});
      }
      const session=authenticate(cookies(req.headers.cookie)[cookieName]);
      if(url.pathname==='/api/logout'&&req.method==='POST'){if(session){const c=cookies(req.headers.cookie);if(c.ericore_csrf!==session.csrf)return json(res,{error:'CSRF validation failed'},403);logout(session);appendEvent(session.user.tenantId,'auth.logout',{userId:session.user.id});}clearSession(res);return json(res,{ok:true});}
      if(!session)return json(res,{error:'Authentication required'},401);
      const tenantId=session.user.tenantId;
      if(['POST','PUT','PATCH','DELETE'].includes(req.method)){
        if(enforceRateLimit(req,res,300,15*60_000))return;
        const c=cookies(req.headers.cookie);if(!session.csrf||req.headers['x-csrf-token']!==session.csrf||c.ericore_csrf!==session.csrf)return json(res,{error:'CSRF validation failed'},403);
        if(!['owner','operator'].includes(session.user.role))return json(res,{error:'Operator role required'},403);
      }
      if(url.pathname==='/api/status'&&req.method==='GET')return json(res,dashboard(tenantId));
      if(url.pathname==='/api/markets'&&req.method==='GET')return json(res,listMarkets(tenantId));
      if(url.pathname==='/api/markets/sync'&&req.method==='POST'){try{const result=await syncMarketFeed(tenantId);recordAdapterResult(tenantId,'market-feed');return json(res,result);}catch(error){recordAdapterResult(tenantId,'market-feed',error);throw error;}}
      if(url.pathname==='/api/facts/hydrology'&&req.method==='POST'){
        const input=await body(req);const market=String(input.market||'').toLowerCase();
        const target=db.prepare('SELECT status,settle_at,spec_json FROM markets WHERE tenant_id=? AND address=?').get(tenantId,market);
        if(!target||target.status!=='open')throw Object.assign(new Error('Select an open market from the synced market feed'),{status:400});
        const settlementAt=String(input.settlementAt||target.settle_at||'');if(!Number.isFinite(Date.parse(settlementAt)))throw Object.assign(new Error('A valid settlement timestamp is required'),{status:400});
        let samples;try{samples=await fetchPegelOnline(String(input.url||''));recordAdapterResult(tenantId,'pegelonline');}catch(error){recordAdapterResult(tenantId,'pegelonline',error);throw error;}const result=theilSenProjection(samples,settlementAt,{seed:market});
        const snapshot=JSON.stringify(samples),inputsHash=createHash('sha256').update(snapshot).digest('hex');
        const fact=attachProvenance(result,{metric:String(input.metric||'gauge_level'),unit:String(input.unit||'cm'),snapshot});
        const factJson=JSON.stringify({metric:fact.metric,value:fact.value,unit:fact.unit,interval:fact.interval,asOf:fact.asOf,method:fact.method,inputsHash:fact.inputsHash,sourceFamily:'hydrology'});
        db.exec('BEGIN IMMEDIATE');try{db.prepare('INSERT OR IGNORE INTO source_snapshots(sha256,tenant_id,adapter,body,fetched_at) VALUES(?,?,?,?,?)').run(inputsHash,tenantId,'pegelonline',snapshot,now());db.prepare('INSERT INTO computed_facts(id,tenant_id,market_address,inputs_hash,fact_json,result_json,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(tenant_id,market_address,inputs_hash) DO UPDATE SET fact_json=excluded.fact_json,result_json=excluded.result_json,created_at=excluded.created_at').run(uuid(),tenantId,market,inputsHash,factJson,JSON.stringify(result),now());appendEvent(tenantId,'fact.computed',{market,inputsHash,adapter:'pegelonline',observations:samples.length});db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');throw error;}
        return json(res,{fact:JSON.parse(factJson),result,observations:samples.length});
      }
      if(url.pathname==='/api/candidates'&&req.method==='GET')return json(res,listCandidates(tenantId,url.searchParams.get('state')));
      if(url.pathname==='/api/candidates'&&req.method==='POST')return json(res,createCandidate(tenantId,await body(req)),201);
      const candidateMatch=url.pathname.match(/^\/api\/candidates\/([^/]+)$/);
      if(candidateMatch&&req.method==='GET')return json(res,candidateDetail(tenantId,decodeURIComponent(candidateMatch[1]))||{error:'Not found'},candidateDetail(tenantId,decodeURIComponent(candidateMatch[1]))?200:404);
      const reviewMatch=url.pathname.match(/^\/api\/candidates\/([^/]+)\/(approve|reject)$/);
      if(reviewMatch&&req.method==='POST'){const input=await body(req);return json(res,reviewCandidate(tenantId,decodeURIComponent(reviewMatch[1]),reviewMatch[2],input.reason||''));}
      if(url.pathname==='/api/control/mode'&&req.method==='POST'){const input=await body(req);return json(res,{mode:setMode(tenantId,input.mode)});}
      if(url.pathname==='/api/control/kill'&&req.method==='POST'){kill(tenantId);return json(res,dashboard(tenantId));}
      if(url.pathname==='/api/control/kill/release'&&req.method==='POST'){releaseKill(tenantId);return json(res,dashboard(tenantId));}
      if(url.pathname==='/api/submissions'&&req.method==='GET')return json(res,db.prepare('SELECT s.*,c.market_address,c.note FROM submissions s JOIN candidates c ON c.id=s.candidate_id WHERE s.tenant_id=? ORDER BY s.created_at DESC LIMIT 250').all(tenantId));
      if(url.pathname==='/api/timeline'&&req.method==='GET')return json(res,auditEvents(tenantId,Number(url.searchParams.get('limit'))||100));
      if(url.pathname==='/api/audit/verify'&&req.method==='GET')return json(res,verifyLedger(tenantId));
      if(url.pathname==='/api/sources'&&req.method==='GET')return json(res,sourceHealth(tenantId));
      if(url.pathname==='/api/settings'&&req.method==='GET')return json(res,{mode:dashboard(tenantId).mode,liveSubmissionEnabled:false,contractVerified:false});
      if(url.pathname==='/api/stream'&&req.method==='GET'){
        res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache','connection':'keep-alive'});res.write(`event: status\ndata: ${JSON.stringify(dashboard(tenantId))}\n\n`);
        let last=Number(db.prepare('SELECT COALESCE(MAX(seq),0) seq FROM events WHERE tenant_id=?').get(tenantId).seq);
        const timer=setInterval(()=>{const events=db.prepare('SELECT seq,type,payload_json,created_at FROM events WHERE tenant_id=? AND seq>? ORDER BY seq').all(tenantId,last);for(const e of events){last=e.seq;res.write(`id: ${e.seq}\nevent: ${e.type}\ndata: ${JSON.stringify({...e,payload:JSON.parse(e.payload_json)})}\n\n`);}res.write(`event: status\ndata: ${JSON.stringify(dashboard(tenantId))}\n\n`);},5000);
        req.on('close',()=>clearInterval(timer));return;
      }
      return json(res,{error:'Not found'},404);
    }catch(error){
      const status=error.status||500;
      if(status>=500){console.error(JSON.stringify({level:'error',event:'api.request_failed',requestId,status,method:req.method,path:url.pathname,errorCode:error.code||'internal_error'}));return json(res,{error:'Internal server error',requestId},status);}
      return json(res,{error:error.message||'Request failed',requestId},status);
    }
  }
  const relative=url.pathname==='/'?'/index.html':decodeURIComponent(url.pathname);
  const file=resolve(webRoot,`.${relative}`);
  if(file!==webRoot&&!file.startsWith(webRoot+sep)){res.writeHead(403);return res.end('Forbidden');}
  try{const data=await readFile(file);const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream','x-content-type-options':'nosniff','referrer-policy':'same-origin','content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; img-src 'self' data:",'cache-control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end('Not found');}
});
async function pollMarkets(){for(const tenant of db.prepare('SELECT id FROM tenants').all()){try{await syncMarketFeed(tenant.id);recordAdapterResult(tenant.id,'market-feed');}catch(error){recordAdapterResult(tenant.id,'market-feed',error);}}setTimeout(pollMarkets,60_000).unref();}
server.listen(port,host,()=>{console.log(JSON.stringify({level:'info',event:'server.ready',host,port,mode:'dry-run'}));if(process.env.NODE_ENV!=='test')pollMarkets();});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
  server.close(()=>{try{closeDatabase();}finally{process.exit(0);}});
  setTimeout(()=>process.exit(1),10_000).unref();
});
