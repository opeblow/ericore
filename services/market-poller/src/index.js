const FEED_URL = 'https://competition.delphi.fyi/markets.json';
export const stage = Object.freeze({ name: 'market-poller', consumes: ['poll_schedule', 'cache_validators'], produces: ['market_snapshot', 'market_diff'], implementation: 'partial' });

export async function fetchMarketSnapshot({ etag, lastModified, timeoutMs = 12_000 } = {}) {
  const headers = { accept: 'application/json', 'user-agent': 'EriCore-Evidence-Miner/0.1 (+market poller)' };
  if (etag) headers['if-none-match'] = etag;
  if (lastModified) headers['if-modified-since'] = lastModified;
  const response = await fetch(FEED_URL, { headers, redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
  if (response.status === 304) return { unchanged: true, etag: response.headers.get('etag') || etag, lastModified: response.headers.get('last-modified') || lastModified };
  if (!response.ok) throw new Error(`Market feed returned HTTP ${response.status}`);
  const body = await response.text();
  if (Buffer.byteLength(body) > 10_000_000) throw new Error('Market feed exceeded 10 MB');
  let markets;
  try { markets = JSON.parse(body); } catch { throw new Error('Market feed returned invalid JSON'); }
  if (!Array.isArray(markets)) throw new Error('Market feed schema changed: expected an array');
  return { unchanged: false, body, markets, etag: response.headers.get('etag'), lastModified: response.headers.get('last-modified') };
}

export function sanitizeMarket(record) {
  if (!record || !/^0x[a-f\d]{40}$/i.test(record.address || '') || typeof record.question !== 'string') return null;
  const { odds, ...safe } = record;
  return safe;
}
