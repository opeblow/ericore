const positiveInteger = (value, fallback, name) => {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`${name} must be a positive integer`);
  return n;
};

export function loadConfig(env = process.env) {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 22) throw new Error('EriCore requires Node.js 22 or newer');
  const host = env.HOST || '127.0.0.1';
  if (host !== '127.0.0.1' && host !== '::1' && host !== 'localhost' && env.ERICORE_ALLOW_NETWORK_BIND !== 'true') {
    throw new Error('Network binding requires ERICORE_ALLOW_NETWORK_BIND=true');
  }
  return Object.freeze({
    host,
    port: positiveInteger(env.PORT, 3000, 'PORT'),
    databasePath: env.ERICORE_DB_PATH || './data/ericore.sqlite',
    secureCookie: env.ERICORE_SECURE_COOKIE === 'true',
    liveSubmissionEnabled: false,
  });
}

export function redactSecrets(value) {
  return String(value).replace(/(authorization\s*[:=]\s*bearer\s+)[^\s,;]+/ig, '$1[REDACTED]')
    .replace(/(DELPHI_API_ACCESS_KEY\s*[=:]\s*)[^\s,;]+/ig, '$1[REDACTED]');
}
