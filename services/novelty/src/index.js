import { createHash } from 'node:crypto';
import { fingerprint } from '../../../packages/policy/src/index.js';

export const stage = Object.freeze({ name: 'novelty', consumes: ['computed_fact', 'market_id'], produces: ['novelty_score', 'fingerprint'], implementation: 'partial' });

export class BloomFilter {
  constructor({ bits = 8192, hashes = 5 } = {}) {
    if (!Number.isInteger(bits) || bits < 8 || !Number.isInteger(hashes) || hashes < 1) throw new Error('Invalid Bloom filter dimensions');
    this.bits = bits; this.hashes = hashes; this.buffer = new Uint8Array(Math.ceil(bits / 8));
  }
  #positions(value) {
    const digest = createHash('sha256').update(String(value)).digest();
    const a = digest.readUInt32BE(0), b = digest.readUInt32BE(4) || 1;
    return Array.from({ length: this.hashes }, (_, i) => (a + Math.imul(i, b) + Math.imul(i, i)) >>> 0).map(n => n % this.bits);
  }
  add(value) { for (const bit of this.#positions(value)) this.buffer[bit >> 3] |= 1 << (bit & 7); }
  has(value) { return this.#positions(value).every(bit => (this.buffer[bit >> 3] & (1 << (bit & 7))) !== 0); }
}

export function shingles(text, size = 3) {
  const words = String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  if (words.length < size) return new Set(words.length ? [words.join(' ')] : []);
  return new Set(Array.from({ length: words.length - size + 1 }, (_, i) => words.slice(i, i + size).join(' ')));
}

export function jaccardSimilarity(left, right) {
  const a = left instanceof Set ? left : new Set(left), b = right instanceof Set ? right : new Set(right);
  if (!a.size && !b.size) return 1;
  let intersection = 0; for (const value of a) if (b.has(value)) intersection++;
  return intersection / (a.size + b.size - intersection);
}

export function scoreNovelty({ fact, note, previousFacts = [], previousNotes = [], threshold = 0.6 }) {
  const factId = fingerprint(fact);
  const exactDuplicate = previousFacts.includes(factId);
  const noteShingles = shingles(note);
  const maxSimilarity = previousNotes.reduce((best, other) => Math.max(best, jaccardSimilarity(noteShingles, shingles(other))), 0);
  return { factFingerprint: factId, exactDuplicate, maxSimilarity, score: exactDuplicate ? 0 : Math.max(0, 1 - maxSimilarity), likelyDuplicate: exactDuplicate || maxSimilarity >= threshold };
}
