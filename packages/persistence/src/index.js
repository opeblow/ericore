import { DatabaseSync } from 'node:sqlite';
import { createHash, randomUUID } from 'node:crypto';
import { chmodSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { config } from '../../config/src/index.js';

const dbPath = resolve(config.databasePath);
mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
export const db = new DatabaseSync(dbPath);
if (process.platform !== 'win32') chmodSync(dbPath, 0o600);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
db.exec(`
CREATE TABLE IF NOT EXISTS tenants(id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('owner','operator','viewer')), created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(tenant_id TEXT NOT NULL REFERENCES tenants(id), key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(tenant_id,key));
CREATE TABLE IF NOT EXISTS markets(address TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), question TEXT NOT NULL, spec_json TEXT, status TEXT NOT NULL DEFAULT 'open', cutoff_at TEXT, settle_at TEXT, snapshot_hash TEXT, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS market_snapshots(sha256 TEXT PRIMARY KEY, body TEXT NOT NULL, fetched_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS source_snapshots(sha256 TEXT NOT NULL, tenant_id TEXT NOT NULL REFERENCES tenants(id), adapter TEXT NOT NULL, body TEXT NOT NULL, fetched_at TEXT NOT NULL, PRIMARY KEY(tenant_id,sha256));
CREATE TABLE IF NOT EXISTS computed_facts(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), market_address TEXT NOT NULL, inputs_hash TEXT NOT NULL, fact_json TEXT NOT NULL, result_json TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(tenant_id,market_address,inputs_hash));
CREATE TABLE IF NOT EXISTS candidates(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), market_address TEXT NOT NULL, fact_json TEXT NOT NULL, note TEXT NOT NULL, links_json TEXT NOT NULL DEFAULT '[]', novelty REAL NOT NULL DEFAULT 0, ev_score REAL NOT NULL DEFAULT 0, direction TEXT, state TEXT NOT NULL CHECK(state IN ('drafted','verified','gated','queued','approved','rejected','submitted')), gate_json TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS submissions(id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), candidate_id TEXT NOT NULL REFERENCES candidates(id), remote_id TEXT, verdict TEXT NOT NULL, reason TEXT, judgment_bounty REAL NOT NULL DEFAULT 0, settlement_bounty REAL NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS quota_state(tenant_id TEXT NOT NULL REFERENCES tenants(id), hour_bucket TEXT NOT NULL, used INTEGER NOT NULL DEFAULT 0, market_slots_json TEXT NOT NULL DEFAULT '{}', refunds_24h INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(tenant_id,hour_bucket));
CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY AUTOINCREMENT, tenant_id TEXT NOT NULL REFERENCES tenants(id), type TEXT NOT NULL, payload_json TEXT NOT NULL, prev_hash TEXT, hash TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS source_health(tenant_id TEXT NOT NULL REFERENCES tenants(id), adapter TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'unknown', last_fetch TEXT, error TEXT, PRIMARY KEY(tenant_id,adapter));
CREATE INDEX IF NOT EXISTS candidates_tenant_state ON candidates(tenant_id,state,created_at DESC);
CREATE INDEX IF NOT EXISTS events_tenant_seq ON events(tenant_id,seq DESC);
CREATE INDEX IF NOT EXISTS submissions_tenant_created ON submissions(tenant_id,created_at DESC);
CREATE TRIGGER IF NOT EXISTS events_immutable_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT,'events are immutable'); END;
CREATE TRIGGER IF NOT EXISTS events_immutable_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT,'events are immutable'); END;
CREATE TRIGGER IF NOT EXISTS source_snapshots_immutable_update BEFORE UPDATE ON source_snapshots BEGIN SELECT RAISE(ABORT,'source snapshots are immutable'); END;
CREATE TRIGGER IF NOT EXISTS source_snapshots_immutable_delete BEFORE DELETE ON source_snapshots BEGIN SELECT RAISE(ABORT,'source snapshots are immutable'); END;
`);

export const now = () => new Date().toISOString();
export const uuid = () => randomUUID();
export function closeDatabase() { db.close(); }
export function appendEvent(tenantId, type, payload) {
  const last = db.prepare('SELECT hash FROM events WHERE tenant_id=? ORDER BY seq DESC LIMIT 1').get(tenantId);
  const prevHash = last?.hash || '';
  const at = now();
  const body = JSON.stringify(payload);
  const hash = createHash('sha256').update(`${prevHash}|${tenantId}|${type}|${body}|${at}`).digest('hex');
  db.prepare('INSERT INTO events(tenant_id,type,payload_json,prev_hash,hash,created_at) VALUES(?,?,?,?,?,?)').run(tenantId,type,body,prevHash,hash,at);
  return hash;
}
