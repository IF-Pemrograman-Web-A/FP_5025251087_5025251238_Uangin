# Design

## Arsitektur Sistem

- **Frontend:** React (Vite) + Tailwind CSS, berkomunikasi dengan backend melalui REST API (JSON & `multipart/form-data`).
- **Backend:** PHP (Native/Modular) dengan PDO MySQL, manajemen sesi berbasis PHP Session, dan konfigurasi dari file `.env`.
- **Database:** MySQL dengan 4 tabel utama (`users`, `wallets`, `categories`, `transactions`).
- **Media Storage:** File foto struk disimpan di folder `uploads/` dengan nama file unik, sedangkan path-nya disimpan di kolom `transactions.receipt_image`.
- **Offline Storage (A1):** Service Worker untuk caching aset statis dan IndexedDB untuk antrean transaksi offline.

## API Endpoints

Semua endpoint selain `register.php` dan `login.php` wajib melewati `requireAuth()` (balas `401` jika belum login) dan memfilter query berdasarkan `$_SESSION['user_id']`.

| Method | Endpoint | Content-Type | Deskripsi | Req |
| :--- | :--- | :--- | :--- | :--- |
| POST | `api/register.php` | `application/json` | Daftar akun baru (`name`, `email`, `password`) | F1, R1 |
| POST | `api/login.php` | `application/json` | Login dan mulai sesi (`email`, `password`) | F1, R1 |
| POST | `api/logout.php` | - | Mengakhiri sesi login | F1 |
| GET | `api/me.php` | - | Cek sesi aktif dan ambil profil user | F1 |
| GET/POST/PUT/DELETE | `api/wallets.php` | `application/json` | CRUD dompet milik user (`?id=` untuk PUT/DELETE) | F2, R1 |
| GET/POST/PUT/DELETE | `api/categories.php` | `application/json` | CRUD kategori milik user (`?id=` untuk PUT/DELETE) | F3, R1 |
| GET | `api/transactions.php` | - | Ambil transaksi dengan filter `?wallet_id=&category_id=&start_date=&end_date=` | F6, R1 |
| POST | `api/transactions.php` | `multipart/form-data` | Tambah transaksi + opsional upload `receipt_image` + update saldo | F4, F5, R4 |
| POST | `api/transactions.php?id=` | `multipart/form-data` | Edit transaksi (`_method=PUT`) + opsional ganti struk + sesuaikan saldo | F4, F5, R4 |
| DELETE | `api/transactions.php?id=` | - | Hapus transaksi, kembalikan saldo dompet, hapus file struk | F4, F5, R4 |
| GET | `api/summary.php` | - | Total saldo, pemasukan, pengeluaran, data per kategori, per bulan, per hari | F7, R1 |

## Data Storage (Database MySQL)

1. **`users`**: `id` (PK), `name`, `email` (UNIQUE), `password_hash`, `created_at`
2. **`wallets`**: `id` (PK), `user_id` (FK -> `users.id`), `name`, `type` (`ENUM('tunai','bank','ewallet')`), `balance` (`DECIMAL(15,2)`), `color`, `created_at`
3. **`categories`**: `id` (PK), `user_id` (FK -> `users.id`), `name`, `type` (`ENUM('masuk','keluar')`), `color`, `created_at`
4. **`transactions`**: `id` (PK), `user_id` (FK -> `users.id`), `wallet_id` (FK -> `wallets.id`), `category_id` (FK -> `categories.id`, `ON DELETE RESTRICT`), `amount` (`DECIMAL(15,2)`), `type` (`ENUM('masuk','keluar')`), `note`, `receipt_image`, `transaction_date`, `created_at`

<img width="515" height="471" alt="Transaction_Physical_Export-2026-12-08_17-03" src="https://github.com/user-attachments/assets/13c6245c-ed4e-496a-903e-7e4d7d29e954" />

