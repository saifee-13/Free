// PDF Finder API — kisi bhi webpage se PDF links nikal kar JSON deta hai.
// Chalane ka tariqa:  node server.js     (default port 3000)
// Request:            GET /pdfs?url=https://example.com/page
//
// Ye API extension ka companion hai: jahan browser/CORS ki waja se direct
// PDF nahi mil raha, wahan server side se page fetch kar ke PDFs nikal sakte hain.

'use strict';

const http = require('http');
const https = require('https');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PDF_RE = /\.pdf(\?|#|$)/i;
const MAX_HTML = 5 * 1024 * 1024; // 5 MB

function fetchPage(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    let u;
    try {
      u = new URL(url);
    } catch (e) {
      return reject(new Error('Invalid URL'));
    }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return reject(new Error('Sirf http/https URLs supported hain'));
    }

    const lib = u.protocol === 'http:' ? http : https;
    // Sandbox/egress proxy apna TLS certificate use karta hai; us environment
    // me API_INSECURE_TLS=1 set kar ke verification band kiya ja sakta hai.
    const tlsOpts = process.env.API_INSECURE_TLS === '1' ? { rejectUnauthorized: false } : {};
    const req = lib.get(
      u,
      {
        headers: {
          'User-Agent': 'pdf-finder-api/1.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        timeout: 15000,
        ...tlsOpts,
      },
      (res) => {
        const code = res.statusCode || 0;
        if (code >= 300 && code < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) return reject(new Error('Too many redirects'));
          const next = new URL(res.headers.location, u).href;
          return fetchPage(next, redirectsLeft - 1).then(resolve, reject);
        }
        if (code !== 200) {
          res.resume();
          return reject(new Error('HTTP ' + code));
        }
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          data += chunk;
          if (data.length > MAX_HTML) req.destroy(new Error('HTML bohat bara hai'));
        });
        res.on('end', () => resolve(data));
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Request timeout')));
  });
}

function filenameFromUrl(url) {
  try {
    const u = new URL(url);
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (last) return last;
  } catch (e) { /* ignore */ }
  return 'file.pdf';
}

function extractPdfs(html, baseUrl) {
  const results = [];
  const seen = new Set();

  const attrs = ['href', 'src', 'data'];
  attrs.forEach((attr) => {
    const re = new RegExp(
      attr + '\\s*=\\s*["\']([^"\']+\\.pdf(?:[?#][^"\']*)?)["\']',
      'gi'
    );
    let m;
    while ((m = re.exec(html)) !== null) {
      let abs;
      try {
        abs = new URL(m[1], baseUrl).href;
      } catch (e) {
        continue;
      }
      if (!PDF_RE.test(abs) || seen.has(abs)) continue;
      seen.add(abs);

      // As pasandagi (context) se andaza lagayein ke link "hidden" hai ya nahi
      const start = Math.max(0, m.index - 300);
      const chunk = html.slice(start, m.index + m[0].length + 300).toLowerCase();
      const hidden = /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0|\bhidden\b/.test(chunk);

      results.push({ url: abs, filename: filenameFromUrl(abs), hidden });
    }
  });

  return results;
}

const server = http.createServer(async (req, res) => {
  let u;
  try {
    u = new URL(req.url, 'http://localhost');
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: false, error: 'Bad request' }));
  }

  if (u.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ ok: true, service: 'pdf-finder-api' }));
  }

  if (u.pathname === '/pdfs') {
    const target = u.searchParams.get('url');
    if (!target) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: 'url query parameter chahiye' }));
    }
    try {
      const html = await fetchPage(target);
      const pdfs = extractPdfs(html, target);
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      return res.end(JSON.stringify({ ok: true, url: target, count: pdfs.length, pdfs }));
    } catch (e) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false, error: String((e && e.message) || e) }));
    }
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: false, error: 'Not found' }));
});

server.listen(PORT, HOST, () => {
  console.log('PDF Finder API chal raha hai: http://' + HOST + ':' + PORT);
  console.log('Test: curl "http://localhost:' + PORT + '/pdfs?url=https://example.com"');
});

// Keep-alive: preview/sandbox ko "asleep" hone se bachane ke liye
setInterval(() => {
  const req = http.get({ host: '127.0.0.1', port: PORT, path: '/health' }, (r) => r.resume());
  req.on('error', () => { /* ignore */ });
}, 15000);
