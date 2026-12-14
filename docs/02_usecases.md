# Use Cases

Aturan umum:
- Nominal ditampilkan dengan format Rupiah menggunakan titik sebagai pemisah ribuan, misalnya `Rp15.000`.
- Semua aksi selain Register dan Login wajib memiliki sesi login aktif; jika belum login, API mengembalikan `401 Unauthorized` dan frontend mengarahkan ke halaman Login.
- Setiap aksi berlangsung tanpa reload halaman (R6) dengan indikator loading dan notifikasi toast.

## UC1: Register & Login (Autentikasi Pengguna)
- **Actor:** Pengguna
- **Requirement:** F1, R1, R6
- **Main steps:**
  1. Pengguna membuka halaman Daftar/Login lalu mengisi form (`name`, `email`, `password` untuk daftar; `email`, `password` untuk login).
  2. Frontend mengirim request ke `POST api/register.php` atau `POST api/login.php`.
  3. Backend memvalidasi input, mengecek keunikan email (saat daftar), melakukan hashing/verifikasi password (`password_hash` / `password_verify`), lalu memulai sesi (`session_regenerate_id`).
  4. Frontend menerima data user, menyimpannya ke state aplikasi, dan mengarahkan pengguna ke Dashboard.
- **Wrong input:**
  - Field wajib kosong atau format email tidak valid: menampilkan pesan `"Mohon lengkapi semua kolom dengan format yang benar"`.
  - Email sudah terdaftar saat registrasi: API balas `409`, UI menampilkan `"Email sudah terdaftar"`.
  - Email atau password salah saat login: API balas `401`, UI menampilkan `"Email atau password salah"`.

## UC2: Manage Wallets (Kelola Dompet)
- **Actor:** Pengguna
- **Requirement:** F2, R1, R6
- **Main steps:**
  1. Pengguna membuka halaman Dompet untuk melihat daftar dompet dan total saldo keseluruhan (`GET api/wallets.php`).
  2. Pengguna menambah atau mengedit dompet dengan mengisi nama, jenis (`tunai`, `bank`, `ewallet`), saldo, dan warna (`POST` / `PUT api/wallets.php`).
  3. Untuk menghapus dompet, pengguna menekan tombol Hapus, menyetujui modal konfirmasi, lalu frontend memanggil `DELETE api/wallets.php?id={id}`.
  4. Daftar dompet dan total saldo langsung diperbarui tanpa reload.
- **Wrong input:**
  - Nama dompet kosong atau jenis tidak valid: menampilkan pesan `"Nama dan jenis dompet wajib diisi"`.
  - Saldo bukan angka atau bernilai negatif saat input tidak valid: menampilkan pesan `"Saldo harus berupa angka yang valid"`.

## UC3: Manage Categories (Kelola Kategori)
- **Actor:** Pengguna
- **Requirement:** F3, R1, R6
- **Main steps:**
  1. Pengguna membuka halaman Kategori untuk melihat daftar kategori pemasukan dan pengeluaran (`GET api/categories.php`).
  2. Pengguna menambah atau mengedit kategori dengan mengisi nama, jenis (`masuk` atau `keluar`), dan warna (`POST` / `PUT api/categories.php`).
  3. Untuk menghapus kategori, pengguna menekan tombol Hapus dan menyetujui modal konfirmasi (`DELETE api/categories.php?id={id}`).
  4. Daftar kategori langsung diperbarui tanpa reload.
- **Wrong input:**
  - Nama kategori kosong atau jenis bukan `masuk`/`keluar`: menampilkan pesan `"Nama dan jenis kategori wajib diisi"`.
  - Kategori masih digunakan oleh transaksi: API balas `409 Conflict`, UI menampilkan `"Kategori tidak dapat dihapus karena masih digunakan pada transaksi"`.

