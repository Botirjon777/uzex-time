/**
 * Vercel Serverless Function: /api/time
 *
 * Proxies https://time.uzex.uz/Home/Index (plain epoch-milliseconds body) and
 * reports its own internal timing so the browser can subtract this function's
 * processing time from the round trip instead of assuming a symmetric network.
 *
 * Client-side estimate of UzEx time at the moment the response arrives:
 *
 *   netRtt      = clientRtt - handlerMs                (pure network time)
 *   serverAtRecv = serverTimestamp + innerRtt / 2      -> uzex time at proxy receipt
 *                + postFetchMs                         -> ... at proxy send
 *                + netRtt / 2                          -> ... at client receipt
 *
 * Everything is milliseconds.
 */
const UZEX_URL = 'https://time.uzex.uz/Home/Index';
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
    const t0 = performance.now();
    const resp = await fetch(UZEX_URL + '?_=' + Date.now(), {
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

    const serverTimestamp = parseFloat(String(body).trim());
    if (!isFinite(serverTimestamp) || serverTimestamp < 1.6e12 || serverTimestamp > 4e12) {
      res.statusCode = 502;
      return res.json({
        success: false,
        error: 'Invalid response from UzEx: ' + String(body).slice(0, 40)
      });
    }

    res.statusCode = 200;
    return res.json({
      success: true,
      serverTimestamp: serverTimestamp,
      innerRtt: round3(t1 - t0),          // proxy -> uzex -> proxy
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
      error: err.name === 'AbortError' ? 'UzEx timeout' : err.message
    });
  } finally {
    clearTimeout(timeout);
  }
};

function round3(n) {
  return Math.round(n * 1000) / 1000;
}
