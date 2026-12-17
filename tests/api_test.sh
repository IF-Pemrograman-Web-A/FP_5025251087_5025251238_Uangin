#!/usr/bin/env bash
# Tes API Uangin (auth, wallets, categories, transactions).
#
# Cara pakai:
#   1. Jalankan server dari root repo:  php -S localhost:8080
#   2. Jalankan:  bash tests/api_test.sh
#
# Variabel opsional (timpa lewat environment):
#   BASE_URL, TEST_EMAIL, TEST_PASSWORD, USER2_EMAIL, USER2_PASSWORD
#
# Exit code 0 kalau semua tes lulus, 1 kalau ada yang gagal, 2 kalau server mati.
# Data uji dibuat sendiri (nama memakai penanda waktu) dan dibersihkan di akhir.

BASE_URL="${BASE_URL:-http://localhost:8080/api}"
TEST_EMAIL="${TEST_EMAIL:-test@test.com}"
TEST_PASSWORD="${TEST_PASSWORD:-test1234}"
USER2_EMAIL="${USER2_EMAIL:-dua@test.com}"
USER2_PASSWORD="${USER2_PASSWORD:-test1234}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UPLOADS="$ROOT/uploads"
TMP="$(mktemp -d)"
C1="$TMP/user1.cookie"
C2="$TMP/user2.cookie"
RUN="$(date +%s)"
JSON='Content-Type: application/json'

W=""; W2=""; W3=""; K=""; K2=""; T=""; T2=""; T3=""
PASS=0
FAIL=0
STATUS=""
BODY=""

# ---------- fungsi bantu ----------

# call <argumen curl...> : isi STATUS (kode HTTP) dan BODY (isi respons)
call() {
    local out
    out="$(curl -s -w $'\n%{http_code}' "$@")"
    STATUS="${out##*$'\n'}"
    BODY="${out%$'\n'*}"
}

ok()  { PASS=$((PASS + 1)); echo "  PASS  $1"; }
bad() { FAIL=$((FAIL + 1)); echo "  FAIL  $1"; echo "        status=$STATUS body=${BODY:0:200}"; }

# expect_status <nama> <regex kode, mis. 400|422>
expect_status() {
    if [[ ! "$STATUS" =~ ^($2)$ ]]; then
        bad "$1 (diharapkan status $2)"
    elif [[ "$STATUS" == 2* && "$BODY" != *'"success":true'* ]]; then
        bad "$1 (format sukses tidak sesuai design: success:true)"
    elif [[ "$STATUS" != 2* && "$BODY" != *'"success":false'* ]]; then
        bad "$1 (format gagal tidak sesuai design: success:false)"
    else
        ok "$1"
    fi
}
expect_has() {
    if [[ "$BODY" == *"$2"* ]]; then ok "$1"; else bad "$1 (respons harus memuat: $2)"; fi
}
expect_lacks() {
    if [[ "$BODY" != *"$2"* ]]; then ok "$1"; else bad "$1 (respons tidak boleh memuat: $2)"; fi
}
# expect_eq <nama> <nilai didapat> <nilai diharapkan>
expect_eq() {
    if [[ "$2" == "$3" ]]; then ok "$1"; else bad "$1 (diharapkan '$3', didapat '$2')"; fi
}
section() { echo; echo "== $1 =="; }

# id pertama di BODY (data.wallet.id, data.category.id, data.id)
first_id() {
    echo "$BODY" | grep -o '"id":"\?[0-9]*' | head -1 | grep -o '[0-9]*$'
}

# saldo bulat sebuah dompet milik user 1, dibaca lewat API
wallet_balance() {
    call -b "$C1" "$BASE_URL/wallets.php"
    echo "$BODY" | grep -o '{[^{}]*}' | grep "\"id\":\"\?$1\"\?[,}]" \
        | grep -o '"balance":"\?[0-9.]*' | grep -o '[0-9.]*$' | awk '{printf "%d", $1}'
}

# jumlah file struk di uploads/ (tanpa .gitkeep)
upload_count() {
    if [ -d "$UPLOADS" ]; then
        ls -1A "$UPLOADS" | grep -v '^\.gitkeep$' | wc -l | tr -d ' '
    else
        echo 0
    fi
}

