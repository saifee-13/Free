# 🖼️📄 Image & PDF Click Downloader (Chrome Extension)

Ek choti si Chrome extension jo **kisi bhi webpage ki image par click** karte hi use
**download** kar deti hai. Saath hi page par **chhupe (hidden) ya visible PDF files**
ko dhoondh kar unay bhi download kar sakte hain.

---

## ✨ Kya karta hai (Features)

### Images
- **Click to download** — kisi bhi `<img>` par left-click → image download ho jati hai.
- **Hover button** — image par mouse le jayenge to upar-right me ⬇ button dikhta hai,
  us par click se download.
- **Right-click menu** — image par right-click → **Download this image**.
- **Best quality** — `srcset` se sab se bari image, aur kuch sites par full-size image
  (link se) download karta hai.

### PDF files (naya)
- **PDF dhoondhna** — popup ka **"Is page par PDFs dhoondho"** button page ke saare PDF
  links dhoondhta hai: visible aur **hidden** (jo `display:none`, `visibility:hidden`,
  `opacity:0`, `hidden` attribute, ya off-screen `left:-9999px` par hain).
- **Source scan** — page ke HTML source me chhupe `.pdf` links bhi dhoondhe jate hain.
- **Ek-ek karke ya sab ek sath** — har PDF ka apna **Download** button, aur
  **"Sab download karein"** se saari files ek sath.
- **Right-click menu** — page par right-click → **Download all PDFs on this page**.
- **Hidden badge** — chhupe PDF ke saamne `hidden` badge dikhta hai.

---

## 🔧 Install kaise karein

1. Chrome mein `chrome://extensions` kholein.
2. Upar right se **Developer mode** ON karein.
3. **Load unpacked** par click karein.
4. `image-downloader-extension` folder select karein.
5. Bas! Ab kisi bhi site par image par click karein, ya popup se PDFs dhoondhein.

---

## ⚙️ Settings

Extension icon par click karke popup kholein:

| Setting | Kaam |
|---|---|
| Image par click se download | ON/OFF — click par download |
| Hover par download button | ON/OFF — hover par ⬇ button |
| Download notification | ON/OFF — har download ki notification |
| Same naam ki file | uniquify / overwrite / prompt |

---

## ⚠️ Zaroori baatein

- Agar image kisi link (`<a>`) ke andar hai aur **click to download** ON hai, to click par
  link nahi khulega — image download hogi. Link kholein toh **click to download** OFF kar dein,
  ya hover button / right-click use karein.
- **Hidden PDF** ka matlab: PDF link page par mojood lekin nazar nahi aata (display:none,
  off-screen, waghera). Extension source scan se unay bhi dhoondh leta hai.
- Kuch websites (jaise Google Images, Instagram) images ko alag tarike se serve karti hain;
  un par right-click wala option behtar kaam karta hai.
- Extension ko `<all_urls>` ki zaroorat hai taake har site par chal sake.

---

## 📂 Files

```
image-downloader-extension/
├── manifest.json      # extension ki settings / permissions
├── background.js      # downloads, context menus, notifications
├── content.js         # image click/hover + PDF dhoondhna
├── popup.html         # settings + PDF list popup
├── popup.css
├── popup.js
├── icons/             # extension icons
└── README.md
```

---

## 🇬🇧 English Summary

A Manifest V3 Chrome extension: **click any image to download it**, plus a hover download
button and a right-click menu. It can also **find hidden PDF files** on a page (via DOM and
HTML-source scanning) and download them one by one or all at once. Settings live in the
extension popup. Install via `chrome://extensions` → **Developer mode** → **Load unpacked**.
