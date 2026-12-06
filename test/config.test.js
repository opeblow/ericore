import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../packages/config/src/index.js';

const secret='s'.repeat(64);
const productionEnv=overrides=>({
  NODE_ENV:'production',HOST:'0.0.0.0',PORT:'3000',APP_URL:'https://ericore.test.org',
  DATABASE_PATH:'/data/ericore.sqlite',SESSION_SECRET:secret,CSRF_SECRET:'c'.repeat(64),
  DRY_RUN:'true',LIVE_SUBMIT_ENABLED:'false',SUPERVISED_LIVE:'false',...overrides,
});

test('production rejects missing or placeholder session secrets',()=>{
  assert.throws(()=>loadConfig(productionEnv({SESSION_SECRET:''})),/SESSION_SECRET and CSRF_SECRET/);
  assert.throws(()=>loadConfig(productionEnv({CSRF_SECRET:'change-me'})),/SESSION_SECRET and CSRF_SECRET/);
  assert.throws(()=>loadConfig(productionEnv({APP_URL:'https://your-domain.example.org'})),/real public HTTPS origin/);
  assert.throws(()=>loadConfig(productionEnv({APP_URL:'https://ericore.yourdomain.com'})),/real public HTTPS origin/);
});

test('production cannot enable live or supervised submission modes',()=>{
  assert.throws(()=>loadConfig(productionEnv({LIVE_SUBMIT_ENABLED:'true'})),/cannot be enabled/);
  assert.throws(()=>loadConfig(productionEnv({SUPERVISED_LIVE:'true'})),/dry-run workbench/);
  assert.throws(()=>loadConfig(productionEnv({DRY_RUN:'false'})),/requires DRY_RUN=true/);
});

test('production defaults to secure cookies and always disables live submission',()=>{
  const config=loadConfig(productionEnv());
  assert.equal(config.host,'0.0.0.0');
  assert.equal(config.secureCookie,true);
  assert.equal(config.liveSubmissionEnabled,false);
  assert.equal(config.databasePath,'/data/ericore.sqlite');
});

test('development keeps loopback defaults and live submission disabled',()=>{
  const config=loadConfig({NODE_ENV:'development'});
  assert.equal(config.host,'127.0.0.1');
  assert.equal(config.liveSubmissionEnabled,false);
  assert.equal(config.secureCookie,false);
});
