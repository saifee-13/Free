// Image & PDF Click Downloader — popup
'use strict';

const DEFAULTS = {
  clickDownload: true,
  hoverButton: true,
  showNotification: true,
  conflictAction: 'uniquify',
};

const els = {
  clickDownload: document.getElementById('clickDownload'),
  hoverButton: document.getElementById('hoverButton'),
  showNotification: document.getElementById('showNotification'),
  conflictAction: document.getElementById('conflictAction'),
};

// Saved settings load karein
chrome.storage.sync.get(DEFAULTS).then((saved) => {
  const s = { ...DEFAULTS, ...saved };
  els.clickDownload.checked = !!s.clickDownload;
  els.hoverButton.checked = !!s.hoverButton;
  els.showNotification.checked = !!s.showNotification;
  els.conflictAction.value = s.conflictAction || 'uniquify';
});

els.clickDownload.addEventListener('change', () =>
  chrome.storage.sync.set({ clickDownload: els.clickDownload.checked })
);
els.hoverButton.addEventListener('change', () =>
  chrome.storage.sync.set({ hoverButton: els.hoverButton.checked })
);
els.showNotification.addEventListener('change', () =>
  chrome.storage.sync.set({ showNotification: els.showNotification.checked })
);
els.conflictAction.addEventListener('change', () =>
  chrome.storage.sync.set({ conflictAction: els.conflictAction.value })
);

// ---------------------------------------------------------------
// PDF dhoondhna
// ---------------------------------------------------------------
const findPdfsBtn = document.getElementById('findPdfs');
const downloadAllBtn = document.getElementById('downloadAllPdfs');
const pdfList = document.getElementById('pdfList');

let currentPdfs = [];
let currentTabUrl = '';

findPdfsBtn.addEventListener('click', async () => {
  pdfList.innerHTML = '<div class="pdf-empty">Dhoondha ja raha hai…</div>';
  downloadAllBtn.disabled = true;
  currentPdfs = [];

  let tab;
  try {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  } catch (e) { /* ignore */ }

  if (!tab || !tab.id) {
    pdfList.innerHTML = '<div class="pdf-empty">Tab nahi mila.</div>';
    return;
  }

  currentTabUrl = tab.url || '';

  try {
    const res = await chrome.tabs.sendMessage(tab.id, { action: 'find-pdfs' });
    currentPdfs = (res && res.pdfs) || [];
  } catch (e) {
    pdfList.innerHTML =
      '<div class="pdf-empty">Is page par content script nahi chal saka (masalan chrome:// page).</div>';
    return;
  }

  renderPdfs();
});

function renderPdfs() {
  if (!currentPdfs.length) {
    pdfList.innerHTML = '<div class="pdf-empty">Koi PDF nahi mili.</div>';
    return;
  }

  downloadAllBtn.disabled = false;
  pdfList.innerHTML = '';

  currentPdfs.forEach((p) => {
    const row = document.createElement('div');
    row.className = 'pdf-item';

    const name = document.createElement('div');
    name.className = 'pdf-name';
    name.textContent = p.filename;

    if (p.hidden) {
      const badge = document.createElement('span');
      badge.className = 'pdf-badge';
      badge.textContent = 'hidden';
      name.appendChild(badge);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pdf-download';
    btn.textContent = 'Download';
    btn.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        action: 'download',
        url: p.url,
        filename: p.filename,
        pageUrl: currentTabUrl,
      });
    });

    row.appendChild(name);
    row.appendChild(btn);
    pdfList.appendChild(row);
  });
}

downloadAllBtn.addEventListener('click', () => {
  if (!currentPdfs.length) return;
  currentPdfs.forEach((p) => {
    chrome.runtime.sendMessage({
      action: 'download',
      url: p.url,
      filename: p.filename,
      pageUrl: currentTabUrl,
    });
  });
});
