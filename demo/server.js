// Live demo server — Arena preview ke liye.
// Chalane ka tariqa: node server.js   (default port 8080)
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  let p;
  try {
    p = decodeURIComponent(req.url.split('?')[0]);
  } catch (e) {
    res.writeHead(400);
    return res.end('Bad request');
  }
  if (p === '/') p = '/index.html';

  if (p === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: true, service: 'image-pdf-demo' }));
  }

  // Server-sent events: page khuli hui rehte huye preview ko "jaag" rakhta hai
  if (p === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('data: {"ok":true}\n\n');
    const timer = setInterval(() => {
      try { res.write('data: {"ok":true}\n\n'); } catch (e) { /* ignore */ }
    }, 12000);
    req.on('close', () => clearInterval(timer));
    return; // connection khuli rehti hai
  }

  const safe = path.normalize(p).replace(/^(\.\.[/\\])+/, '');
  const file = path.join(ROOT, safe);
  if (!file.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found: ' + p);
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, HOST, () => {
  console.log('Demo server chal raha hai: http://' + HOST + ':' + PORT);
});

// Keep-alive: preview/sandbox ko "asleep" hone se bachane ke liye
// har 15 second me khud ko chhota sa request bhejta hai.
setInterval(() => {
  const req = http.get({ host: '127.0.0.1', port: PORT, path: '/health' }, (r) => r.resume());
  req.on('error', () => { /* ignore */ });
}, 15000);
