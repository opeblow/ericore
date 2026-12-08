const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
  'content-encoding'
]);

const json = (res, status, value) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(value));
};

const originFromEnv = () => {
  const raw = process.env.ERICORE_API_ORIGIN || '';
  let origin;
  try {
    origin = new URL(raw);
  } catch {
    throw new Error('ERICORE_API_ORIGIN is not configured');
  }
  const loopbackHttp = origin.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname);
  if (origin.protocol !== 'https:' && !loopbackHttp) throw new Error('ERICORE_API_ORIGIN must be an HTTPS origin');
  if (origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('ERICORE_API_ORIGIN must be an origin without credentials, path, query, or fragment');
  }
  return origin;
};

const requestBody = async req => {
  if (req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return req.body;
    return JSON.stringify(req.body);
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return chunks.length ? Buffer.concat(chunks) : undefined;
};

module.exports = async function handler(req, res) {
  let origin;
  try {
    origin = originFromEnv();
  } catch (error) {
    return json(res, 503, { error: error.message });
  }

  const prefix = String(Array.isArray(req.query?.prefix) ? req.query.prefix[0] : req.query?.prefix || 'api');
  const suffix = String(Array.isArray(req.query?.path) ? req.query.path[0] : req.query?.path || '');
  if (!['api', 'health'].includes(prefix) || suffix.includes('..')) {
    return json(res, 400, { error: 'Invalid proxy path' });
  }
  if (prefix === 'api' && suffix === 'stream') {
    return json(res, 501, { error: 'Streaming is not supported through this proxy; use polling' });
  }

  const incoming = new URL(req.url, 'http://vercel.local');
  incoming.searchParams.delete('prefix');
  incoming.searchParams.delete('path');
  const path = `/${prefix}${suffix ? `/${suffix.replace(/^\/+/, '')}` : ''}`;
  const upstreamUrl = new URL(path + incoming.search, origin);
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined || HOP_BY_HOP.has(name.toLowerCase())) continue;
    if (Array.isArray(value)) for (const item of value) headers.append(name, item);
    else headers.set(name, value);
  }
  headers.delete('accept-encoding');
  headers.set('origin', origin.origin);
  headers.set('user-agent', req.headers['user-agent'] || 'EriCoreVercelProxy/0.1');

  let body;
  if (!['GET', 'HEAD'].includes(req.method)) {
    try {
      body = await requestBody(req);
    } catch {
      return json(res, 400, { error: 'Could not read request body' });
    }
  }

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(25_000)
    });
  } catch {
    return json(res, 502, { error: 'Evidence API is unavailable' });
  }

  res.statusCode = upstream.status;
  for (const [name, value] of upstream.headers) {
    const lower = name.toLowerCase();
    if (HOP_BY_HOP.has(lower) || lower === 'set-cookie') continue;
    res.setHeader(name, value);
  }
  const cookies = upstream.headers.getSetCookie?.() || [];
  const singleCookie = upstream.headers.get('set-cookie');
  if (cookies.length) res.setHeader('set-cookie', cookies);
  else if (singleCookie) res.setHeader('set-cookie', singleCookie);
  res.end(Buffer.from(await upstream.arrayBuffer()));
};
