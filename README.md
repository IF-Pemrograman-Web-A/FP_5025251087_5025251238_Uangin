# Uangin — Personal Finance Tracker

**Uangin** adalah aplikasi web (PWA) pencatatan keuangan pribadi untuk mengelola dompet, kategori kustom, dan transaksi harian secara real-time maupun offline.
![Prototype Image](docs/Prototype.png)
- **Live Demo (Frontend):** https://fp-5025251087-5025251238-uangin.vercel.app
- **API Base URL (Backend):** https://fp50252510875025251238uangin-production.up.railway.app/api
- **Video Demo Project URL:** https://youtu.be/zDkudiZULKQ  
Laporan lengkap dapat diakses [di sini](docs/Laporan%20Final%20Project.pdf).

---

## Deskripsi & Fitur Utama

- **Autentikasi Pengguna:** Registrasi, login, logout, dan manajemen sesi berbasis cookie (`HttpOnly`, `SameSite=None`).
- **Manajemen Dompet (Wallets):** Tambah, edit, dan pantau saldo dari beberapa sumber dana (Tunai, Bank, E-Wallet).
- **Kategori Kustom:** Buat dan kelola kategori pemasukan maupun pengeluaran sesuai kebutuhan.
- **Pencatatan Transaksi:** Catat pemasukan dan pengeluaran lengkap dengan nominal, catatan, tanggal, serta lampiran bukti transaksi (opsional).
- **Progressive Web App (PWA):** Mendukung instalasi di perangkat dan sinkronisasi data offline.

### Tech Stack

| Layer | Teknologi | Hosting / Deployment |
| :--- | :--- | :--- |
| **Frontend** | React (Vite), Tailwind CSS, Lucide React | Vercel |
| **Backend** | PHP (PDO), Apache (Docker) | Railway |
| **Database** | MySQL | Aiven |

