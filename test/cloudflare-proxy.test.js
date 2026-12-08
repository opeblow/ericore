import test from 'node:test';
import assert from 'node:assert/strict';
import { proxyToApi } from '../functions/_shared/proxy.js';

test('Pages proxy forwards same-origin path, cookies, and origin to HTTPS API', async () => {
  let forwarded;
  const request = new Request('https://ericore.pages.dev/api/session?check=1', {
    headers: { cookie: 'ericore_session=opaque', origin: 'https://ericore.pages.dev', connection: 'keep-alive' },
  });
  const response = await proxyToApi(request, { ERICORE_API_ORIGIN: 'https://ericore-api.example.net' }, async req => {
    forwarded = req;
    return Response.json({ needsSetup: true }, { headers: { 'set-cookie': 'ericore_csrf=token; Secure; SameSite=Strict' } });
  });

  assert.equal(forwarded.url, 'https://ericore-api.example.net/api/session?check=1');
  assert.equal(forwarded.headers.get('cookie'), 'ericore_session=opaque');
  assert.equal(forwarded.headers.get('origin'), 'https://ericore.pages.dev');
  assert.equal(forwarded.headers.get('connection'), null);
  assert.deepEqual(await response.json(), { needsSetup: true });
  assert.match(response.headers.get('set-cookie'), /Secure; SameSite=Strict/);
});

test('Pages proxy fails closed for missing or unsafe API origins', async () => {
  let fetched = false;
  const request = new Request('https://ericore.pages.dev/api/session');
  for (const env of [{}, { ERICORE_API_ORIGIN: 'http://api.example.net' }, { ERICORE_API_ORIGIN: 'https://user:pass@api.example.net' }]) {
    const response = await proxyToApi(request, env, async () => { fetched = true; return new Response(); });
    assert.equal(response.status, 503);
  }
  assert.equal(fetched, false);
});
