const positiveInteger = (value, fallback, name) => {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`${name} must be a positive integer`);
  return n;
};

const placeholderSecret = value => !value || value.length < 32 || /change[-_ ]?me|replace[-_ ]?me|example/i.test(value);

export function loadConfig(env = process.env) {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 22) throw new Error('EriCore requires Node.js 22 or newer');
  const production = env.NODE_ENV === 'production';
  const host = env.HOST || '127.0.0.1';
  const port = positiveInteger(env.PORT, 3000, 'PORT');
  const loopback = ['127.0.0.1', '::1', 'localhost'].includes(host);
  if (!loopback && !(production && host === '0.0.0.0') && env.ERICORE_ALLOW_NETWORK_BIND !== 'true') {
    throw new Error('Network binding requires ERICORE_ALLOW_NETWORK_BIND=true');
  }
  if (production && (placeholderSecret(env.SESSION_SECRET) || placeholderSecret(env.CSRF_SECRET))) {
    throw new Error('Production requires SESSION_SECRET and CSRF_SECRET with at least 32 non-placeholder characters');
  }
  if (production && env.LIVE_SUBMIT_ENABLED === 'true') {
    throw new Error('LIVE_SUBMIT_ENABLED cannot be enabled; live Delphi submission is not implemented');
  }
  if (production && env.SUPERVISED_LIVE === 'true') {
    throw new Error('SUPERVISED_LIVE cannot be enabled; this deployment is a dry-run workbench');
  }
  if (production && env.DRY_RUN !== 'true') {
    throw new Error('Production requires DRY_RUN=true');
  }
  let appUrl;
  try {
    appUrl = new URL(env.APP_URL || `http://${loopback ? host : '127.0.0.1'}:${port}`);
  } catch {
    throw new Error('APP_URL must be a valid absolute URL');
  }
  if (!['http:', 'https:'].includes(appUrl.protocol) || appUrl.username || appUrl.password || appUrl.pathname !== '/' || appUrl.search || appUrl.hash) {
    throw new Error('APP_URL must be an origin URL without credentials, path, query, or fragment');
  }
  const appUrlLabels=appUrl.hostname.split('.');
  if (production && (appUrl.protocol !== 'https:' || ['localhost','127.0.0.1','::1'].includes(appUrl.hostname) || appUrlLabels.includes('example') || appUrlLabels.includes('yourdomain') || appUrlLabels.includes('your-domain') || appUrl.hostname.endsWith('.invalid') || appUrl.hostname === 'example.com' || appUrl.hostname.startsWith('your-real-domain'))) {
    throw new Error('Production APP_URL must be the real public HTTPS origin');
  }
  return Object.freeze({
    host,
    port,
    appUrl: appUrl.origin,
    databasePath: env.DATABASE_PATH || env.ERICORE_DB_PATH || './data/ericore.sqlite',
    secureCookie: production || appUrl.protocol === 'https:' || env.ERICORE_SECURE_COOKIE === 'true',
    sessionSecret: env.SESSION_SECRET || null,
    csrfSecret: env.CSRF_SECRET || null,
    liveSubmissionEnabled: false,
  });
}

export const config = loadConfig();

export function redactSecrets(value) {
  return String(value).replace(/(authorization\s*[:=]\s*bearer\s+)[^\s,;]+/ig, '$1[REDACTED]')
    .replace(/(DELPHI_API_ACCESS_KEY\s*[=:]\s*)[^\s,;]+/ig, '$1[REDACTED]');
}
