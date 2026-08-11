# uzex-time

UzEx (time.uzex.uz) server vaqti sinxronizatori va 59.750s signal effekti.

## 🚀 Imkoniyatlar
- `time.uzex.uz` serveridan millisekund aniqligida real vaqtni olish.
- NTP RTT kechikish hisobi bilan kalibratsiya.
- 59.750s - 00.550s (0.8s) neon yashil visual va audio signal effekti.
- Vercel Serverless Function (`/api/time`) orqali bepul 24/7 ishlash.
- Mahalliy `node server.js` orqali oflayn/lokal test qilish.

## 📦 Vercel-ga joylash
Loyiha Vercel uchun to'liq sozlangan (`vercel.json` va `api/time.js`). Vercel bilan ulanganda avtomatik ishga tushadi.
