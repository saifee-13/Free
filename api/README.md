# 📡 PDF Finder API

Ye chota **Node.js API** kisi bhi webpage se **PDF links** nikal kar JSON me deta hai —
visible aur **hidden** (chhupe) dono. `image-downloader-extension` ka companion hai.

Koi external dependency **nahi** — sirf Node ke built-in modules.

---

## ▶️ Chalu karein

```bash
node server.js
```

Default port `3000` hai. Badalne ke liye:

```bash
PORT=8080 node server.js
```

---

## 🔗 Endpoints

### `GET /health`
```json
{ "ok": true, "service": "pdf-finder-api" }
```

### `GET /pdfs?url=<page-url>`

Example:
```
http://localhost:3000/pdfs?url=https://example.com/documents
```

Response:
```json
{
  "ok": true,
  "url": "https://example.com/documents",
  "count": 2,
  "pdfs": [
    { "url": "https://example.com/files/a.pdf", "filename": "a.pdf", "hidden": false },
    { "url": "https://example.com/files/b.pdf", "filename": "b.pdf", "hidden": true }
  ]
}
```

---

## 🛠️ Kaise kaam karta hai

1. Diya gaya page fetch hota hai (redirects follow hote hain).
2. HTML me `href` / `src` / `data` attributes se `.pdf` wale links nikale jate hain.
3. Har link ke as-pasandagi (context) se andaza lagaya jata hai ke wo **hidden** hai ya nahi
   (`display:none`, `visibility:hidden`, `opacity:0`, `hidden`).
4. Duplicate links hata kar JSON return hota hai.

---

## 🔒 Notes

- API `Access-Control-Allow-Origin: *` set karta hai, to browser se directly call ho sakta hai.
-Sirf `http`/`https` URLs allowed hain.
- Kisi bhi website ko bina ijazat scrape karna na karein — sirf un pages par use karein
  jinke aapko access haq hai.
