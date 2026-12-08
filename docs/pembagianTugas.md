# Pembagian Tugas 

Pembagian per fitur: tiap orang mengerjakan API (PHP) dan tampilan (HTML/JS) untuk fiturnya sendiri.

## Dikerjakan Bersama
- [ ] Buat repo Git, struktur folder (`index.html`, `app.js`, `api/`), dan aturan branch
- [ ] Buat database dan 4 tabel: users, wallets, categories, transactions
- [ ] File `api/db.php` (koneksi PDO) dan format respons JSON yang seragam
- [ ] Gabung (merge), tes alur lengkap, dan perbaikan bug di akhir

## Zaza: Akun, Dompet, Kategori
**Auth**
- [ ] `api/register.php`: validasi, cek email unik, `password_hash()`
- [ ] `api/login.php`: `password_verify()`, `session_regenerate_id()`
- [ ] `api/logout.php` dan `api/me.php`
- [ ] Fungsi cek sesi yang dipakai semua endpoint (balas 401 jika belum login)
- [ ] Halaman login/daftar dan pengecekan `me.php` saat halaman dibuka

**Dompet**
- [ ] `api/wallets.php`: GET, POST, PUT, DELETE
- [ ] UI daftar dompet, form tambah/edit, dan total saldo

**Kategori**
- [ ] `api/categories.php`: GET, POST, PUT, DELETE
- [ ] UI daftar kategori, form tambah/edit, dan pemilih warna

## Taqim: Transaksi, Ringkasan, Grafik
**Transaksi**
- [ ] `api/transactions.php`: GET (dengan filter), POST, PUT, DELETE
- [ ] Saldo dompet ikut diperbarui dalam satu transaksi database
- [ ] UI form catat transaksi (pilih dompet, kategori, nominal, catatan, tanggal)
- [ ] UI daftar transaksi dengan filter dompet, kategori, dan bulan

**Ringkasan dan grafik**
- [ ] `api/summary.php`: total income, total expense, data per kategori dan per hari
- [ ] UI kartu ringkasan (masuk, keluar, selisih)
- [ ] Grafik pengeluaran per kategori dan tren harian

## Urutan Kerja
1. Bersama: repo, database, `db.php`
2. Paralel: Zaza mengerjakan auth lalu dompet dan kategori, Taqim mengerjakan transaksi
3. Taqim melanjutkan ke ringkasan dan grafik
4. Bersama: integrasi, tes, dan perapian tampilan
