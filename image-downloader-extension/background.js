// Image & PDF Click Downloader — background service worker (Manifest V3)
'use strict';

const DEFAULTS = {
  clickDownload: true,
  hoverButton: true,
  showNotification: true,
  conflictAction: 'uniquify',
};

let settings = { ...DEFAULTS };

function loadSettings() {
  chrome.storage.sync.get(DEFAULTS)
    .then((saved) => { settings = { ...DEFAULTS, ...saved }; })
    .catch(() => {});
}

chrome.runtime.onInstalled.addListener(() => {
  loadSettings();
  chrome.contextMenus.create({
    id: 'icd-download-image',
    title: 'Download this image',
    contexts: ['image'],
  });
  chrome.contextMenus.create({
    id: 'icd-download-all-pdfs',
    title: 'Download all PDFs on this page',
    contexts: ['page'],
  });
});

chrome.runtime.onStartup.addListener(loadSettings);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  for (const key of Object.keys(DEFAULTS)) {
    if (key in changes) settings[key] = changes[key].newValue;
  }
});

loadSettings();

// Context menus
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'icd-download-image') {
    if (!info.srcUrl) return;
    startDownload(info.srcUrl, filenameFromUrl(info.srcUrl), tab && tab.url);
    return;
  }

  if (info.menuItemId === 'icd-download-all-pdfs') {
    if (!tab || !tab.id) return;
    chrome.tabs.sendMessage(tab.id, { action: 'find-pdfs' }, (res) => {
      if (chrome.runtime.lastError) {
        notify('PDFs nahi mile', chrome.runtime.lastError.message);
        return;
      }
      const pdfs = (res && res.pdfs) || [];
      if (!pdfs.length) {
        notify('Koi PDF nahi mili', 'Is page par koi PDF file nahi hai.');
        return;
      }
      pdfs.forEach((p) => startDownload(p.url, p.filename, tab.url));
      notify('PDFs download ho rahe hain', pdfs.length + ' file(s) shuru ki gayi.');
    });
  }
});

// Messages coming from the content script / popup
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.action !== 'download') return undefined;
  if (!msg.url) return undefined;
  const filename = msg.filename || filenameFromUrl(msg.url);
  const pageUrl = msg.pageUrl || (sender.tab && sender.tab.url) || '';
  startDownload(msg.url, filename, pageUrl);
  sendResponse({ ok: true });
  return true;
});

function startDownload(url, filename, pageUrl) {
  const base = {
    url,
    filename: sanitizeFilename(filename),
    conflictAction: settings.conflictAction || 'uniquify',
    saveAs: false,
  };

  // Some sites reject a custom Referer header, so try with it first and
  // fall back to a plain download if it fails.
  const withHeaders = { ...base };
  if (pageUrl && /^https?:/i.test(url)) {
    withHeaders.headers = [{ name: 'Referer', value: pageUrl }];
  }

  tryDownload(withHeaders, base, filename);
}

function tryDownload(options, fallback, filename) {
  chrome.downloads.download(options, (downloadId) => {
    const err = chrome.runtime.lastError;
    if (err) {
      if (fallback && options.headers) {
        tryDownload(fallback, null, filename);
        return;
      }
      console.warn('[ICD] download failed:', err.message);
      notify('Download failed', err.message || 'Unknown error');
      return;
    }
    if (settings.showNotification) {
      notify('Downloading file', filename);
    }
  });
}

function sanitizeFilename(name) {
  let n = String(name || '').trim();
  n = n.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ');
  if (!n) n = 'file';
  if (n.length > 120) n = n.slice(0, 120);
  return n;
}

function filenameFromUrl(url) {
  if (!url) return 'file';
  if (/^data:/i.test(url)) return 'file-' + Date.now();
  try {
    const u = new URL(url);
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (last && /\.[a-z0-9]{2,5}$/i.test(last)) return last;
    if (last) return last + '.jpg';
  } catch (e) { /* ignore */ }
  return 'file-' + Date.now();
}

function notify(title, message) {
  try {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title,
      message: String(message).slice(0, 100),
    });
  } catch (e) { /* ignore */ }
}
