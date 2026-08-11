/**
 * Local dev server: serves index.html and runs the exact same /api/time
 * handler that Vercel deploys, so local behaviour matches production.
 *
 *   node server.js        ->  http://localhost:3000
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const timeHandler = require('./api/time.js');

const PORT = process.env.PORT || 3000;
// Same static root Vercel serves (outputDirectory in vercel.json).
const ROOT = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/time') {
    // Minimal shim for the Vercel response helpers the handler uses.
    res.json = (obj) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(obj));
    };
    return timeHandler(req, res);
  }

  const rel = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.join(ROOT, path.normalize(rel).replace(/^([/\\])+/, ''));

  if (!file.startsWith(ROOT)) {
    res.statusCode = 403;
    return res.end('Forbidden');
  }

  fs.readFile(file, (err, buf) => {
    if (err) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(buf);
  });
});

server.listen(PORT, () => {
  console.log('uzex-time -> http://localhost:' + PORT);
});
