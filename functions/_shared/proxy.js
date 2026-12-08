const HOP_BY_HOP_HEADERS = [
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailers', 'transfer-encoding', 'upgrade', 'host', 'content-length',
];

export async function proxyToApi(request, env, fetcher = fetch) {
  let apiOrigin;
  try {
    apiOrigin = new URL(env.ERICORE_API_ORIGIN || '');
  } catch {
    return Response.json({ error: 'API origin is not configured' }, { status: 503 });
  }
  if (apiOrigin.protocol !== 'https:' || apiOrigin.username || apiOrigin.password || apiOrigin.pathname !== '/' || apiOrigin.search || apiOrigin.hash) {
    return Response.json({ error: 'API origin must be an HTTPS origin' }, { status: 503 });
  }

  const incoming = new URL(request.url);
  const upstream = new URL(incoming.pathname + incoming.search, apiOrigin);
  const headers = new Headers(request.headers);
  for (const name of HOP_BY_HOP_HEADERS) headers.delete(name);

  const init = { method: request.method, headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(request.method)) init.body = request.body;
  return fetcher(new Request(upstream, { ...init, duplex: 'half' }));
}
