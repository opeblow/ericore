const base=(process.argv[2]||process.env.APP_URL||'http://127.0.0.1:3000').replace(/\/$/,'');

async function check(path){
  const response=await fetch(`${base}${path}`,{signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw new Error(`${path} returned HTTP ${response.status}`);
  return response.json();
}

try {
  const live=await check('/health/live');
  const ready=await check('/health/ready');
  const session=await check('/api/session');
  if(live.status!=='live'||ready.status!=='ready'||typeof session.needsSetup!=='boolean')throw new Error('Health or setup response did not match the expected schema');
  console.log(JSON.stringify({status:'passed',origin:new URL(base).origin,live:live.status,ready:ready.status,ownerSetupNeeded:session.needsSetup,liveSubmissionEnabled:false},null,2));
} catch(error) {
  console.error(`EriCore deployment smoke check failed: ${error.message}`);
  process.exitCode=1;
}
