import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const proxy = require('../apps/command-center/web/api/proxy.js');

const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));

test('Vercel proxy preserves API paths, cookies, and rewritten origin', async () => {
  const seen = [];
  const target = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    seen.push({ method: req.method, url: req.url, origin: req.headers.origin, cookie: req.headers.cookie, body: Buffer.concat(chunks).toString('utf8') });
    if (req.url === '/health/ready') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ status: 'ready' }));
      return;
    }
    if (req.url === '/api/session') {
      res.writeHead(200, { 'content-type': 'application/json', 'set-cookie': ['ericore_session=abc; HttpOnly; Path=/', 'ericore_csrf=def; Path=/'] });
      res.end(JSON.stringify({ needsSetup: true }));
      return;
    }
    if (req.url === '/api/setup' && req.method === 'POST') {
      res.writeHead(201, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ created: true }));
      return;
    }
    res.writeHead(404);
    res.end();
  });
  const targetPort = await listen(target);
  const targetOrigin = `http://127.0.0.1:${targetPort}`;
  process.env.ERICORE_API_ORIGIN = targetOrigin;
  const gateway = createServer((req, res) => {
    const url = new URL(req.url, 'http://proxy.local');
    req.query = { prefix: url.searchParams.get('prefix'), path: url.searchParams.get('path') };
    proxy(req, res);
  });
  const proxyPort = await listen(gateway);
  try {
    let response = await fetch(`http://127.0.0.1:${proxyPort}/api/proxy?prefix=api&path=session`, { headers: { cookie: 'ericore_session=old' } });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { needsSetup: true });
    assert.equal(response.headers.getSetCookie().length, 2);

    response = await fetch(`http://127.0.0.1:${proxyPort}/api/proxy?prefix=api&path=setup`, {
      method: 'POST',
      headers: { origin: `http://127.0.0.1:${proxyPort}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'proxy@example.com' })
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { created: true });

    response = await fetch(`http://127.0.0.1:${proxyPort}/api/proxy?prefix=health&path=ready`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ready' });

    response = await fetch(`http://127.0.0.1:${proxyPort}/api/proxy?prefix=api&path=stream`);
    assert.equal(response.status, 501);

    const session = seen.find(item => item.url === '/api/session');
    assert.equal(session.cookie, 'ericore_session=old');
    const setup = seen.find(item => item.url === '/api/setup');
    assert.equal(setup.origin, targetOrigin);
    assert.equal(setup.body, JSON.stringify({ email: 'proxy@example.com' }));
  } finally {
    delete process.env.ERICORE_API_ORIGIN;
    await new Promise(resolve => gateway.close(resolve));
    await new Promise(resolve => target.close(resolve));
  }
});
