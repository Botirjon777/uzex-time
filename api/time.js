/**
 * Vercel Serverless Function: /api/time
 * Free tier compatible, zero-config, proxies time.uzex.uz with CORS enabled.
 */
module.exports = async (req, res) => {
  // CORS & Anti-Caching headers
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

  const t0 = Date.now();
  try {
    const uzexUrl = 'https://time.uzex.uz/Home/Index?_=' + Date.now();
    const resp = await fetch(uzexUrl, {
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      cache: 'no-store'
    });

    const data = await resp.text();
    const t1 = Date.now();
    const serverTimestamp = parseFloat(data.trim());

    if (isNaN(serverTimestamp) || serverTimestamp < 1600000000000) {
      res.statusCode = 502;
      return res.json({
        success: false,
        error: 'Invalid response from UzEx: ' + data.slice(0, 40)
      });
    }

    res.statusCode = 200;
    return res.json({
      success: true,
      serverTimestamp: serverTimestamp,
      rtt: t1 - t0,
      localTimestamp: t1
    });
  } catch (err) {
    res.statusCode = 500;
    return res.json({
      success: false,
      error: err.message
    });
  }
};
