// Image & PDF Click Downloader — content script
// Har webpage par chalta hai:
//   1) image par click = download, aur hover par download button
//   2) page par chhupe (hidden) ya visible PDF files dhoondhna
//   3) page par mojood images ki list
'use strict';

(function () {
  const DEFAULTS = { clickDownload: true, hoverButton: true };
  let settings = { ...DEFAULTS };
  const MIN_SIZE = 16;
  const IMAGE_RE = /\.(png|jpe?g|gif|webp|bmp|avif|svg|ico)(\?|#|$)/i;

  // ---------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------
  chrome.storage.sync.get(DEFAULTS)
    .then((saved) => { settings = { ...DEFAULTS, ...saved }; })
    .catch(() => {});

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    for (const key of Object.keys(DEFAULTS)) {
      if (key in changes) settings[key] = changes[key].newValue;
    }
    if (!settings.hoverButton) hideButton();
  });

  // ---------------------------------------------------------------
  // Hover download button
  // ---------------------------------------------------------------
  const style = document.createElement('style');
  style.textContent = [
    '.icd-hover-btn{position:fixed;z-index:2147483647;display:none;align-items:center;justify-content:center;',
    'width:30px;height:30px;border-radius:6px;background:rgba(20,20,20,.72);color:#fff;font-size:16px;',
    'line-height:1;cursor:pointer;box-shadow:0 1px 5px rgba(0,0,0,.45);user-select:none;font-family:Arial,sans-serif;}',
    '.icd-hover-btn:hover{background:rgba(20,20,20,.92);}',
  ].join('');
  (document.head || document.documentElement).appendChild(style);

  let hoverBtn = null;
  let hoverImg = null;

  function ensureButton() {
    if (hoverBtn) return hoverBtn;
    hoverBtn = document.createElement('div');
    hoverBtn.className = 'icd-hover-btn';
    hoverBtn.setAttribute('role', 'button');
    hoverBtn.title = 'Download image';
    hoverBtn.textContent = '\u2193'; // down arrow
    hoverBtn.addEventListener('mousedown', (e) => e.stopPropagation());
    hoverBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const img = hoverImg;
      hideButton();
      if (img) download(img);
    });
    (document.body || document.documentElement).appendChild(hoverBtn);
    return hoverBtn;
  }

  function showButton(img) {
    if (!settings.hoverButton) return;
    const r = img.getBoundingClientRect();
    if (r.width < MIN_SIZE || r.height < MIN_SIZE) return;
    const btn = ensureButton();
    hoverImg = img;
    const size = 30;
    let left = r.right - size - 6;
    if (left < 4) left = 4;
    let top = r.top + 6;
    if (top < 4) top = 4;
    btn.style.left = left + 'px';
    btn.style.top = top + 'px';
    btn.style.display = 'flex';
  }

  function hideButton() {
    if (hoverBtn) hoverBtn.style.display = 'none';
    hoverImg = null;
  }

  document.addEventListener('mouseover', (e) => {
    if (!settings.hoverButton) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    const img = t.closest('img');
    if (img && img !== hoverImg) showButton(img);
  }, true);

  document.addEventListener('mouseout', (e) => {
    if (!hoverImg) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('img') === hoverImg) hideButton();
  }, true);

  window.addEventListener('scroll', hideButton, { passive: true });
  window.addEventListener('resize', hideButton);

  // ---------------------------------------------------------------
  // Image URL + filename helpers
  // ---------------------------------------------------------------
  function parseSrcset(srcset) {
    if (!srcset) return null;
    const list = String(srcset).split(',').map((part) => {
      const bits = part.trim().split(/\s+/);
      const url = bits[0];
      let w = 0;
      if (bits[1]) {
        const m = bits[1].match(/^(\d+)w$/);
        if (m) {
          w = parseInt(m[1], 10);
        } else {
          const x = bits[1].match(/^(\d+(?:\.\d+)?)x$/);
          if (x) w = Math.round(parseFloat(x[1]) * 1000);
        }
      }
      return { url, w };
    }).filter((c) => c.url);
    if (!list.length) return null;
    list.sort((a, b) => b.w - a.w);
    return list[0].url;
  }

  function resolveImageUrl(img) {
    if (!img) return null;
    try {
      const fromSrcset = parseSrcset(img.srcset || img.getAttribute('srcset'));
      if (fromSrcset) return new URL(fromSrcset, document.baseURI).href;

      const direct = img.currentSrc || img.src;
      if (direct) return new URL(direct, document.baseURI).href;

      const anchor = img.closest('a');
      if (anchor && anchor.href && IMAGE_RE.test(anchor.href)) {
        return new URL(anchor.href, document.baseURI).href;
      }

      for (const attr of [
        'data-src', 'data-original', 'data-large-image', 'data-full',
        'data-zoom-image', 'data-hi-res-src', 'data-url',
      ]) {
        const v = img.getAttribute(attr);
        if (v) return new URL(v, document.baseURI).href;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function filenameFromUrl(url, fallbackExt) {
    if (!url) return 'file';
    if (/^data:/i.test(url)) return 'file-' + Date.now();
    try {
      const u = new URL(url);
      const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
      if (last && /\.[a-z0-9]{2,5}$/i.test(last)) return last;
      if (last) return last + '.' + (fallbackExt || 'jpg');
    } catch (e) { /* ignore */ }
    return 'file-' + Date.now();
  }

  function download(img) {
    const url = resolveImageUrl(img);
    if (!url) return;
    chrome.runtime.sendMessage({
      action: 'download',
      url,
      filename: filenameFromUrl(url),
      pageUrl: location.href,
    });
  }

  // ---------------------------------------------------------------
  // Click on image => download
  // ---------------------------------------------------------------
  document.addEventListener('click', (e) => {
    if (!settings.clickDownload) return;
    if (e.defaultPrevented || e.button !== 0) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('.icd-hover-btn')) return; // hamara button — us par click ko chhodein
    const img = t.closest('img');
    if (!img) return;
    const r = img.getBoundingClientRect();
    if (r.width < MIN_SIZE || r.height < MIN_SIZE) return;
    e.preventDefault();
    e.stopPropagation();
    download(img);
  }, true);

  // ---------------------------------------------------------------
  // Hidden / visible detection
  // ---------------------------------------------------------------
  function isHidden(el) {
    if (!el) return true;
    if (el.hasAttribute && el.hasAttribute('hidden')) return true;
    let cs = null;
    try { cs = window.getComputedStyle(el); } catch (e) { /* ignore */ }
    if (cs) {
      if (cs.display === 'none' || cs.visibility === 'hidden') return true;
      if (parseFloat(cs.opacity || '1') === 0) return true;
    }
    let r = null;
    try { r = el.getBoundingClientRect(); } catch (e) { /* ignore */ }
    if (r) {
      if (r.width === 0 && r.height === 0) return true;
      if (r.left < -1000 || r.top < -1000 || r.right < -1000 || r.bottom < -1000) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------
  // PDF dhoondhna
  // ---------------------------------------------------------------
  function looksLikePdf(url) {
    if (!url) return false;
    return /\.pdf(\?|#|$)/i.test(url) || /application\/pdf/i.test(url);
  }

  function findPdfLinks() {
    const results = [];
    const seen = new Set();

    const add = (rawUrl, el, kind) => {
      if (!rawUrl) return;
      let url;
      try { url = new URL(rawUrl, document.baseURI).href; } catch (e) { return; }
      if (!looksLikePdf(url)) return;
      if (seen.has(url)) return;
      seen.add(url);
      results.push({
        url,
        filename: filenameFromUrl(url, 'pdf'),
        hidden: isHidden(el),
        kind,
      });
    };

    document.querySelectorAll('a[href]').forEach((a) => add(a.href, a, 'link'));
    document.querySelectorAll('a[type]').forEach((a) => {
      if (/pdf/i.test(a.getAttribute('type') || '')) add(a.href, a, 'link');
    });
    document.querySelectorAll('area[href]').forEach((a) => add(a.href, a, 'link'));
    document.querySelectorAll('embed[src]').forEach((e) => add(e.src, e, 'embed'));
    document.querySelectorAll('iframe[src]').forEach((e) => add(e.src, e, 'iframe'));
    document.querySelectorAll('object[data]').forEach((e) => add(e.getAttribute('data'), e, 'object'));
    document.querySelectorAll('link[href]').forEach((l) => add(l.href, l, 'link'));

    // Page ke source me chhupe (hidden) PDF links bhi dhoondhein
    try {
      const html = document.documentElement ? document.documentElement.outerHTML : '';
      const re = /(?:href|src|data)\s*=\s*["']([^"']+\.pdf(?:[?#][^"']*)?)["']/gi;
      let m;
      while ((m = re.exec(html)) !== null) add(m[1], null, 'source');
    } catch (e) { /* ignore */ }

    return results;
  }

  // ---------------------------------------------------------------
  // Images ki list
  // ---------------------------------------------------------------
  function findImages() {
    const results = [];
    const seen = new Set();
    document.querySelectorAll('img').forEach((img) => {
      const url = resolveImageUrl(img);
      if (!url || seen.has(url)) return;
      seen.add(url);
      const r = img.getBoundingClientRect();
      results.push({
        url,
        filename: filenameFromUrl(url),
        width: Math.round(r.width),
        height: Math.round(r.height),
        naturalWidth: img.naturalWidth || 0,
        naturalHeight: img.naturalHeight || 0,
        hidden: isHidden(img),
      });
    });
    return results;
  }

  // ---------------------------------------------------------------
  // Messages
  // ---------------------------------------------------------------
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg) return false;

    if (msg.action === 'find-pdfs') {
      try {
        sendResponse({ ok: true, pdfs: findPdfLinks() });
      } catch (e) {
        sendResponse({ ok: false, error: String((e && e.message) || e), pdfs: [] });
      }
      return true;
    }

    if (msg.action === 'find-images') {
      try {
        sendResponse({ ok: true, images: findImages() });
      } catch (e) {
        sendResponse({ ok: false, error: String((e && e.message) || e), images: [] });
      }
      return true;
    }

    if (msg.action === 'find-all') {
      try {
        sendResponse({ ok: true, images: findImages(), pdfs: findPdfLinks() });
      } catch (e) {
        sendResponse({ ok: false, error: String((e && e.message) || e), images: [], pdfs: [] });
      }
      return true;
    }

    return false;
  });
})();
