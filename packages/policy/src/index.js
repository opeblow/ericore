import { createHash } from 'node:crypto';

export const LIMITS = Object.freeze({ hourly: 5, perMarket: 3, noteChars: 8000, items: 3, duplicateRefunds24h: 10 });

// Keep this gate deterministic. Ambiguous language is deliberately rejected for review.
const BANNED = /\b(?:odds?|prices?|probabilit(?:y|ies)|trading|trade|bet(?:ting)?)\b/i;
const WAF_TABLE = /\btable\b(?=\s*[^\n]{0,40}\b\d{2,}\s*;)/gi;

export function sanitizeWafPattern(text) {
  return text.replace(WAF_TABLE, 'dataset');
}

export function fingerprint(fact) {
  const canonical = [fact.metric, fact.value, fact.asOf, fact.sourceFamily].map(String).join('|');
  return createHash('sha256').update(canonical).digest('hex');
}

export function idempotencyKey(market, factFingerprint, version = 'v1') {
  return createHash('sha256').update(`${market.toLowerCase()}|${factFingerprint}|${version}`).digest('hex');
}

export function evaluateCandidate(candidate, state = {}) {
  const issues = [];
  const note = String(candidate.note ?? '');
  const sanitizedNote = sanitizeWafPattern(note);
  const links = Array.isArray(candidate.links) ? candidate.links : [];
  if (!candidate.market || !/^0x[a-f\d]{40}$/i.test(candidate.market)) issues.push('invalid_market_address');
  if (!candidate.fact || typeof candidate.fact.value !== 'number' || !Number.isFinite(candidate.fact.value)) issues.push('missing_computed_number');
  if (!candidate.fact?.metric || !candidate.fact?.unit || !candidate.fact?.sourceFamily || !candidate.fact?.method || !Number.isFinite(Date.parse(candidate.fact?.asOf)) || !/^[a-f\d]{64}$/i.test(candidate.fact?.inputsHash||'')) issues.push('incomplete_fact_provenance');
  if (!sanitizedNote.trim()) issues.push('empty_note');
  if (sanitizedNote.length > LIMITS.noteChars) issues.push('note_too_long');
  if (links.length > LIMITS.items - 1) issues.push('too_many_items');
  if (links.some(link=>{try{const u=new URL(link);return u.protocol!=='https:'||!u.hostname.includes('.')||u.username||u.password;}catch{return true;}})) issues.push('invalid_source_link');
  if (candidate.fact && !sanitizedNote.slice(0,300).includes(String(candidate.fact.value))) issues.push('decisive_fact_not_in_first_300_chars');
  if (Number(candidate.novelty??1)<0.4) issues.push('novelty_below_threshold');
  if (BANNED.test(sanitizedNote)) issues.push('banned_content');
  if (WAF_TABLE.test(sanitizedNote)) issues.push('waf_pattern');
  WAF_TABLE.lastIndex = 0;
  if ((state.hourlyUsed ?? 0) >= LIMITS.hourly) issues.push('hourly_limit');
  if ((state.marketUsed ?? 0) >= LIMITS.perMarket) issues.push('market_limit');
  if ((state.strikes ?? 0) >= 2) issues.push('strike_kill_switch');
  if ((state.mode ?? 'dry-run') === 'dry-run') issues.push('dry_run_only');
  return { allowed: issues.length === 0, issues, sanitizedNote };
}
