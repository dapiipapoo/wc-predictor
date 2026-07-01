# WC26 Round of 32 — Predictor (auto-update)

Web app Next.js yang narik data pertandingan + odds langsung dari
[API-Football](https://www.api-football.com) dan regenerate otomatis di
server tiap beberapa jam (ISR — Incremental Static Regeneration). Tidak
perlu database, tidak perlu cron job terpisah.

## Kenapa butuh ini (bukan sekadar file HTML statis)

File HTML statis yang saya kasih sebelumnya cuma "foto" data di satu waktu —
untuk update, saya harus generate ulang manual tiap kali kamu minta. Project
ini beda: kodenya jalan di server (Vercel), dan **server itu sendiri yang
narik data terbaru secara berkala**, tanpa kamu atau saya harus melakukan
apa-apa setelah deploy pertama.

## Cara pakai (± 10 menit)

### 1. Daftar API key gratis
Buka https://www.api-football.com/ → daftar akun → dapat API key gratis
(kuota 100 request/hari, cukup karena kita cache).

### 2. VERIFIKASI league ID
Buka `lib/data.js`, cek konstanta `LEAGUE_ID`. Panggil endpoint ini pakai
API key kamu untuk konfirmasi ID yang benar untuk World Cup edisi 2026:

```
curl -H "x-apisports-key: API_KEY_KAMU" \
  "https://v3.football.api-sports.io/leagues?search=World%20Cup"
```

Sesuaikan `LEAGUE_ID` dan `SEASON` di `lib/data.js` kalau berbeda dari yang
saya tulis (saya set `1` sebagai placeholder umum — **jangan percaya buta**,
konfirmasi dulu dari response API di atas).

### 3. Install & jalankan lokal (opsional, buat tes)
```bash
npm install
cp .env.example .env.local
# edit .env.local, isi API_FOOTBALL_KEY
npm run dev
```
Buka http://localhost:3000

### 4. Deploy ke Vercel (gratis)
```bash
npm install -g vercel
vercel
```
Saat proses deploy, Vercel akan minta environment variable — masukkan
`API_FOOTBALL_KEY` dengan value dari langkah 1. Atau lewat dashboard:
Project → Settings → Environment Variables.

Setelah deploy, halaman kamu otomatis regenerate tiap 6 jam (bisa diubah di
`pages/index.js`, cari `revalidate: 21600` — satuan detik).

## Struktur file

```
lib/data.js          -> logic fetch + hitung probabilitas dari odds
pages/index.js        -> halaman utama (ISR, auto-refresh tiap 6 jam)
pages/api/predictions.js -> endpoint JSON manual-refresh (tombol di halaman)
```

## Batasan yang perlu kamu tahu

- Odds pra-pertandingan tidak selalu tersedia jauh-jauh hari — provider
  biasanya baru publish 24–48 jam sebelum kickoff. Kalau kosong, halaman
  akan bilang "odds belum tersedia" alih-alih nampilin angka palsu.
- Kuota gratis 100 request/hari API-Football bisa habis kalau kamu pencet
  "Refresh sekarang" berkali-kali dalam waktu singkat — endpoint sudah saya
  kasih cache header 1 jam untuk menahan ini.
- Ini bukan model prediksi buatan saya — probabilitas 100% berasal dari
  odds pasar yang disediakan API. Kalau provider mengganti/menghapus data
  odds, angka di halaman ikut hilang, bukan bug di kode.
