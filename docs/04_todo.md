# To-Do List

Urutan kerja ini disusun dengan **2 titik sinkronisasi (*Sync Point*)** agar **Zaza** dan **Taqim** bisa bekerja secara paralel tanpa saling menunggu terlalu lama.

## Fase 1: Setup Fondasi & Dokumentasi Awal (Bersama)

* [x] Buat repo Git, buat `.gitignore` (masukkan `.env`, `frontend/.env`, `node_modules/`, dan isi `uploads/*`)
* [x] Susun struktur folder (`docs/`, `api/`, `frontend/`, `database/`, `uploads/.gitkeep`)
* [x] Finalisasi dokumen spesifikasi di `docs/`: `01_requirements.md`, `02_usecases.md`, dan `03_design.md`
* [x] Inisialisasi project React (Vite) + Tailwind CSS di `frontend/`
* [x] Siapkan `.env` lokal masing-masing, lalu jalankan `database/schema.sql` di MySQL lokal (4 tabel: `users`, `wallets`, `categories`, `transactions`)
* [x] Buat `database/seed.sql` berisi 1 akun demo, beberapa dompet, kategori, dan transaksi contoh untuk testing awal
* [x] Buat `api/db.php` (parser `.env`, koneksi PDO, header CORS, handler `OPTIONS` preflight, dan helper `jsonResponse()`)
* [x] Buat `frontend/src/services/api.js` (wrapper `fetch` dengan `credentials: 'include'` dan base URL dari `.env`)

## Fase 2: Auth & Awal Transaksi (Paralel)

Zaza memprioritaskan Auth terlebih dahulu karena semua endpoint lain bergantung pada cek sesi. Sementara itu, Taqim sudah bisa mengerjakan logika transaksi menggunakan data akun dari `seed.sql`.

### Zaza

* [ ] Buat `api/auth.php` (mulai session dan helper `requireAuth()` yang mengembalikan `401` jika belum login)
* [ ] Buat `api/register.php`, `api/login.php`, `api/logout.php`, dan `api/me.php`
* [ ] Buat `src/context/AuthContext.jsx` (state global sesi user via `me.php`), `src/App.jsx` (routing & proteksi route), `src/components/Layout.jsx` (navbar/sidebar responsif), dan `src/pages/AuthPage.jsx`

### Taqim

* [ ] Buat helper upload & validasi gambar struk (`api/upload.php`: cek ekstensi JPG/PNG/WEBP, MIME type, ukuran maksimal 2MB, nama file unik, simpan & hapus file)
* [ ] Mulai buat `api/transactions.php` untuk `GET` (dengan filter `wallet_id`, `category_id`, `start_date`, `end_date`) dan `POST` (`multipart/form-data` + update saldo dompet secara atomik)
* [ ] Buat kerangka `src/pages/TransactionsPage.jsx` untuk daftar transaksi dan form tambah transaksi

## Fase 3: Fitur Inti CRUD (Paralel)

### Zaza

* [ ] Buat komponen bersama `src/components/ConfirmModal.jsx` (support keyboard `Esc`/`Enter`) dan `src/components/Toast.jsx`, lalu push ke `dev` agar langsung bisa dipakai di semua halaman
* [ ] Buat `api/wallets.php` (`GET`, `POST`, `PUT`, `DELETE` — hanya data milik `user_id` login)
* [ ] Buat `src/pages/WalletsPage.jsx` (daftar dompet, kartu total saldo, form tambah/edit, hapus dengan `ConfirmModal`)
* [ ] Buat `api/categories.php` (`GET`, `POST`, `PUT`, `DELETE` — balas `409` jika kategori masih dipakai transaksi)
* [ ] Buat `src/pages/CategoriesPage.jsx` (daftar kategori, color picker, form tambah/edit, hapus dengan `ConfirmModal`)

### Taqim

* [ ] Pasang `requireAuth()` di `api/transactions.php` dan pastikan semua query terisolasi per `user_id`
* [ ] Lengkapi `api/transactions.php` untuk edit (`POST ?id=...` + `_method=PUT`, penyesuaian selisih saldo, ganti/hapus struk) dan `DELETE` (kembalikan saldo dompet + hapus file struk)
* [ ] Lengkapi `src/pages/TransactionsPage.jsx` di dalam `Layout.jsx`: upload & preview foto struk, filter dompet/kategori/rentang tanggal, serta integrasi `ConfirmModal` dan `Toast`

## Fase 4: Ringkasan, Grafik & Polish UI (Paralel)

### Taqim

* [ ] Buat `api/summary.php` (`total_balance`, `total_income`, `total_expense`, `by_category`, `by_month`, `by_day`)
* [ ] Buat `src/pages/DashboardPage.jsx`: kartu angka ringkasan dan grafik per kategori serta per bulan/harian (`recharts`)

### Zaza

* [ ] Hubungkan state antar halaman agar perubahan transaksi/dompet langsung memperbarui UI tanpa reload
* [ ] Pastikan indikator *loading*, pesan `Toast` sukses/gagal, dan *empty state* sudah terpasang merata di seluruh halaman
* [ ] Cek dan rapikan tampilan responsif di HP, tablet, dan desktop

## Fase 5: Kriteria Tambahan — Target Nilai Penuh (Paralel)

Kerjakan fase ini setelah semua fitur wajib (R1–R6) berjalan tanpa bug di lokal.

### Zaza (A1 — Offline / PWA)

* [ ] Buat `frontend/public/manifest.json` + ikon agar aplikasi bisa di-install
* [ ] Buat `frontend/public/sw.js` (Service Worker + cache) agar aplikasi tetap terbuka saat offline
* [ ] Buat `frontend/src/utils/offlineSync.js` untuk menyimpan transaksi offline di **IndexedDB** dan sinkronisasi otomatis saat koneksi kembali online

### Taqim (A3 — Testability)

* [ ] Ekspor koleksi lengkap API ke Postman Collection (`.json`) dan simpan di repo
* [ ] Buat minimal **10 automated test** (frontend dan/atau API)
* [ ] Tulis panduan setup `.env`, database, dan cara menjalankan test di `README.md`

### Bersama (A2 — Accessibility & Sinkronisasi Dokumen)

* [ ] Pastikan semua fitur bisa dioperasikan lewat keyboard (`Tab`, `Enter`, `Esc` pada modal)
* [ ] Lengkapi `label` form, `alt` gambar/struk, dan cek rasio kontras warna
* [ ] Jalankan audit **Lighthouse Accessibility** hingga skor **>= 90**
* [ ] Perbarui `docs/04_design.md` dan `docs/use_cases.md` jika ada perubahan implementasi akhir

## Fase 6: Deploy & Uji Akhir (Bersama)

* [ ] Siapkan hosting/server HTTPS publik dan database MySQL produksi
* [ ] Buat file `.env` produksi langsung di server (tidak di-commit) dan import `database/schema.sql` + `database/seed.sql` (data contoh)
* [ ] Build frontend React (`npm run build`) dan deploy bersama backend PHP
* [ ] Uji end-to-end di URL HTTPS publik: daftar 2 akun berbeda untuk cek isolasi data, tes upload foto struk, filter rentang tanggal, tampilan HP, dan mode offline