# nama file struk sebuah transaksi
receipt_of() {
    call -b "$C1" "$BASE_URL/transactions.php?id=$1"
    echo "$BODY" | grep -o '"receipt_image":[^,}]*'
}

# hapus data uji yang masih tersisa (dipanggil otomatis saat keluar)
cleanup() {
    [ -n "$T" ]  && curl -s -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$T"  >/dev/null
    [ -n "$T2" ] && curl -s -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$T2" >/dev/null
    [ -n "$T3" ] && curl -s -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$T3" >/dev/null
    [ -n "$K" ]  && curl -s -b "$C1" -X DELETE "$BASE_URL/categories.php?id=$K"    >/dev/null
    [ -n "$K2" ] && curl -s -b "$C1" -X DELETE "$BASE_URL/categories.php?id=$K2"   >/dev/null
    [ -n "$W" ]  && curl -s -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W"       >/dev/null
    [ -n "$W2" ] && curl -s -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W2"      >/dev/null
    [ -n "$W3" ] && curl -s -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W3"      >/dev/null
    rm -rf "$TMP"
}
trap cleanup EXIT

# ---------- berkas uji ----------
# Berkas kecil ada di tests/fixtures/ (receipt.png/jpg/webp valid, receipt.gif
# ekstensi tidak diizinkan, fake.jpg teks berpura-pura gambar).
# Berkas 3 MB (> batas 2 MB) dibuat sementara supaya tidak membebani repo.
FIX="$ROOT/tests/fixtures"
for f in receipt.png receipt.jpg receipt.webp receipt.gif fake.jpg; do
    if [ ! -f "$FIX/$f" ]; then
        echo "Fixture hilang: $FIX/$f"
        exit 2
    fi
done
head -c 3000000 /dev/urandom > "$TMP/big.png"

call "$BASE_URL/me.php"
if [ -z "$STATUS" ] || [ "$STATUS" = "000" ]; then
    echo "Server tidak terjangkau di $BASE_URL. Jalankan dulu: php -S localhost:8080"
    exit 2
fi

# =====================================================================
section "1. Auth"
# =====================================================================
call "$BASE_URL/me.php";            expect_status "me tanpa login ditolak" 401
call "$BASE_URL/wallets.php";       expect_status "wallets tanpa login ditolak" 401
call "$BASE_URL/categories.php";    expect_status "categories tanpa login ditolak" 401
call "$BASE_URL/transactions.php";  expect_status "transactions tanpa login ditolak" 401

call -X POST "$BASE_URL/login.php" -H "$JSON" \
    -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"salah-$RUN\"}"
expect_status "login password salah ditolak" 401

call "$BASE_URL/login.php";         expect_status "login dengan GET ditolak" 405

call -c "$C1" -X POST "$BASE_URL/login.php" -H "$JSON" \
    -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\"}"
expect_status "login user 1 berhasil" 200

call -b "$C1" "$BASE_URL/me.php"
expect_status "me setelah login" 200
expect_has "me memuat email user 1" "$TEST_EMAIL"

# user 2 untuk tes isolasi data (daftar dulu; boleh sudah ada dari tes sebelumnya)
call -X POST "$BASE_URL/register.php" -H "$JSON" \
    -d "{\"name\":\"User Dua\",\"email\":\"$USER2_EMAIL\",\"password\":\"$USER2_PASSWORD\"}"
call -c "$C2" -X POST "$BASE_URL/login.php" -H "$JSON" \
    -d "{\"email\":\"$USER2_EMAIL\",\"password\":\"$USER2_PASSWORD\"}"
expect_status "login user 2 berhasil" 200

call -X POST "$BASE_URL/register.php" -H "$JSON" \
    -d "{\"name\":\"User Dua\",\"email\":\"$USER2_EMAIL\",\"password\":\"$USER2_PASSWORD\"}"
expect_status "register email kembar ditolak (UC1: 409)" 409

call -X POST "$BASE_URL/register.php" -H "$JSON" -d '{"name":"","email":"bukan-email","password":""}'
expect_status "register input kosong/email salah ditolak (UC1)" "400|422"
call -X POST "$BASE_URL/login.php" -H "$JSON" -d '{"email":"","password":""}'
expect_status "login input kosong ditolak (UC1)" "400|422"

