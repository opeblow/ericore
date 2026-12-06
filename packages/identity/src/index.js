import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
import { db, now, uuid, appendEvent } from '../../persistence/src/index.js';
import { config } from '../../config/src/index.js';
const scrypt = promisify(scryptCb);
const digest = value => config.sessionSecret
  ? createHmac('sha256', config.sessionSecret).update(value).digest('hex')
  : createHash('sha256').update(value).digest('hex');
const csrfFor = token => config.csrfSecret
  ? createHmac('sha256', config.csrfSecret).update(token).digest('base64url')
  : randomBytes(24).toString('base64url');

export async function passwordHash(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${Buffer.from(derived).toString('hex')}`;
}
async function validPassword(password, packed) {
  const [salt, expectedHex] = String(packed).split(':');
  if (!salt || !expectedHex) return false;
  const actual = Buffer.from(await scrypt(password, salt, 64));
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export const needsSetup = () => Number(db.prepare('SELECT COUNT(*) n FROM users').get().n) === 0;

export async function setupOwner(email, password, tenantName = 'My workspace') {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) throw Object.assign(new Error('Enter a valid email and a password with at least 12 characters'), { status: 400 });
  const hashedPassword=await passwordHash(password);
  const tenantId = uuid(), userId = uuid();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!needsSetup()) throw Object.assign(new Error('Setup is already complete'), { status: 409 });
    db.prepare('INSERT INTO tenants(id,name,created_at) VALUES(?,?,?)').run(tenantId, tenantName.slice(0,80), now());
    db.prepare('INSERT INTO users(id,tenant_id,email,password_hash,role,created_at) VALUES(?,?,?,?,?,?)').run(userId,tenantId,email.toLowerCase(),hashedPassword,'owner',now());
    for (const [key,value] of Object.entries({mode:'dry-run',killed:'false',strikes:'0',autonomous_threshold:'0.85'})) db.prepare('INSERT INTO settings(tenant_id,key,value) VALUES(?,?,?)').run(tenantId,key,value);
    appendEvent(tenantId,'workspace.created',{email:email.toLowerCase()});
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
  return login(email,password);
}
export async function login(email,password) {
  const user = db.prepare('SELECT id,tenant_id,email,password_hash,role FROM users WHERE email=?').get(String(email).toLowerCase());
  if (!user || !await validPassword(password,user.password_hash)) throw Object.assign(new Error('Invalid email or password'), { status: 401 });
  const token = randomBytes(32).toString('base64url'), csrf = csrfFor(token), expires = new Date(Date.now()+7*864e5).toISOString();
  db.prepare('INSERT INTO sessions(id,user_id,csrf,expires_at) VALUES(?,?,?,?)').run(digest(token),user.id,csrf,expires);
  appendEvent(user.tenant_id,'auth.login',{userId:user.id});
  return {token,csrf,user:{id:user.id,tenantId:user.tenant_id,email:user.email,role:user.role}};
}
export function authenticate(token) {
  if (!token) return null;
  const row = db.prepare(`SELECT s.id session_id,s.csrf,s.expires_at,u.id,u.tenant_id,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=?`).get(digest(token));
  if (!row || row.expires_at < now()) { if(row) db.prepare('DELETE FROM sessions WHERE id=?').run(row.session_id); return null; }
  return { sessionId:row.session_id,csrf:row.csrf,user:{id:row.id,tenantId:row.tenant_id,email:row.email,role:row.role} };
}
export function logout(session) { if(session) db.prepare('DELETE FROM sessions WHERE id=?').run(session.sessionId); }
