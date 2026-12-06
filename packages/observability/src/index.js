import { redactSecrets } from '../../config/src/index.js';

const PRIVATE_KEYS = /^(?:authorization|cookie|set-cookie|apiKey|api_key|secret|token|password|note|sourceUrl|rawBody)$/i;

export function sanitizeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [
    key,
    PRIVATE_KEYS.test(key) ? '[REDACTED]' : typeof value === 'string' ? redactSecrets(value) : value,
  ]));
}

export function createLogger(write = line => process.stdout.write(`${line}\n`), context = {}) {
  return Object.freeze({
    info: (event, fields = {}) => write(JSON.stringify({ level: 'info', event, ...sanitizeFields(context), ...sanitizeFields(fields) })),
    warn: (event, fields = {}) => write(JSON.stringify({ level: 'warn', event, ...sanitizeFields(context), ...sanitizeFields(fields) })),
    error: (event, fields = {}) => write(JSON.stringify({ level: 'error', event, ...sanitizeFields(context), ...sanitizeFields(fields) })),
  });
}