# =====================================================================
section "2. Wallets"
# =====================================================================
call -b "$C1" "$BASE_URL/wallets.php"
expect_status "GET wallets" 200
expect_has "GET wallets memuat data.wallets" '"wallets"'

call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" \
    -d "{\"name\":\"Dompet Tes $RUN\",\"type\":\"bank\",\"balance\":75000}"
expect_status "POST wallet utama" 201
W="$(first_id)"
[ -n "$W" ] && ok "id wallet utama terbaca ($W)" || bad "id wallet utama tidak terbaca"

call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" \
    -d "{\"name\":\"Dompet Dua $RUN\",\"type\":\"tunai\",\"balance\":10000,\"color\":\"#112233\"}"
expect_status "POST wallet kedua" 201
W2="$(first_id)"
call -b "$C1" "$BASE_URL/wallets.php"
expect_has "wallet menyimpan dan mengembalikan warna (F2)" '"color":"#112233"'

call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" -d '{"name":"","type":"bank","balance":0}'
expect_status "wallet nama kosong ditolak" 422
call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" -d '{"name":"A","type":"kripto","balance":0}'
expect_status "wallet tipe salah ditolak" 422
call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" -d '{"name":"A","type":"other","balance":0}'
expect_status "wallet tipe di luar tunai/bank/ewallet ditolak (design)" 422
call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" -d '{"name":"A","type":"bank","balance":-5}'
expect_status "wallet saldo negatif ditolak" 422
call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" -d '{"name":"A","type":"bank","balance":"abc"}'
expect_status "wallet saldo bukan angka ditolak" 422

call -b "$C1" -X PUT "$BASE_URL/wallets.php?id=$W" -H "$JSON" \
    -d "{\"name\":\"Dompet Edit $RUN\",\"type\":\"bank\",\"balance\":75000}"
expect_status "PUT wallet" 200
expect_has "PUT wallet memuat nama baru" "Dompet Edit $RUN"
call -b "$C1" -X PUT "$BASE_URL/wallets.php?id=9999" -H "$JSON" -d '{"name":"A","type":"bank","balance":1}'
expect_status "PUT wallet tidak ada" 404
call -b "$C1" -X PUT "$BASE_URL/wallets.php?id=abc" -H "$JSON" -d '{"name":"A"}'
expect_status "PUT wallet id tidak valid" 400
call -b "$C1" -X PATCH "$BASE_URL/wallets.php?id=$W"
expect_status "wallets metode PATCH ditolak" 405

call -b "$C2" "$BASE_URL/wallets.php"
expect_lacks "user 2 tidak melihat wallet user 1" "Dompet Edit $RUN"
call -b "$C2" -X PUT "$BASE_URL/wallets.php?id=$W" -H "$JSON" -d '{"name":"Curi","type":"bank","balance":1}'
expect_status "user 2 tidak bisa edit wallet user 1" 404
call -b "$C2" -X DELETE "$BASE_URL/wallets.php?id=$W"
expect_status "user 2 tidak bisa hapus wallet user 1" 404

# =====================================================================
section "3. Categories"
# =====================================================================
call -b "$C1" "$BASE_URL/categories.php"
expect_status "GET categories" 200
expect_has "GET categories memuat data.categories" '"categories"'
call -b "$C1" "$BASE_URL/categories.php?type=masuk"
expect_status "filter type=masuk" 200
expect_lacks "filter masuk tidak memuat keluar" '"type":"keluar"'
call -b "$C1" "$BASE_URL/categories.php?type=keluar"
expect_status "filter type=keluar" 200
expect_lacks "filter keluar tidak memuat masuk" '"type":"masuk"'
call -b "$C1" "$BASE_URL/categories.php?type=salah"
expect_status "filter type tidak valid" 400

CAT_NAME="Kategori Tes $RUN"
CAT_LOWER="$(echo "$CAT_NAME" | tr 'A-Z' 'a-z')"
call -b "$C1" -X POST "$BASE_URL/categories.php" -H "$JSON" -d "{\"name\":\"$CAT_NAME\",\"type\":\"keluar\"}"
expect_status "POST category keluar" 201
K="$(first_id)"
[ -n "$K" ] && ok "id kategori terbaca ($K)" || bad "id kategori tidak terbaca"

call -b "$C1" -X POST "$BASE_URL/categories.php" -H "$JSON" -d "{\"name\":\"$CAT_LOWER\",\"type\":\"keluar\"}"
expect_status "kategori kembar (beda huruf) ditolak" 409
call -b "$C1" -X POST "$BASE_URL/categories.php" -H "$JSON" -d "{\"name\":\"$CAT_NAME\",\"type\":\"masuk\",\"color\":\"#445566\"}"
expect_status "nama sama beda tipe diizinkan" 201
K2="$(first_id)"
call -b "$C1" "$BASE_URL/categories.php"
expect_has "kategori menyimpan dan mengembalikan warna (F3)" '"color":"#445566"'

call -b "$C1" -X POST "$BASE_URL/categories.php" -H "$JSON" -d '{"name":"","type":"keluar"}'
expect_status "kategori nama kosong ditolak" 422
call -b "$C1" -X POST "$BASE_URL/categories.php" -H "$JSON" -d '{"name":"A","type":"salah"}'
expect_status "kategori tipe salah ditolak" 422

call -b "$C1" -X PUT "$BASE_URL/categories.php?id=$K" -H "$JSON" -d "{\"name\":\"Kategori Edit $RUN\"}"
expect_status "PUT category" 200
call -b "$C1" -X PUT "$BASE_URL/categories.php?id=9999" -H "$JSON" -d '{"name":"A"}'
expect_status "PUT category tidak ada" 404
call -b "$C2" -X PUT "$BASE_URL/categories.php?id=$K" -H "$JSON" -d '{"name":"Curi"}'
expect_status "user 2 tidak bisa edit category user 1" 404
call -b "$C2" -X DELETE "$BASE_URL/categories.php?id=$K"
expect_status "user 2 tidak bisa hapus category user 1" 404

# =====================================================================
section "4. Transactions"
# =====================================================================
BASE_UP="$(upload_count)"
expect_eq "saldo awal wallet utama" "$(wallet_balance "$W")" "75000"

call -b "$C1" -X POST "$BASE_URL/transactions.php" \
    -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1000 -F note="tes-$RUN"
expect_status "POST transaksi tanpa struk" 201
T="$(first_id)"
[ -n "$T" ] && ok "id transaksi terbaca ($T)" || bad "id transaksi tidak terbaca"
expect_eq "saldo setelah keluar 1000" "$(wallet_balance "$W")" "74000"

call -b "$C1" -X POST "$BASE_URL/transactions.php" \
    -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=500 -F receipt_image=@"$FIX/receipt.png"
expect_status "POST transaksi dengan struk" 201
T2="$(first_id)"
expect_eq "file struk tersimpan" "$(upload_count)" "$((BASE_UP + 1))"
expect_eq "saldo setelah keluar 500" "$(wallet_balance "$W")" "73500"

call -b "$C1" "$BASE_URL/transactions.php"
expect_status "GET semua transaksi" 200
expect_has "daftar memuat transaksi baru" "tes-$RUN"
call -b "$C1" "$BASE_URL/transactions.php?id=$T"
expect_status "GET transaksi per id" 200
expect_has "detail memuat nominal" '"amount":"1000.00"'
call -b "$C1" "$BASE_URL/transactions.php?wallet_id=$W"
expect_status "filter wallet_id" 200
expect_lacks "filter wallet tidak memuat wallet lain" "\"wallet_id\":$W2"
call -b "$C1" "$BASE_URL/transactions.php?category_id=$K"
expect_status "filter category_id" 200
call -b "$C1" "$BASE_URL/transactions.php?start_date=2020-01-01&end_date=2099-12-31"
expect_status "filter rentang tanggal" 200
call -b "$C1" "$BASE_URL/transactions.php?start_date=2099-01-01&end_date=2099-12-31"
expect_status "filter tanpa hasil tetap 200 (UC5)" 200
expect_has "filter tanpa hasil mengembalikan daftar kosong" '"data":[]'
call -b "$C1" "$BASE_URL/transactions.php?start_date=2026-02-31"
expect_status "tanggal mustahil ditolak" "400|422"
call -b "$C1" "$BASE_URL/transactions.php?start_date=2026-07-01&end_date=2026-06-01"
expect_status "start_date > end_date ditolak" "400|422"

call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id=9999 -F category_id="$K" -F type=keluar -F amount=1000
expect_status "dompet tidak ada ditolak" "404|422"
call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id="$W" -F category_id="$K" -F type=masuk -F amount=1000
expect_status "jenis beda dari kategori ditolak" 422
call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1e3
expect_status "nominal format 1e3 ditolak" "400|422"
call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=-5
expect_status "nominal negatif ditolak" "400|422"
call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1000 -F receipt_image=@"$FIX/fake.jpg"
expect_status "struk palsu ditolak (UC4: 400)" 400
call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1000 -F receipt_image=@"$TMP/big.png"
expect_status "struk > 2 MB ditolak (UC4: 400)" 400
call -b "$C1" -X POST "$BASE_URL/transactions.php" -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1000 -F receipt_image=@"$FIX/receipt.gif"
expect_status "ekstensi gif ditolak (UC4: 400)" 400
expect_eq "validasi gagal tidak meninggalkan file" "$(upload_count)" "$((BASE_UP + 1))"
expect_eq "validasi gagal tidak mengubah saldo" "$(wallet_balance "$W")" "73500"

# format struk yang diizinkan (R4): JPG dan WEBP (PNG sudah diuji di atas)
for ext in jpg webp; do
    call -b "$C1" -X POST "$BASE_URL/transactions.php" \
        -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1 -F receipt_image=@"$FIX/receipt.$ext"
    expect_status "struk .$ext diterima" 201
    TX="$(first_id)"
    if [ -n "$TX" ]; then
        call -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$TX"
        expect_status "hapus transaksi uji .$ext" 200
    fi
done
expect_eq "uploads bersih setelah tes format" "$(upload_count)" "$((BASE_UP + 1))"
expect_eq "saldo tetap setelah tes format" "$(wallet_balance "$W")" "73500"

# edit nominal: saldo harus ikut menyesuaikan
call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=2000
expect_status "edit nominal 1000 -> 2000" 200
expect_eq "saldo setelah edit nominal" "$(wallet_balance "$W")" "72500"
call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=masuk -F amount=2000
expect_status "edit jenis tidak cocok kategori ditolak" 422
expect_eq "saldo tetap setelah edit ditolak" "$(wallet_balance "$W")" "72500"

# ganti dan hapus struk
RECEIPT_BEFORE="$(receipt_of "$T2")"
call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T2" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=500 -F receipt_image=@"$FIX/receipt.png"
expect_status "edit ganti struk" 200
RECEIPT_AFTER="$(receipt_of "$T2")"
[ "$RECEIPT_BEFORE" != "$RECEIPT_AFTER" ] && ok "nama file struk berubah" || bad "nama file struk tidak berubah"
expect_eq "jumlah file tetap (struk lama terhapus)" "$(upload_count)" "$((BASE_UP + 1))"

call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T2" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=500 -F remove_receipt=1
expect_status "edit hapus struk" 200
expect_eq "file struk terhapus dari uploads" "$(upload_count)" "$BASE_UP"
expect_eq "receipt_image menjadi null" "$(receipt_of "$T2")" '"receipt_image":null'

# tanggal
call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=2000 -F transaction_date="2026-06-15T10:00"
expect_status "edit tanggal" 200
call -b "$C1" "$BASE_URL/transactions.php?id=$T"
expect_has "tanggal berubah" '"transaction_date":"2026-06-15 10:00:00"'
call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=2000
expect_status "edit tanpa tanggal" 200
call -b "$C1" "$BASE_URL/transactions.php?id=$T"
expect_has "tanggal lama dipertahankan" '"transaction_date":"2026-06-15 10:00:00"'

# pindah dompet: efek lama dibatalkan di dompet lama, efek baru diterapkan di dompet baru
call -b "$C1" -X POST "$BASE_URL/transactions.php?id=$T" \
    -F _method=PUT -F wallet_id="$W2" -F category_id="$K" -F type=keluar -F amount=2000
expect_status "pindah transaksi ke dompet lain" 200
expect_eq "saldo dompet lama pulih" "$(wallet_balance "$W")" "74500"
expect_eq "saldo dompet baru berkurang" "$(wallet_balance "$W2")" "8000"

call -b "$C1" -X POST "$BASE_URL/transactions.php?id=9999" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1
expect_status "edit transaksi tidak ada" 404
call -b "$C1" -X PATCH "$BASE_URL/transactions.php?id=$T"
expect_status "metode PATCH ditolak" 405

# isolasi user 2
call -b "$C2" "$BASE_URL/transactions.php"
expect_lacks "user 2 tidak melihat transaksi user 1" "tes-$RUN"
call -b "$C2" -X DELETE "$BASE_URL/transactions.php?id=$T"
expect_status "user 2 tidak bisa hapus transaksi user 1" 404
call -b "$C2" -X POST "$BASE_URL/transactions.php?id=$T" \
    -F _method=PUT -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1
expect_status "user 2 tidak bisa edit transaksi user 1" "404|422"
call -b "$C2" -X POST "$BASE_URL/transactions.php" \
    -F wallet_id="$W" -F category_id="$K" -F type=keluar -F amount=1
expect_status "user 2 tidak bisa pakai wallet user 1" "404|422"

# =====================================================================
section "5. Hapus dan integritas"
# =====================================================================
call -b "$C1" -X DELETE "$BASE_URL/categories.php?id=$K"
expect_status "kategori yang dipakai tidak bisa dihapus" 409

# Dompet berisi transaksi dites pada dompet terpisah supaya tidak merusak tes lain.
# Design tidak menyebut aturan ini; kode wallets.php bermaksud membalas 409.
call -b "$C1" -X POST "$BASE_URL/wallets.php" -H "$JSON" \
    -d "{\"name\":\"Dompet Tiga $RUN\",\"type\":\"ewallet\",\"balance\":1000}"
W3="$(first_id)"
call -b "$C1" -X POST "$BASE_URL/transactions.php" \
    -F wallet_id="$W3" -F category_id="$K" -F type=keluar -F amount=100
T3="$(first_id)"
call -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W3"
expect_status "dompet yang punya transaksi tidak bisa dihapus (409)" 409
if [ "$STATUS" = "200" ]; then W3=""; T3=""; fi

call -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$T"
expect_status "hapus transaksi 1" 200
T=""
expect_eq "saldo dompet kedua kembali" "$(wallet_balance "$W2")" "10000"
call -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$T2"
expect_status "hapus transaksi 2" 200
T2=""
expect_eq "saldo dompet utama kembali" "$(wallet_balance "$W")" "75000"
expect_eq "uploads kembali seperti semula" "$(upload_count)" "$BASE_UP"
call -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=9999"
expect_status "hapus transaksi tidak ada" 404
if [ -n "$T3" ]; then
    call -b "$C1" -X DELETE "$BASE_URL/transactions.php?id=$T3"; expect_status "hapus transaksi dompet ketiga" 200; T3=""
fi
if [ -n "$W3" ]; then
    call -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W3"; expect_status "hapus dompet ketiga" 200; W3=""
fi

call -b "$C1" -X DELETE "$BASE_URL/categories.php?id=$K";  expect_status "hapus kategori 1" 200; K=""
call -b "$C1" -X DELETE "$BASE_URL/categories.php?id=$K2"; expect_status "hapus kategori 2" 200; K2=""
call -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W2";    expect_status "hapus dompet kedua" 200; W2=""
DEL_W="$W"
call -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$W";     expect_status "hapus dompet utama" 200; W=""
call -b "$C1" -X DELETE "$BASE_URL/wallets.php?id=$DEL_W"; expect_status "hapus dompet dua kali" 404

# =====================================================================
section "6. Summary (F7) dan logout"
# =====================================================================
call "$BASE_URL/summary.php"
if [ "$STATUS" = "404" ]; then
    echo "  SKIP  api/summary.php belum dibuat"
else
    expect_status "summary tanpa login ditolak" 401
    call -b "$C1" "$BASE_URL/summary.php"
    expect_status "GET summary" 200
    for key in total_balance total_income total_expense by_category by_month by_day; do
        expect_has "summary memuat $key (design)" "\"$key\""
    done
fi

call -b "$C1" -X POST "$BASE_URL/logout.php"
expect_status "logout" 200
call -b "$C1" "$BASE_URL/me.php"
expect_status "me setelah logout ditolak" 401

# ---------- ringkasan ----------
echo
echo "Hasil: $PASS lulus, $FAIL gagal"
[ "$FAIL" -eq 0 ]
