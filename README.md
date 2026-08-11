# uzex-time

UzEx (`time.uzex.uz`) server vaqti sinxronizatori va 59.750s signal effekti.

## 🚀 Imkoniyatlar

- `time.uzex.uz` serveridan millisekund aniqligida real vaqt.
- **Har 2 soniyada avtomatik sinxronizatsiya** — vaqt doimiy ravishda UzEx
  serveriga bog'langan holda turadi.
- NTP uslubidagi kalibratsiya: oxirgi 30 soniyadagi namunalar to'plami, sekin
  javoblarni chetlab o'tish va og'irlikli o'rtacha qiymat.
- Soat **hech qachon orqaga sakramaydi** — tuzatish asta-sekin (slew) qo'llanadi.
- 59.750s dan boshlanadigan 0.8s neon yashil vizual va ovozli signal. Ovoz
  oldindan Web Audio soatiga qo'yiladi, shuning uchun **fon oynasida ham** aniq
  vaqtda ishlaydi.
- Server vaqti har doim **Toshkent (UTC+5)** mintaqasida ko'rsatiladi.
- Sinxronizatsiya bo'lmaganda signal **o'chiriladi** (noto'g'ri vaqtda
  signal berishdan ko'ra, signal bermaslik xavfsizroq).

## 🖥️ Lokal ishga tushirish

```bash
npm run dev        # yoki: node server.js
# -> http://localhost:3000
```

`server.js` statik sahifani va Vercel'dagi bilan **bir xil** `/api/time`
funksiyasini yuritadi, shuning uchun lokal xatti-harakat prod bilan mos keladi.

> `index.html` ni to'g'ridan-to'g'ri fayl sifatida ochish tavsiya etilmaydi:
> `time.uzex.uz` CORS sarlavhalarini bermaydi, shuning uchun proksi
> (`/api/time`) shart.

## 📦 Vercel-ga joylash

Konfiguratsiya nol-sozlamali: repo ildizidagi statik fayllar sahifa sifatida,
`api/*.js` esa Node funksiyasi sifatida joylanadi. `vercel.json` faqat
keshlashni o'chiradi va CORS sarlavhalarini qo'shadi.

## ⚙️ Aniqlik haqida

Brauzer UzEx vaqtini to'g'ridan-to'g'ri o'qiy olmaydi (CORS), shuning uchun
`/api/time` proksisi ishlatiladi. Proksi o'zining ichki vaqtini ham qaytaradi
(`innerRtt`, `postFetchMs`, `handlerMs`), va brauzer bu qiymatlarni umumiy
kechikishdan ayiradi — shunda faqat sof tarmoq vaqti simmetrik deb hisoblanadi:

```
netRtt       = clientRtt - handlerMs
serverAtRecv = serverTimestamp + innerRtt/2 + postFetchMs + netRtt/2
```

Interfeysdagi **Aniqlik ± X ms** — shu baholashning xato chegarasi.
Odatdagi tarmoqda signal nishonga ~5 ms aniqlikda tushadi.
