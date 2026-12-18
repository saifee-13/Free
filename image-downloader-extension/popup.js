// Image & PDF Click Downloader — popup
'use strict';

const DEFAULTS = {
  clickDownload: true,
  hoverButton: true,
  showNotification: true,
  conflictAction: 'uniquify',
  downloadFolder: '',
};

const els = {
  clickDownload: document.getElementById('clickDownload'),
  hoverButton: document.getElementById('hoverButton'),
  showNotification: document.getElementById('showNotification'),
  conflictAction: document.getElementById('conflictAction'),
  downloadFolder: document.getElementById('downloadFolder'),
  imgCount: document.getElementById('imgCount'),
  pdfCount: document.getElementById('pdfCount'),
  imageFilter: document.getElementById('imageFilter'),
  pdfFilter: document.getElementById('pdfFilter'),
  imageList: document.getElementById('imageList'),
  pdfList: document.getElementById('pdfList'),
  downloadSelectedImages: document.getElementById('downloadSelectedImages'),
  downloadAllImages: document.getElementById('downloadAllImages'),
  downloadSelectedPdfs: document.getElementById('downloadSelectedPdfs'),
  downloadAllPdfs: document.getElementById('downloadAllPdfs'),
};

let currentTabUrl = '';
let images = [];
let pdfs = [];

// ---------------------------------------------------------------
// Settings
// ---------------------------------------------------------------
chrome.storage.sync.get(DEFAULTS).then((saved) => {
  const s = { ...DEFAULTS, ...saved };
  els.clickDownload.checked = !!s.clickDownload;
  els.hoverButton.checked = !!s.hoverButton;
  els.showNotification.checked = !!s.showNotification;
  els.conflictAction.value = s.conflictAction || 'uniquify';
  els.downloadFolder.value = s.downloadFolder || '';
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
els.downloadFolder.addEventListener('change', () =>
  chrome.storage.sync.set({ downloadFolder: els.downloadFolder.value })
);

// ---------------------------------------------------------------
// Page scan
// ---------------------------------------------------------------
async function scan() {
  let tab;
  try {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  } catch (e) { /* ignore */ }

  if (!tab || !tab.id) {
    els.imageList.innerHTML = '<div class="empty">Tab nahi mila.</div>';
    els.pdfList.innerHTML = '<div class="empty">Tab nahi mila.</div>';
    return;
  }

  currentTabUrl = tab.url || '';

  let res;
  try {
    res = await chrome.tabs.sendMessage(tab.id, { action: 'find-all' });
  } catch (e) {
    const msg = '<div class="empty">Is page par content script nahi chal saka (masalan chrome:// page).</div>';
    els.imageList.innerHTML = msg;
    els.pdfList.innerHTML = msg;
    return;
  }

  images = (res && res.images) || [];
  pdfs = (res && res.pdfs) || [];
  renderImages();
  renderPdfs();
}

els.imageFilter.addEventListener('input', renderImages);
els.pdfFilter.addEventListener('input', renderPdfs);
els.imageList.addEventListener('change', updateButtons);
els.pdfList.addEventListener('change', updateButtons);

// ---------------------------------------------------------------
// Lists
// ---------------------------------------------------------------
function renderImages() {
  els.imgCount.textContent = String(images.length);
  const q = els.imageFilter.value.trim().toLowerCase();
  const list = images.filter((it) =>
    !q || it.filename.toLowerCase().includes(q) || it.url.toLowerCase().includes(q)
  );

  if (!list.length) {
    els.imageList.innerHTML = '<div class="empty">' +
      (images.length ? 'Filter se kuch nahi mila.' : 'Koi image nahi mili.') + '</div>';
  } else {
    els.imageList.innerHTML = '';
    list.forEach((it) => els.imageList.appendChild(makeRow(it, 'image')));
  }
  updateButtons();
}

function renderPdfs() {
  els.pdfCount.textContent = String(pdfs.length);
  const q = els.pdfFilter.value.trim().toLowerCase();
  const list = pdfs.filter((it) =>
    !q || it.filename.toLowerCase().includes(q) || it.url.toLowerCase().includes(q)
  );

  if (!list.length) {
    els.pdfList.innerHTML = '<div class="empty">' +
      (pdfs.length ? 'Filter se kuch nahi mila.' : 'Koi PDF nahi mili.') + '</div>';
  } else {
    els.pdfList.innerHTML = '';
    list.forEach((it) => els.pdfList.appendChild(makeRow(it, 'pdf')));
  }
  updateButtons();
}

function makeRow(item, type) {
  const row = document.createElement('div');
  row.className = 'item';

  const check = document.createElement('input');
  check.type = 'checkbox';
  check.className = 'check';
  check.checked = true;
  check._item = item;

  const thumb = document.createElement('div');
  thumb.className = 'thumb';
  if (type === 'image') {
    const im = document.createElement('img');
    im.src = item.url;
    im.referrerPolicy = 'no-referrer';
    im.addEventListener('error', () => {
      im.remove();
      thumb.textContent = '🖼️';
    });
    thumb.appendChild(im);
  } else {
    thumb.textContent = '📄';
  }

  const mid = document.createElement('div');
  mid.className = 'mid';

  const name = document.createElement('div');
  name.className = 'name';
  name.textContent = item.filename;
  name.title = item.url;

  const meta = document.createElement('div');
  meta.className = 'meta';
  const bits = [];
  if (type === 'image' && item.naturalWidth) {
    bits.push(item.naturalWidth + '×' + item.naturalHeight);
  }
  if (item.hidden) bits.push('hidden');
  if (item.kind) bits.push(item.kind);
  meta.textContent = bits.join(' · ');

  mid.appendChild(name);
  mid.appendChild(meta);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dl';
  btn.textContent = 'Download';
  btn.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      action: 'download',
      url: item.url,
      filename: item.filename,
      pageUrl: currentTabUrl,
    });
  });

  row.appendChild(check);
  row.appendChild(thumb);
  row.appendChild(mid);
  row.appendChild(btn);
  return row;
}

function updateButtons() {
  const selI = els.imageList.querySelectorAll('input.check:checked').length;
  const selP = els.pdfList.querySelectorAll('input.check:checked').length;
  els.downloadSelectedImages.disabled = !(images.length && selI);
  els.downloadSelectedPdfs.disabled = !(pdfs.length && selP);
  els.downloadAllImages.disabled = !images.length;
  els.downloadAllPdfs.disabled = !pdfs.length;
}

// ---------------------------------------------------------------
// Download actions
// ---------------------------------------------------------------
function downloadItems(arr) {
  arr.forEach((it) => {
    chrome.runtime.sendMessage({
      action: 'download',
      url: it.url,
      filename: it.filename,
      pageUrl: currentTabUrl,
    });
  });
}

els.downloadAllImages.addEventListener('click', () => downloadItems(images));
els.downloadAllPdfs.addEventListener('click', () => downloadItems(pdfs));

els.downloadSelectedImages.addEventListener('click', () => {
  els.imageList.querySelectorAll('input.check:checked').forEach((c) => {
    if (c._item) downloadItems([c._item]);
  });
});
els.downloadSelectedPdfs.addEventListener('click', () => {
  els.pdfList.querySelectorAll('input.check:checked').forEach((c) => {
    if (c._item) downloadItems([c._item]);
  });
});

// ---------------------------------------------------------------
// Start
// ---------------------------------------------------------------
scan();
