# Hasil Testing

Pengujian dilakukan pada environment produksi:
- **Frontend:** https://fp-5025251087-5025251238-uangin.vercel.app
- **Backend API:** https://fp50252510875025251238uangin-production.up.railway.app/api

---

## 1. Pengujian Fungsional 

| ID | Fitur | Skenario / Input | Ekspektasi | Hasil Aktual | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| TC-01 | Registrasi | Daftar dengan nama, email baru, dan password valid | Akun tersimpan di DB, sesi login aktif, diarahkan ke Dashboard | Sesuai ekspektasi | Pass |
| TC-02 | Registrasi (Negatif) | Daftar dengan email yang sudah terdaftar | Muncul pesan error bahwa email sudah digunakan | Sesuai ekspektasi | Pass |
| TC-03 | Login | Masuk dengan email dan password yang benar | Sesi cookie terbentuk, masuk ke Dashboard | Sesuai ekspektasi | Pass |
| TC-04 | Login (Negatif) | Masuk dengan password salah | Login ditolak dan muncul pesan error | Sesuai ekspektasi | Pass |
| TC-05 | Tambah Dompet | Buat dompet baru (misal: "Tunai", saldo awal `100000`) | Dompet muncul di daftar dengan saldo `Rp100.000` | Sesuai ekspektasi | Pass |
| TC-06 | Tambah Kategori | Buat kategori baru (misal: "Makan", tipe `expense`) | Kategori muncul di pilihan form transaksi | Sesuai ekspektasi | Pass |
| TC-07 | Catat Pengeluaran | Tambah transaksi `expense` nominal `25000` pada dompet "Tunai" | Transaksi tercatat di riwayat, saldo "Tunai" otomatis berkurang menjadi `Rp75.000` | Sesuai ekspektasi | Pass |
| TC-08 | Catat Pemasukan | Tambah transaksi `income` nominal `50000` pada dompet "Tunai" | Transaksi tercatat di riwayat, saldo "Tunai" otomatis bertambah menjadi `Rp125.000` | Sesuai ekspektasi | Pass |
| TC-09 | Hapus Transaksi | Hapus transaksi yang baru dibuat | Transaksi terhapus dan saldo dompet kembali menyesuaikan | Sesuai ekspektasi | Pass |
| TC-10 | Logout | Klik tombol keluar | Sesi cookie dihapus, diarahkan kembali ke halaman Login | Sesuai ekspektasi | Pass |

---

## 2. Pengujian Performa (Google Lighthouse)

Pengujian dilakukan menggunakan **Chrome DevTools Lighthouse**:

| Aspek | Skor (Desktop) | Skor (Mobile) |
| :--- | :---: | :---: |
| **Performance** | `95/100` | `94/100` |
| **Accessibility** | ` 98100` | `98/100` |
| **Best Practices** | `77/100` | `77/100` |
| **SEO** | `82/100` | `82/100` |

---

## 3. Pengujian Keamanan, Responsivitas & PWA

| Aspek | Skenario Uji | Ekspektasi | Status |
| :--- | :--- | :--- | :---: |
| **Autentikasi API** | Mengakses `/api/me.php` atau `/api/wallets.php` tanpa cookie sesi | Server mengembalikan JSON error (akses ditolak) | Pass |
| **Keamanan Password** | Cek tabel `users` di database Aiven setelah registrasi | Password tersimpan dalam bentuk hash (`password_hash`), bukan plaintext | Pass |
| **CORS Policy** | Request dari domain selain `FRONTEND_URL` | Diblokir oleh kebijakan CORS browser | Pass |
| **Responsivitas** | Uji tampilan pada layar Desktop (1440px) dan Mobile (390px) | Layout menyesuaikan tanpa overflow horizontal | Pass |
| **PWA / Offline** | Aktifkan mode *Offline* di DevTools → reload halaman | Service Worker (`sw.js`) tetap menampilkan antarmuka aplikasi | Pass |