## UC4: Manage Transactions & Receipt (Kelola Transaksi & Foto Struk)
- **Actor:** Pengguna
- **Requirement:** F4, F5, R1, R4, R6
- **Main steps:**
  1. Pengguna membuka form Tambah/Edit Transaksi lalu memilih dompet, kategori, jenis (`masuk`/`keluar`), nominal, tanggal, catatan (opsional), dan mengunggah foto struk (opsional).
  2. Frontend mengirim `multipart/form-data` ke `POST api/transactions.php` (atau `POST api/transactions.php?id={id}` dengan `_method=PUT` untuk edit).
  3. Backend memvalidasi input dan file gambar (ekstensi JPG/PNG/WEBP, MIME valid, maksimal 2MB), menyimpan file ke folder `uploads/`, lalu menyimpan transaksi dan memperbarui saldo dompet dalam satu transaksi database atomik.
  4. Untuk menghapus transaksi, pengguna menyetujui modal konfirmasi (`DELETE api/transactions.php?id={id}`); backend mengembalikan saldo dompet dan menghapus file foto struk terkait.
  5. Daftar transaksi dan saldo dompet diperbarui tanpa reload, dengan notifikasi toast sukses.
- **Wrong input:**
  - Nominal <= 0 atau bukan angka: menampilkan pesan `"Nominal harus berupa angka lebih dari 0"`.
  - Dompet atau kategori tidak dipilih / bukan milik user: menampilkan pesan `"Dompet atau kategori tidak valid"`.
  - Format file bukan JPG/PNG/WEBP atau ukuran > 2MB: API balas `400`, UI menampilkan `"Foto struk harus berformat JPG/PNG/WEBP dengan ukuran maksimal 2MB"`.

## UC5: Filter Transactions (Filter Daftar Transaksi)
- **Actor:** Pengguna
- **Requirement:** F6, R1, R6
- **Main steps:**
  1. Pengguna memilih filter dompet, kategori, dan/atau rentang tanggal (`start_date` – `end_date`) pada halaman Transaksi.
  2. Frontend memanggil `GET api/transactions.php?wallet_id=&category_id=&start_date=&end_date=`.
  3. Daftar transaksi menampilkan hasil yang sesuai beserta preview foto struk jika ada.
- **Wrong input:**
  - `start_date` lebih besar dari `end_date`: menampilkan pesan `"Tanggal awal tidak boleh lebih besar dari tanggal akhir"`.
  - Tidak ada transaksi yang cocok: menampilkan *empty state* `"Belum ada transaksi yang sesuai dengan filter"`.

## UC6: View Summary & Charts (Lihat Ringkasan & Grafik)
- **Actor:** Pengguna
- **Requirement:** F7, R1, R3, R6
- **Main steps:**
  1. Pengguna membuka halaman Dashboard (dapat disertai filter dompet atau rentang tanggal).
  2. Frontend memanggil `GET api/summary.php`.
  3. Aplikasi menampilkan 3 kartu angka (Total Saldo, Total Pemasukan, Total Pengeluaran) serta grafik ringkasan per kategori dan per bulan/harian.
- **Wrong input:**
  - Belum ada data transaksi: kartu angka menampilkan `Rp0` dan area grafik menampilkan *empty state* `"Belum ada data transaksi untuk ditampilkan"`.

## UC7: Offline Mode & Sync (Mode Offline & Sinkronisasi)
- **Actor:** Pengguna
- **Requirement:** A1
- **Main steps:**
  1. Saat koneksi internet terputus, aplikasi tetap dapat dibuka melalui Service Worker + cache.
  2. Pengguna mencatat transaksi baru saat offline; frontend menyimpan data tersebut ke **IndexedDB** dengan status `pending`.
  3. Saat koneksi internet kembali online, aplikasi otomatis mengirim data `pending` ke `POST api/transactions.php`, memperbarui daftar transaksi, dan membersihkan antrean IndexedDB.
- **Wrong input:**
  - Sinkronisasi gagal karena sesi habis (`401`): aplikasi meminta pengguna login ulang sebelum melanjutkan sinkronisasi.