Aturan penyimpanan:
- Perubahan transaksi (`POST`, edit, `DELETE`) dan pembaruan `wallets.balance` wajib dibungkus dalam PDO Transaction (`beginTransaction()`, `commit()`, `rollBack()`) agar saldo selalu konsisten.
- File `.env` menyimpan `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `FRONTEND_URL`, dan `UPLOAD_MAX_SIZE`, serta tidak di-commit ke Git (R2).

## Code Structure

### Backend (`api/`)
| File | Tugas | Req |
| :--- | :--- | :--- |
| `api/db.php` | Membaca `.env`, inisialisasi koneksi PDO, header CORS, dan helper respons JSON | R1, R2 |
| `api/auth.php` | Helper `requireAuth()` untuk validasi sesi login dan isolasi `user_id` | F1 |
| `api/upload.php` | Validasi gambar struk (JPG/PNG/WEBP, MIME type, ukuran maksimal 2MB), simpan ke `uploads/`, hapus file lama | F6, R2, R4 |
| `api/register.php` | Registrasi pengguna baru, cek email unik, `password_hash()` | F1 |
| `api/login.php` | Login pengguna, verifikasi `password_verify()`, `session_regenerate_id()`, mulai sesi | F1 |
| `api/logout.php` | Hancurkan sesi dan hapus cookie sesi | F1 |
| `api/me.php` | Cek sesi aktif dan kembalikan data user yang sedang login | F1 |
| `api/wallets.php` | CRUD dompet (`GET`, `POST`, `PUT`, `DELETE`) khusus milik `user_id` aktif | F2, R1 |
| `api/categories.php` | CRUD kategori (`GET`, `POST`, `PUT`, `DELETE`), balas `409` jika masih dipakai transaksi | F3, R1 |
| `api/transactions.php` | CRUD transaksi + filter(`wallet_id`, `category_id`, `start_date`, `end_date`), update saldo atomik, dan kelola struk | F4, F5, F6, R1, R4 |
| `api/summary.php` | Hitung `total_balance`, `total_income`, `total_expense`, agreasiasi `by_category`, `by_month`, dan `by_day` | F7, R1 |

### Frontend (`frontend/`)
| Folder / File | Tugas | Req |
| :--- | :--- | :--- |
| `src/App.jsx` | Pengaturan routing (react-router-dom) dan proteksi halaman login | R2, R5, R6 |
| `src/services/api.js` | Wrapper `fetch`/Axios dengan `credentials: 'include'` dan base URL dari `.env` | R2, R6 |
| `src/context/AuthContext.jsx` | State global sesi user dan proteksi route | F1, R6 |
| `src/components/Layout.jsx` | Kerangka navigasi responsif (sidebar/navbar untuk HP, tablet, desktop) | R2, R3, A2 |
| `src/components/ConfirmModal.jsx` | Modal konfirmasi hapus yang bisa diakses via keyboard | R6, A2 |
| `src/components/Toast.jsx` | Notifikasi pesan sukses/error tanpa reload | R6 |
| `src/pages/AuthPage.jsx` | Halaman Login dan Daftar | F1, R3 |
| `src/pages/DashboardPage.jsx` | Kartu angka ringkasan dan grafik per kategori/bulan | F7, R3 |
| `src/pages/WalletsPage.jsx` | Daftar dompet, form tambah/edit, modal konfirmasi hapus | F2, R3, R6 |
| `src/pages/CategoriesPage.jsx` | Daftar kategori, color picker, form tambah/edit/hapus | F3, R3, R6 |
| `src/pages/TransactionsPage.jsx` | Daftar transaksi, filter dompet/kategori/tanggal, form transaksi + upload & preview struk | F4, F5, F6, R3, R4, R6 |
| `src/utils/offlineSync.js` | Penyimpanan transaksi offline di IndexedDB dan sinkronisasi otomatis | A1 |
| `public/manifest.json` & `public/sw.js` | Konfigurasi PWA (installable) dan Service Worker + cache | A1 |

## Format Respons & Output

- **Format JSON API:**
  - Sukses: `{ "success": true, "message": "...", "data": ... }`
  - Gagal: `{ "success": false, "message": "...", "errors": { ... } }`
- **Format Nominal UI:** Selalu menggunakan pemisah ribuan titik (`Rp15.000`).
- **Aksesibilitas (A2):** Semua input memiliki `<label>`, gambar struk memiliki `alt`, modal dapat ditutup dengan tombol `Esc`, dan seluruh navigasi mendukung keyboard.

## Batasan

- Satu transaksi saat ini hanya mendukung satu foto struk (tidak multi-upload).
- Fitur transfer antar dompet belum memiliki tabel khusus; pengguna dapat mencatatnya secara manual sebagai transaksi keluar dan masuk.
- Upload foto struk saat mode offline belum disinkronkan secara otomatis (hanya data teks transaksi yang diantrekan di IndexedDB).