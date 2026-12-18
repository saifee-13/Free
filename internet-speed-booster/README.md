# 🚀 Internet Speed Booster — HTTP Injector + SSH Tunnel

Ye repo ek step-by-step guide hai jo batati hai ke **HTTP Injector** (Android app) aur ek
free **SSH server** use karke VPN tunnel kaise banayein.

> ⚠️ **Zaroori baat:** Ye method internet ki *asli* speed nahi badhata. Ye aapka internet
> traffic ek SSH server ke zariye route karti hai (tunnel / VPN). Agar aapka ISP kisi
> website ya app ko dheema karta hai (throttling), to tunnel se us cheez par asar ho sakta
> hai. Final speed aapke SSH server aur network par munhsiwar hai.

---

## 📥 1. App Download Karein

Google Play Store se **HTTP Injector** download aur install karein:

🔗 <https://play.google.com/store/apps/details?id=com.evozi.injector>

---

## 🌐 2. Server ya Config File (.ehi) Hasil Karein

Kisi reliable SSH / V2Ray website (jaise **FastSSH** ya **SSHStores**) se ek free account
banayein. Wahan se aapko ye cheezein milengi:

- **Host IP**
- **Port**
- **Username**
- **Password**

Agar aapke paas pehle se bani hui **`.ehi`** config file hai, to woh bhi use kar sakte hain.

---

## 📂 3. Config File Import Karein (Aasan Tariqa)

1. HTTP Injector app kholein.
2. Upar right side par **File / Folder icon** par tap karein.
3. **Import Config** select karein aur apni `.ehi` file load kar lein.
4. Saari settings khud-ba-khud ho jayengi.

---

## ⚙️ 4. Manual Setup (Agar Config File Na Ho)

### SSH Settings

1. App ke left menu (teen lines ☰) ko kholein.
2. **SSH Settings** mein jayein.
3. Apna **Host IP, Port, Username, aur Password** daal kar **save** karein.

### Payload Generator

1. Wapis menu se **Payload Generator** kholein.
2. Apni SIM / network ke mutabiq **Host / URL** aur **Request Method** set karein.
3. **Generate Payload** par click karein.
4. Zaroorat par **Remote Proxy** bhi set karein (agar aapke network mein proxy hai,
   warna blank chhodein).

---

## ▶️ 5. Connection Start Karein

1. App ki main screen par **START** button dabayein.
2. Phone se VPN connection ki permission (OK) dein.
3. Upar **Log** tab mein jayein — jab wahan **Connected** likha aa jaye, to samajh jayein
   ke aapka tunnel chal raha hai.

---

## 🧪 6. Test / Verify Karein

Tunnel ke baad ye check karein ke sab sahi chal raha hai:

1. **Log check:** HTTP Injector ke **Log** tab mein **Connected** likha ho.
2. **Baseline speed:** Pehle tunnel **band** karke mobile data se **Speedtest** (Ookla) run karein
   aur download / upload / ping note karein.
3. **Tunnel speed:** Ab tunnel **START** karke wahi test dobara run karein aur farq dekhein.
4. **IP check:** Browser mein **"what is my ip"** search karein — tunnel on hone par IP badalni
   chahiye (SSH server ki IP dikhe). Is se pata chalta hai ke traffic tunnel se ja raha hai.
5. **Slow / blocked apps:** Jo apps ya sites dheemi ya band thi, unhe kholein aur check karein.

> Agar speed mein farq nahi ya kam hua, to doosra SSH server try karein — free servers aksar slow hote hain.

---

## 🛠️ Troubleshooting

| Problem | Hal (Solution) |
|---|---|
| **Connected** nahi ho raha | Host / Port / Password dobara check karein; server active hai ya nahi dekhein |
| Internet nahi chal raha | Payload ka Host / URL sahi hai ya nahi check karein |
| Connection baar-baar drop ho raha | SSH server slow hai — doosra server try karein |
| VPN permission nahi aa rahi | Phone **Settings → Apps → HTTP Injector → VPN** permission dein |
| Sirf kuch apps chalte hain | App ke andar **Apps Filter / Routing** settings check karein |

---

## 📌 Tips

- Free SSH servers aksar slow ya busy hote hain — behtar result ke liye alag server try karein.
- Sirf un servers ko use karein jinke aapko access ka haq hai.
- Apni `.ehi` file kisi aur ko na dein — usme aapki login details hoti hain.
- Change karne ke baad hamesha **STOP** karke dobara **START** karein.

---

## 🇬🇧 English Summary

1. Install **HTTP Injector** from the Play Store.
2. Get a free **SSH account** (Host IP, Port, Username, Password) from an SSH provider,
   or use an existing **`.ehi`** config file.
3. **Import** the `.ehi` file from the File/Folder icon — **or** enter the SSH details
   manually under **SSH Settings**.
4. In **Payload Generator**, set the Host/URL and Request Method, then **Generate Payload**.
   Set a **Remote Proxy** if your network needs one.
5. Press **START**, accept the VPN permission, and check the **Log** tab until it says
   **Connected**.
6. **Verify it works:** run a Speedtest with the tunnel off and on, compare the results,
   and confirm your public IP changes (search "what is my ip").

---

## 📁 Examples

- [`examples/ssh-settings.example`](examples/ssh-settings.example) — SSH settings ka placeholder
- [`examples/payload.example.txt`](examples/payload.example.txt) — payload ka placeholder

---

## ⚖️ Disclaimer

Ye guide sirf educational purposes ke liye hai. Kisi bhi network ya server ko bina ijazat
use karna allowable nahi hai. Speed ka nateeja aapke SSH server aur network par munhsiwar hai.
