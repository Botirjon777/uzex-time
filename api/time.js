/**
 * Vercel Serverless Function: /api/time
 *
 * Proxies a time source and reports its own internal timing so the browser can
 * subtract this function's processing time from the round trip instead of
 * assuming a symmetric network.
 *
 * Client-side estimate of server time at the moment the response arrives:
 *
 *   netRtt      = clientRtt - handlerMs                (pure network time)
 *   serverAtRecv = serverTimestamp + innerRtt / 2      -> time at proxy receipt
 *                + postFetchMs                         -> ... at proxy send
 *                + netRtt / 2                          -> ... at client receipt
 *
 * Everything is milliseconds.
 *
 * UPSTREAM
 * --------
 * Defaults to UzEx. Override with the TIME_UPSTREAM env var to sync against a
 * different clock - in particular the auction server itself on a venue LAN,
 * which is the only clock that actually decides whether a bid is on time:
 *
 *   TIME_UPSTREAM=http://10.0.0.5/ node server.js          (bash)
 *   $env:TIME_UPSTREAM='http://10.0.0.5/'; node server.js  (PowerShell)
 *
 * Any HTTP server works. If the body is not an epoch-millisecond number we fall
 * back to the response's `Date` header, which every HTTP server sends. That is
 * only second-resolution, so we flag it with `resolution: 1000` and the client
 * switches to edge detection (watching for the instant the second ticks over)
 * to recover sub-second accuracy from it.
 */
const UZEX_URL = process.env.TIME_UPSTREAM || 'https://time.uzex.uz/Home/Index';
const UPSTREAM_TIMEOUT_MS = 2500;

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const enter = performance.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const sep = UZEX_URL.indexOf('?') === -1 ? '?_=' : '&_=';
    const t0 = performance.now();
    const resp = await fetch(UZEX_URL + sep + Date.now(), {
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await resp.text();
    const t1 = performance.now();

    // Preferred: the body is a bare epoch-millisecond number (UzEx does this).
    let serverTimestamp = parseFloat(String(body).trim());
    let resolution = 1;
    let source = 'body';

    if (!isFinite(serverTimestamp) || serverTimestamp < 1.6e12 || serverTimestamp > 4e12) {
      // Fallback: the HTTP Date header. Second-resolution, but universal - it
      // lets us lock onto any server on the LAN, including the auction host.
      const dateHeader = resp.headers.get('date');
      const parsed = dateHeader ? Date.parse(dateHeader) : NaN;

      if (!isFinite(parsed)) {
        res.statusCode = 502;
        return res.json({
          success: false,
          error: 'Upstream gave neither an epoch body nor a Date header: ' + String(body).slice(0, 40)
        });
      }
      serverTimestamp = parsed;
      resolution = 1000;
      source = 'date-header';
    }

    res.statusCode = 200;
    return res.json({
      success: true,
      serverTimestamp: serverTimestamp,
      resolution: resolution,             // 1 = exact ms, 1000 = truncated to the second
      source: source,
      upstream: UZEX_URL,
      innerRtt: round3(t1 - t0),          // proxy -> upstream -> proxy
      postFetchMs: round3(performance.now() - t1),
      handlerMs: round3(performance.now() - enter),
      // kept for older clients
      rtt: Math.round(t1 - t0),
      localTimestamp: Date.now()
    });
  } catch (err) {
    res.statusCode = err.name === 'AbortError' ? 504 : 500;
    return res.json({
      success: false,
      error: err.name === 'AbortError' ? 'Upstream timeout' : err.message
    });
  } finally {
    clearTimeout(timeout);
  }
};

function round3(n) {
  return Math.round(n * 1000) / 1000;
}
