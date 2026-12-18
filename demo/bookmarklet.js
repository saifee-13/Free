// Image & PDF Downloader — bookmarklet / demo core (koi chrome API nahi, plain JS)
// Kisi bhi webpage par inject ho kar chalta hai: images + hidden PDFs dhoondhta hai
// aur download panel khata hai.
(function () {
  'use strict';

  var IMAGE_RE = /\.(png|jpe?g|gif|webp|bmp|avif|svg|ico)(\?|#|$)/i;
  var PDF_RE = /\.pdf(\?|#|$)/i;

  // ---------- styles ----------
  var CSS = [
    '.icd-panel{position:fixed;right:16px;bottom:16px;width:340px;max-height:72vh;background:#fff;',
    'border:1px solid #ddd;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.25);',
    'z-index:2147483647;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;',
    'font-size:13px;display:flex;flex-direction:column;overflow:hidden;}',
    '.icd-head{display:flex;gap:4px;padding:6px;border-bottom:1px solid #eee;}',
    '.icd-head button{flex:1;padding:6px 4px;border:1px solid #ddd;background:#f7f7f7;border-radius:5px;cursor:pointer;font-size:12px;}',
    '.icd-head button.active{background:#1a73e8;color:#fff;border-color:#1a73e8;}',
    '.icd-close{flex:0 0 auto !important;width:32px;}',
    '.icd-actions{padding:6px;border-bottom:1px solid #eee;}',
    '.icd-all{width:100%;padding:6px;border:1px solid #1a73e8;background:#1a73e8;color:#fff;border-radius:5px;cursor:pointer;}',
    '.icd-list{max-height:40vh;overflow-y:auto;padding:4px 6px;}',
    '.icd-row{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid #f4f4f4;}',
    '.icd-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;}',
    '.icd-dl{flex:0 0 auto;padding:3px 7px;font-size:11px;border:1px solid #1a73e8;background:#fff;color:#1a73e8;border-radius:4px;cursor:pointer;}',
    '.icd-dl:hover{background:#1a73e8;color:#fff;}',
    '.icd-empty{padding:10px;color:#888;text-align:center;font-size:12px;}',
  ].join('\n');

  function injectStyle() {
    if (document.getElementById('icd-style')) return;
    var s = document.createElement('style');
    s.id = 'icd-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  // ---------- helpers ----------
  function isHidden(el) {
    if (!el) return true;
    if (el.hidden) return true;
    var cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return true;
    if (parseFloat(cs.opacity || '1') === 0) return true;
    var r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return true;
    if (r.left < -1000 || r.top < -1000 || r.right < -1000 || r.bottom < -1000) return true;
    return false;
  }

  function filenameFromUrl(url, ext) {
    try {
      var u = new URL(url);
      var last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
      if (last && /\.[a-z0-9]{2,5}$/i.test(last)) return last;
      if (last) return last + '.' + (ext || 'jpg');
    } catch (e) { /* ignore */ }
    return 'file-' + Date.now();
  }

  function parseSrcset(srcset) {
    if (!srcset) return null;
    var list = String(srcset).split(',').map(function (part) {
      var bits = part.trim().split(/\s+/);
      var url = bits[0], w = 0;
      if (bits[1]) {
        var m = bits[1].match(/^(\d+)w$/);
        if (m) w = parseInt(m[1], 10);
        else {
          var x = bits[1].match(/^(\d+(?:\.\d+)?)x$/);
          if (x) w = Math.round(parseFloat(x[1]) * 1000);
        }
      }
      return { url: url, w: w };
    }).filter(function (c) { return c.url; });
    if (!list.length) return null;
    list.sort(function (a, b) { return b.w - a.w; });
    return list[0].url;
  }

  function resolveImg(img) {
    try {
      var s = parseSrcset(img.srcset || img.getAttribute('srcset'));
      if (s) return new URL(s, document.baseURI).href;
      var d = img.currentSrc || img.src;
      if (d) return new URL(d, document.baseURI).href;
      var a = img.closest('a');
      if (a && a.href && IMAGE_RE.test(a.href)) return new URL(a.href, document.baseURI).href;
      var attrs = ['data-src', 'data-original', 'data-large-image', 'data-full', 'data-zoom-image', 'data-hi-res-src', 'data-url'];
      for (var i = 0; i < attrs.length; i++) {
        var v = img.getAttribute(attrs[i]);
        if (v) return new URL(v, document.baseURI).href;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function findImages() {
    var out = [], seen = {};
    document.querySelectorAll('img').forEach(function (img) {
      var url = resolveImg(img);
      if (!url || seen[url]) return;
      seen[url] = true;
      var r = img.getBoundingClientRect();
      out.push({
        url: url,
        filename: filenameFromUrl(url),
        w: Math.round(r.width),
        h: Math.round(r.height),
        hidden: isHidden(img),
      });
    });
    return out;
  }

  function looksPdf(u) { return PDF_RE.test(u) || /application\/pdf/i.test(u); }

  function findPdfs() {
    var out = [], seen = {};
    function add(raw, el, kind) {
      if (!raw) return;
      var url;
      try { url = new URL(raw, document.baseURI).href; } catch (e) { return; }
      if (!looksPdf(url) || seen[url]) return;
      seen[url] = true;
      out.push({ url: url, filename: filenameFromUrl(url, 'pdf'), hidden: isHidden(el), kind: kind });
    }
    document.querySelectorAll('a[href]').forEach(function (a) { add(a.href, a, 'link'); });
    document.querySelectorAll('area[href]').forEach(function (a) { add(a.href, a, 'link'); });
    document.querySelectorAll('embed[src]').forEach(function (e) { add(e.src, e, 'embed'); });
    document.querySelectorAll('iframe[src]').forEach(function (e) { add(e.src, e, 'iframe'); });
    document.querySelectorAll('object[data]').forEach(function (e) { add(e.getAttribute('data'), e, 'object'); });
    document.querySelectorAll('link[href]').forEach(function (l) { add(l.href, l, 'link'); });
    try {
      var html = document.documentElement ? document.documentElement.outerHTML : '';
      var re = /(?:href|src|data)\s*=\s*["']([^"']+\.pdf(?:[?#][^"']*)?)["']/gi, m;
      while ((m = re.exec(html)) !== null) add(m[1], null, 'source');
    } catch (e) { /* ignore */ }
    return out;
  }

  function download(url, name) {
    var a = document.createElement('a');
    a.href = url;
    a.download = name || '';
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 1000);
  }

  // ---------- panel ----------
  var panel = null, tab = 'images';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function render() {
    if (!panel) return;
    var imgs = findImages(), pdfs = findPdfs();
    panel.__imgs = imgs;
    panel.__pdfs = pdfs;
    var list = panel.querySelector('.icd-list');
    var empty = panel.querySelector('.icd-empty');
    var data = tab === 'images' ? imgs : pdfs;
    list.innerHTML = '';
    if (!data.length) {
      empty.style.display = '';
      empty.textContent = tab === 'images' ? 'Koi image nahi mili.' : 'Koi PDF nahi mili.';
    } else {
      empty.style.display = 'none';
      data.forEach(function (it) {
        var row = el('div', 'icd-row');
        var name = el('div', 'icd-name', it.filename + (it.hidden ? '  (hidden)' : ''));
        name.title = it.url;
        var btn = el('button', 'icd-dl', 'Download');
        btn.addEventListener('click', function () { download(it.url, it.filename); });
        row.appendChild(name);
        row.appendChild(btn);
        list.appendChild(row);
      });
    }
    panel.querySelector('.icd-img-count').textContent = imgs.length;
    panel.querySelector('.icd-pdf-count').textContent = pdfs.length;
    panel.querySelector('.icd-tab-images').classList.toggle('active', tab === 'images');
    panel.querySelector('.icd-tab-pdfs').classList.toggle('active', tab === 'pdfs');
  }

  function openPanel() {
    injectStyle();
    if (panel) { render(); panel.style.display = 'flex'; return; }

    panel = el('div', 'icd-panel');
    panel.innerHTML =
      '<div class="icd-head">' +
        '<button class="icd-tab-images active">🖼️ Images <span class="icd-img-count">0</span></button>' +
        '<button class="icd-tab-pdfs">📄 PDFs <span class="icd-pdf-count">0</span></button>' +
        '<button class="icd-close">✕</button>' +
      '</div>' +
      '<div class="icd-actions"><button class="icd-all">Sab download</button></div>' +
      '<div class="icd-list"></div>' +
      '<div class="icd-empty">Kuch nahi mila.</div>';
    document.body.appendChild(panel);

    panel.querySelector('.icd-close').addEventListener('click', function () { panel.style.display = 'none'; });
    panel.querySelector('.icd-tab-images').addEventListener('click', function () { tab = 'images'; render(); });
    panel.querySelector('.icd-tab-pdfs').addEventListener('click', function () { tab = 'pdfs'; render(); });
    panel.querySelector('.icd-all').addEventListener('click', function () {
      var data = tab === 'images' ? panel.__imgs : panel.__pdfs;
      data.forEach(function (it) { download(it.url, it.filename); });
    });
    render();
  }

  window.ICDBookmarklet = { open: openPanel, findImages: findImages, findPdfs: findPdfs, download: download };

  if (!window.__ICD_NO_AUTO__) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', openPanel);
    else openPanel();
  }
})();
