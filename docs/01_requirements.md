# Requirements

## Kebutuhan Fungsional

| ID | Requirement |
| :--- | :--- |
| F1 | Pengguna dapat mendaftar, login, dan logout; setiap akun hanya dapat melihat dan mengelola datanya sendiri (isolasi data) |
| F2 | Pengguna dapat melakukan CRUD dompet (tunai, bank, e-wallet) lengkap dengan saldo awal dan warna |
| F3 | Pengguna dapat melakukan CRUD kategori pemasukan dan pengeluaran (contoh: makan, transport, gaji) beserta warna |
| F4 | Pengguna dapat melakukan CRUD catatan transaksi pemasukan dan pengeluaran yang otomatis memperbarui saldo dompet |
| F5 | Pengguna dapat mengunggah, melihat, mengganti, dan menghapus foto struk pada catatan transaksi dengan validasi file |
| F6 | Pengguna dapat memfilter daftar transaksi berdasarkan dompet, kategori, dan rentang tanggal (`start_date` – `end_date`) |
| F7 | Pengguna dapat melihat kartu angka ringkasan (total saldo, total pemasukan, total pengeluaran) serta grafik ringkasan per kategori dan per bulan/harian |

## Kriteria Wajib

| ID | Kriteria | Deskripsi |
| :--- | :--- | :--- |
| R1 | Implement CRUD | Create, Read, Update, Delete melalui REST API + database MySQL |
| R2 | Modular | Kode dipisah rapi per tugas/modul; file `.env` tidak di-commit ke Git |
| R3 | Responsive | Tampilan rapi dan nyaman digunakan di HP, tablet, dan desktop |
| R4 | Media Support | Unggah dan tampilkan gambar foto struk dengan validasi ekstensi, MIME, dan ukuran |
| R5 | Framework-based | Frontend menggunakan React + Tailwind/Bootstrap, backend menggunakan PHP |
| R6 | Interactivity | Semua aksi berjalan tanpa reload halaman; tersedia indikator loading, pesan toast, dan modal konfirmasi |
| R7 | Deployability | Aplikasi dapat diakses online di URL publik HTTPS lengkap dengan data contoh (*seed data*) |

## Kriteria Tambahan

| ID | Kriteria | Deskripsi |
| :--- | :--- | :--- |
| A1 | Offline-capability | Mendukung PWA (`manifest.json`, dapat di-install), Service Worker + cache, serta simpan transaksi offline di IndexedDB lalu sinkronkan saat online |
| A2 | Accessibility-friendly | Semua fitur dapat diakses via keyboard, memiliki label form, `alt` gambar, kontras warna memadai, dan skor Lighthouse Accessibility >= 90 |
| A3 | Testability | Tersedia koleksi API (Postman), minimal 10 automated test, dan panduan cara menjalankan test di `README.md` |