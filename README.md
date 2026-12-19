# Uangin — Personal Finance Tracker

**Uangin** adalah aplikasi web (PWA) pencatatan keuangan pribadi untuk mengelola dompet, kategori kustom, dan transaksi harian secara real-time maupun offline.

- **Live Demo (Frontend):** https://fp-5025251087-5025251238-uangin.vercel.app
- **API Base URL (Backend):** https://fp50252510875025251238uangin-production.up.railway.app/api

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

```text
[https://fp50252510875025251238uangin-production.up.railway.app/api](https://fp50252510875025251238uangin-production.up.railway.app/api)
```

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