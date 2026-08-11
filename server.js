/**
 * UZEX Time Sync Server
 * Ishga tushirish uchun: node server.js
 * Brauzerda ochish: http://localhost:3000/vaqt_doirasi.html
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // API endpoint for UzEx time sync
  if (req.url.startsWith('/api/time')) {
    const t0 = Date.now();
    try {
      const resp = await fetch('https://time.uzex.uz/Home/Index', {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json, text/javascript, */*; q=0.01',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        }
      });
      const data = await resp.text();
      const t1 = Date.now();
      const serverTimestamp = parseFloat(data.trim());

      if (isNaN(serverTimestamp)) {
        throw new Error('Invalid timestamp received from UzEx: ' + data.slice(0, 50));
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        serverTimestamp: serverTimestamp,
        rtt: t1 - t0,
        localTimestamp: t1
      }));
    } catch (err) {
      console.error('[UZEX Sync Error]:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: err.message }));
    }
    return;
  }

  // Static file serving
  let reqPath = req.url.split('?')[0];
  if (reqPath === '/' || reqPath === '') {
    reqPath = '/vaqt_doirasi.html';
  }

  let filePath = path.join(__dirname, reqPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(__dirname, 'src', reqPath);
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Topilmadi: ' + reqPath);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log('==================================================');
  console.log('🚀 UZEX Vaqt Sinxronizatori Serveri Ishga Tushdi!');
  console.log(`🔗 Brauzerda oching: http://localhost:${PORT}/vaqt_doirasi.html`);
  console.log('==================================================');
});
