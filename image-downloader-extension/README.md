# 🖼️📄 Image & PDF Click Downloader (Chrome Extension)

Ek Chrome extension jo **kisi bhi webpage ki image par click** karte hi use **download**
kar deti hai, aur page par **chhupe (hidden) ya visible PDF files** ko dhoondh kar unay bhi
download kar deti hai. Saath hi ek chota **PDF Finder API** bhi milta hai (folder `api/`).

---

## ✨ Features

### 🖼️ Images
- **Click to download** — kisi bhi `<img>` par left-click → image download.
- **Hover button** — image par mouse le jayenge to upar-right me ⬇ button, click se download.
- **Right-click menu** — image par right-click → **Download this image**.
- **Popup list** — page ki saari images (thumbnail + size), **filter**, **checkbox select**,
  **Selected download** aur **Sab download**.
- **Best quality** — `srcset` se sab se bari image, ya full-size image (link se).

### 📄 PDFs (hidden + visible)
- **PDF dhoondhna** — popup ka **"Sab download"** / list page ke saare PDF links dhoondhta hai.
- **Hidden PDFs** — `display:none`, `visibility:hidden`, `opacity:0`, `hidden` attribute,
  off-screen (`left:-9999px`), aur page ke HTML source me chhupe `.pdf` links bhi.
- **Hidden badge** — chhupe PDF ke saamne `hidden` badge.
- **Filter + select** — list me filter aur checkbox se selected download.
- **Keyboard shortcut** — `Alt+Shift+P` = sabhi PDFs download.
- **Right-click menu** — page par right-click → **Download all PDFs on this page**.

### 🛠️ Settings (popup)
| Setting | Kaam |
|---|---|
| Image par click se download | ON/OFF |
| Hover par download button | ON/OFF |
| Download notification | ON/OFF |
| Same naam ki file | uniquify / overwrite / prompt |
| Download folder | filename me folder prefix (masalan `ImageDownloader/`) |

### 🔢 Toolbar badge
Extension icon par **images + PDFs** ki jami tadad badge ki jati hai.

---

## 🔧 Install

1. Chrome mein `chrome://extensions` kholein.
2. Upar right se **Developer mode** ON karein.
3. **Load unpacked** → `image-downloader-extension` folder select karein.
4. Bas! Ab image par click karein ya popup se PDFs dhoondhein.

---

## 📡 PDF Finder API (bonus)

Folder `api/` me ek chota Node.js API hai jo kisi bhi page se PDF links nikal kar JSON deta hai.
Browser/CORS ki waja se direct PDF na mile to ye server-side use ho sakta hai.

```bash
node api/server.js          # port 3000
curl "http://localhost:3000/pdfs?url=https://example.com"
```

Details: [`api/README.md`](../api/README.md)

---

## ⚠️ Zaroori baatein

- Agar image kisi link (`<a>`) ke andar hai aur **click to download** ON hai, to click par
  link nahi khulega — image download hogi. Link kholein toh **click to download** OFF kar dein,
  ya hover button / right-click use karein.
- **Hidden PDF** ka matlab: PDF link page par mojood lekin nazar nahi aata.
- Kuch websites (Google Images, Instagram) images ko alag tarike se serve karti hain;
  un par right-click / popup list behtar kaam karti hai.
- Extension ko `<all_urls>` ki zaroorat hai taake har site par chal sake.

---

## 📂 Files

```
image-downloader-extension/
├── manifest.json      # MV3 config, permissions, keyboard shortcut
├── background.js      # downloads, context menus, badge, shortcut
├── content.js         # image click/hover + PDF/image dhoondhna
├── popup.html         # images + PDFs lists, settings
├── popup.css
├── popup.js
├── icons/             # extension icons
└── README.md

api/
├── server.js          # PDF Finder API (no dependencies)
├── package.json
└── README.md
```

---

## 🇬🇧 English Summary

Manifest V3 Chrome extension: **click any image to download it**, with a hover button,
right-click menu, and a popup list (filter + select + download all). It also **finds
hidden PDFs** on a page (DOM + HTML-source scan) and downloads them individually or all at
once. Extras: toolbar badge, `Alt+Shift+P` shortcut, download-folder setting, and a small
dependency-free **PDF Finder API** in `api/`. Install via `chrome://extensions` →
**Developer mode** → **Load unpacked**.
