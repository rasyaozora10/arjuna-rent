# Arjuna Rent Car — Website Rental Mobil (Versi Uji Coba)

Full-stack sungguhan: **React (Vite) + Express + SQLite file** (`data/arjuna.db`). Bukan localStorage — semua mobil, unit, harga, musim liburan, dan booking tersimpan di database di server.

## Menjalankan

```bash
npm install          # sekali saja
npm run build        # build frontend ke dist/
npm start            # server di http://0.0.0.0:3000 (frontend + API)
npm run test:api     # uji otomatis 61 skenario (BASE=http://127.0.0.1:3000/api)
```

- Database: `data/arjuna.db` (SQLite, WAL). Hapus file ini lalu jalankan `npm start` untuk mengisi ulang data demo.
- Akun demo admin: username **admin**, password **arjuna2027**. Ganti lewat menu **Admin → Pengaturan → Ganti password** sebelum dipakai sungguhan.
- Data demo di-reset lewat **Admin → Pengaturan → Reset Data Demo** (tanggal skenario selalu relatif terhadap hari ini).

## Struktur

```
server/          Express + SQLite
  db.js          koneksi & skema (cars, units, seasons, season_prices, bookings, admins, sessions, audit_logs)
  availability.js  logika stok per unit fisik (hanya booking "confirmed" yang memblokir)
  pricing.js     rincian harga per hari (weekday/weekend/libur), 24 jam
  auth.js        login admin (scrypt + sesi di DB, cookie HttpOnly)
  seed.js        data uji coba (relatif terhadap hari ini)
  api.js          semua endpoint (publik + /api/admin/*, wajib login)
  maintenance.js  booking lampau otomatis Selesai / kedaluwarsa
src/              React: pages/Home, CarDetail, BookingSent, Admin (+ admin/*), components, styles
public/img        foto asli, render mobil dari poster harga, logo hasil ekstrak
scripts/          build_assets.py (olah gambar), api-test.mjs (uji otomatis)
```

## Aturan yang diterapkan

- Stok dihitung **per unit fisik**. Rentang bisa dipesan hanya jika ada **satu unit** yang kosong di seluruh rentang.
- Tanggal yang semua unitnya terisi: abu-abu bergaris, tidak bisa diklik; rentang yang melewati tanggal itu dipotong/ditolak.
- Jika tiap tanggal masih ada sisa tetapi tidak ada satu unit yang kosong penuh → pesan terpecah + saran tanggal/mobil lain.
- Paket 24 jam memblokir tanggal ambil dan tanggal kembali.
- Server mengecek ulang bentrok dalam transaksi saat admin menekan Konfirmasi (konfirmasi kedua ditolak 409).
- Masa sewa lewat / dibatalkan / selesai → unit otomatis tersedia lagi.
- Harga liburan mengalahkan harga biasa; musim bisa diisi angka atau "Harga menyesuaikan".
- Data pribadi pelanggan hanya lewat API admin (401 tanpa cookie sesi).

## Data contoh (bisa diedit di admin)

- Harga weekend = weekday + 50rb, 24 jam = weekday + 100rb (berlabel "contoh").
- Stok: Brio 5, Avanza/Xenia 3, lainnya 2.
- Musim Lebaran 1448 H: 5–17 Mar 2027, harga menyesuaikan.
- Skenario: H+5..H+7 semua Avanza/Xenia terisi, Brio terisi 4 dari 5; H+12 semua Innova terisi.

## Hasil uji

- `npm run test:api`: 61/61 lulus (stok, terpecah, konfirmasi, bentrok, 24 jam, harga, keamanan admin, reset demo).
- Uji browser: booking dari HP → WhatsApp terbuka dengan pesan lengkap → konfirmasi admin → stok SOLD di halaman pelanggan; konfirmasi bentrok ditolak dengan rincian; tampilan 360px & desktop diperiksa.

## Membuka di VS Code & menjalankan di komputer sendiri

1. Buka folder proyek ini (`arjuna/`) di VS Code. Butuh **Node.js 24** (minimal 22.13) — database memakai `node:sqlite` bawaan Node.
2. Buka terminal VS Code lalu jalankan `npm install` (sekali saja).
3. Jalankan seperti versi online:
   - `npm run build` — build frontend ke `dist/`
   - `npm start` — server di `http://localhost:3000` (frontend + API). Database `data/arjuna.db` dibuat otomatis saat pertama kali jalan.
4. Saat mengembangkan tampilan (hot reload): terminal A `npm run dev:api` (API di port 3001), terminal B `npm run dev` (Vite di `http://localhost:3000`, otomatis memanggil API).
5. `npm run test:api` menjalankan 61 uji otomatis terhadap server yang sedang jalan di port 3000 (data demo di-reset di awal dan akhir uji).

Catatan: skrip `scripts/build_assets.py` (pengolahan foto) opsional dan butuh Python + Pillow; hasilnya sudah ada di `public/img`.