---

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ WALLETS : "memiliki"
    USERS ||--o{ CATEGORIES : "memiliki"
    USERS ||--o{ TRANSACTIONS : "mencatat"
    WALLETS ||--o{ TRANSACTIONS : "digunakan pada"
    CATEGORIES ||--o{ TRANSACTIONS : "mengelompokkan"

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password
        timestamp created_at
    }

    WALLETS {
        int id PK
        int user_id FK
        varchar name
        decimal balance
        timestamp created_at
    }

    CATEGORIES {
        int id PK
        int user_id FK
        varchar name
        enum type "income / expense"
        timestamp created_at
    }

    TRANSACTIONS {
        int id PK
        int user_id FK
        int wallet_id FK
        int category_id FK
        enum type "income / expense"
        decimal amount
        text note
        date transaction_date
        varchar receipt_path
        timestamp created_at
    }
```

---

## Dokumentasi API Endpoint

Semua endpoint menggunakan base URL:

[https://fp50252510875025251238uangin-production.up.railway.app/api](https://fp50252510875025251238uangin-production.up.railway.app/api)

### 1. Autentikasi

| Method | Endpoint | Deskripsi | Auth |
| :--- | :--- | :--- | :---: |
| `POST` | `/register.php` | Mendaftarkan akun pengguna baru (`name`, `email`, `password`). | Tidak |
| `POST` | `/login.php` | Masuk ke akun dan membuat sesi cookie (`email`, `password`). | Tidak |
| `GET` | `/me.php` | Mengambil data profil pengguna yang sedang login. | Ya |
| `POST` | `/logout.php` | Menghapus sesi login pengguna. | Ya |

### 2. Dompet (Wallets)

| Method | Endpoint | Deskripsi | Auth |
| :--- | :--- | :--- | :---: |
| `GET` | `/wallets.php` | Mengambil semua daftar dompet milik pengguna. | Ya |
| `POST` | `/wallets.php` | Menambahkan dompet baru. | Ya |
| `PUT` | `/wallets.php` | Memperbarui nama atau saldo dompet. | Ya |
| `DELETE` | `/wallets.php` | Menghapus dompet berdasarkan ID. | Ya |

### 3. Kategori (Categories)

| Method | Endpoint | Deskripsi | Auth |
| :--- | :--- | :--- | :---: |
| `GET` | `/categories.php` | Mengambil semua daftar kategori pemasukan & pengeluaran. | Ya |
| `POST` | `/categories.php` | Menambahkan kategori kustom baru. | Ya |
| `DELETE` | `/categories.php` | Menghapus kategori berdasarkan ID. | Ya |

### 4. Transaksi (Transactions)

| Method | Endpoint | Deskripsi | Auth |
| :--- | :--- | :--- | :---: |
| `GET` | `/transactions.php` | Mengambil riwayat transaksi pengguna. | Ya |
| `POST` | `/transactions.php` | Mencatat transaksi baru (otomatis memperbarui saldo dompet). | Ya |
| `PUT` | `/transactions.php` | Mengubah detail transaksi yang sudah ada. | Ya |
| `DELETE` | `/transactions.php` | Menghapus transaksi berdasarkan ID. | Ya |

---

## Struktur Direktori

```text
.
├── api/            # Endpoint REST API (PHP Native + PDO)
├── database/       # File skema SQL & seed data
├── frontend/       # Source code React + Vite + Tailwind CSS
├── uploads/        # Penyimpanan file unggahan (bukti transaksi)
└── Dockerfile      # Konfigurasi container PHP/Apache untuk Railway
```

---

## Testing

### Pengujian Fungsional 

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

### Pengujian Performa (Google Lighthouse)

Pengujian dilakukan menggunakan **Chrome DevTools Lighthouse**:

| Aspek | Skor (Desktop) | Skor (Mobile) |
| :--- | :---: | :---: |
| **Performance** | `95/100` | `94/100` |
| **Accessibility** | ` 98100` | `98/100` |
| **Best Practices** | `77/100` | `77/100` |
| **SEO** | `82/100` | `82/100` |

---

### Pengujian Keamanan, Responsivitas & PWA

| Aspek | Skenario Uji | Ekspektasi | Status |
| :--- | :--- | :--- | :---: |
| **Autentikasi API** | Mengakses `/api/me.php` atau `/api/wallets.php` tanpa cookie sesi | Server mengembalikan JSON error (akses ditolak) | Pass |
| **Keamanan Password** | Cek tabel `users` di database Aiven setelah registrasi | Password tersimpan dalam bentuk hash (`password_hash`), bukan plaintext | Pass |
| **CORS Policy** | Request dari domain selain `FRONTEND_URL` | Diblokir oleh kebijakan CORS browser | Pass |
| **Responsivitas** | Uji tampilan pada layar Desktop (1440px) dan Mobile (390px) | Layout menyesuaikan tanpa overflow horizontal | Pass |
| **PWA / Offline** | Aktifkan mode *Offline* di DevTools → reload halaman | Service Worker (`sw.js`) tetap menampilkan antarmuka aplikasi | Pass |

### Pengujian API

Koleksi Postman beserta **12 automated test** tersedia di [`docs/postman.json`](./docs/postman.json)

Opsi 1: via Terminal
Pastikan Node.js sudah terinstal, lalu jalankan perintah berikut dari root proyek:
```bash
npx newman run docs/postman.json
```
|  | executed | failed |
| :--- | :--- | :---: |
| iterations | 1 | 0|
| requests | 8 | 0|
| test-scripts | 8 | 0|
| prerequest-scripts | 1 | 0|
| assertions | 12 | 0 |

Total run duration: 9.4s  
Total data received: 824B (approx)  
Average response time: 1105ms [min: 745ms, max: 1534ms, s.d.: 206ms]  

Opsi 2: via Aplikasi Postman
1. Buka **Postman** → klik **Import** → pilih file `docs/postman.json`.
2. Klik kanan pada koleksi **Uangin API Collection** → pilih **Run collection**.
3. Klik tombol **Run Uangin API Collection** untuk menjalankan seluruh 12 automated test secara berurutan.  
![Postman Result](docs/postman_result.png)
