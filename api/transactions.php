<?php

declare(strict_types=1);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/upload.php';
require_once __DIR__ . '/auth.php';

$userId = requireAuth(); //tes dgn login
$method = $_SERVER['REQUEST_METHOD'];

//id dari URL (?id=5) int kalau valid dan null kalau salah/tidak ada
$hasId = isset($_GET['id']);
$id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
$id = ($id !== false && $id > 0) ? $id : null;

// --Helper Saldo & Kepemilikan--
function updateBalance(PDO $pdo, int $userId, int $walletId, string $type, string $amount, bool $reverse = false): void{
    $sign = (($type=='masuk')!== $reverse) ? '+' : '-';
    $stmt = $pdo->prepare("UPDATE wallets SET balance = balance $sign :amount
    WHERE id = :id AND user_Id = :user_id"
    );
    $stmt->execute([':amount' => $amount, ':id' => $walletId, ':user_id' => $userId]);
}

//dompet & kategori harus milik user ini (FOR UPDATE mengunci baris dompet)
// dipanggil di beginTransaction()
function checkWalletAndCategory(PDO $pdo, int $userId, int $walletId, int $categoryId, string $type): void
{
    $stmt = $pdo->prepare('SELECT id FROM wallets WHERE id = :id AND user_id = :user_id FOR UPDATE');
    $stmt->execute([':id' => $walletId, ':user_id' => $userId]);
    $wallet = $stmt->fetch();

    $stmt = $pdo->prepare('SELECT type FROM categories WHERE id = :id AND user_id = :user_id');
    $stmt->execute([':id' => $categoryId, ':user_id' => $userId]);
    $category = $stmt->fetch();

    if ($wallet === false || $category === false) {
        $pdo->rollBack();
        jsonResponse(false, 'Dompet atau kategori tidak valid', null, 422);
    }
    if ($category['type'] !== $type) {
        $pdo->rollBack();
        jsonResponse(false, 'Jenis transaksi harus sama dengan jenis kategori', null, 422);
    }
}

function handleGet(PDO $pdo, int $userId, bool $hasId, ?int $id): void
{
    if($hasId && $id ===null){
        jsonResponse(false, 'ID transaksi tidak valid', null, 422);
    }
    $where = ['t.user_id = :user_id'];
    $params = [':user_id' => $userId];

    if($id !== null) {
        $where[] = 't.id = :id';
        $params[':id'] = $id;
    }
    foreach(['wallet_id', 'category_id'] as $field){
        if(isset($_GET[$field]) && $_GET[$field] !== ''){
            $value = filter_var($_GET[$field],FILTER_VALIDATE_INT);
            if($value === false || $value <= 0) {
                jsonResponse(false, "Filter $field tidak valid", null, 422);
            }
            $where[] = "t.$field=:$field";
            $params[":$field"] = $value;
        }
    }
    // filter tanggal: format YYYY-MM-DD
    $start = $_GET['start_date'] ?? '';
    $end   = $_GET['end_date'] ?? '';
    foreach (['start_date' => $start, 'end_date' => $end] as $name => $value) {
        if ($value !== '') {
            $d = DateTime::createFromFormat('!Y-m-d', $value);
            if ($d === false || $d->format('Y-m-d') !== $value) {
                jsonResponse(false, "Format $name harus YYYY-MM-DD", null, 422);
            }
        }
    }
    if($start!== '' && $end !== '' && $start> $end) {
        jsonResponse(false, 'Tanggal awal tidak boleh lebih besar rdari tanbbal akhir', null, 422);
    }
    if($start !== ''){
        $where[] = 't.transaction_date >= :start_date';
        $params[':start_date'] = $start . ' 00:00:00';
    }
    if ($end !== '') {
        $where[]  = 't.transaction_date < DATE_ADD(:end_date, INTERVAL 1 DAY)'; //end date
        $params[':end_date'] = $end;
    }
    $sql = 'SELECT t.id, t.wallet_id, t.category_id, t.amount,t.type, t.note,
                    t.receipt_image, t.transaction_date,w.name AS wallet_name,
                    c.name AS category_name
                    FROM transactions t
                    JOIN wallets w ON w.id = t.wallet_id
                    JOIN categories c ON c.id = t.category_id
                    WHERE ' . implode(' AND ', $where) . '
                    ORDER BY t.transaction_date DESC, t.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    jsonResponse(true,'Daftar transaksi berhasil diambil', $stmt->fetchAll());
}

// --POST : tambah (dan edit jika $isEdit)--

function  handleSave(PDO $pdo, int $userId, bool $isEdit, ?int $id): void
{
    // form-data masuk ke $_POST
    $walletId   = filter_var($_POST['wallet_id'] ?? null, FILTER_VALIDATE_INT);
    $categoryId = filter_var($_POST['category_id'] ?? null, FILTER_VALIDATE_INT);
    $type       = $_POST['type'] ?? '';
    $amount     = $_POST['amount'] ?? '';
    $note       = trim((string) ($_POST['note'] ?? ''));
    $rawDate    = trim((string) ($_POST['transaction_date'] ?? ''));
    $removeReceipt = ($_POST['remove_receipt'] ?? '') === '1';

    // validasi: jika salah balas 422 lalu berhenti
    if (!preg_match('/^\d{1,13}(\.\d{1,2})?$/', (string) $amount) || (float) $amount <= 0) {
        jsonResponse(false, 'Nominal harus berupa angka lebih dari 0', null, 422);
    }
    if (!$walletId || $walletId < 1 || !$categoryId || $categoryId < 1 || !in_array($type, ['masuk', 'keluar'], true)) {
        jsonResponse(false, 'Dompet atau kategori tidak valid', null, 422);
    }
    if (mb_strlen($note) > 255) {
        jsonResponse(false, 'Catatan maksimal 255 karakter', null, 422);
    }
    // tanggal kosong = NOW() saat tambah, tanggal lama dipertahankan saat edit
    $date = null;
    if ($rawDate !== '') {
        $ts = strtotime($rawDate);   // menerima '2026-12-15T12:00' dari datetime-local
        if ($ts === false) {
            jsonResponse(false, 'Tanggal transaksi tidak valid', null, 422);
        }
        $date = date('Y-m-d H:i:s', $ts);
    }

    // -- file dari multipart masuk ke $_FILES
    $file = null;
    $receiptName = null;
    $savedPath = null;

    if (hasReceipt()) {
        $file = $_FILES['receipt_image'];
        $error = validateReceipt($file);
        if ($error !== null) {
            jsonResponse(false, $error, null, 400);
        }
        $receiptName = receiptName($file);
    }
    // simpan transaksi + ubah saldo + pindahkan file
    $oldFileToDelete = null;
    try {
        $pdo->beginTransaction();

        checkWalletAndCategory($pdo, $userId, $walletId, $categoryId, $type);

        if ($isEdit) {
            // ambil transaksi lama
            $stmt = $pdo->prepare(
                'SELECT wallet_id, amount, type, receipt_image FROM transactions
                 WHERE id = :id AND user_id = :user_id FOR UPDATE'
            );
            $stmt->execute([':id' => $id, ':user_id' => $userId]);
            $old = $stmt->fetch();
            if ($old === false) {
                $pdo->rollBack();
                jsonResponse(false, 'Transaksi tidak ditemukan', null, 404);
            }

            // struk: file baru mengganti, remove_receipt=1 menghapus, selain itu dipertahankan
            $finalReceipt = $old['receipt_image'];
            if ($file !== null) {
                $finalReceipt = $receiptName;
                $oldFileToDelete = $old['receipt_image'];
            } elseif ($removeReceipt) {
                $finalReceipt = null;
                $oldFileToDelete = $old['receipt_image'];
            }

            $stmt = $pdo->prepare(
                'UPDATE transactions
                 SET wallet_id = :wallet_id, category_id = :category_id, amount = :amount, type = :type,
                     note = :note, receipt_image = :receipt_image,
                     transaction_date = COALESCE(:transaction_date, transaction_date)
                 WHERE id = :id AND user_id = :user_id'
            );
            $stmt->execute([
                ':wallet_id'        => $walletId,
                ':category_id'      => $categoryId,
                ':amount'           => $amount,
                ':type'             => $type,
                ':note'             => $note !== '' ? $note : null,
                ':receipt_image'    => $finalReceipt,
                ':transaction_date' => $date,
                ':id'               => $id,
                ':user_id'          => $userId,
            ]);
            $newId = $id;

            // batalkan efek lama pada dompet lama
            updateBalance($pdo, $userId, (int) $old['wallet_id'], $old['type'], $old['amount'], true);
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO transactions (user_id, wallet_id, category_id, amount, type, note, receipt_image, transaction_date)
                 VALUES (:user_id, :wallet_id, :category_id, :amount, :type, :note, :receipt_image, COALESCE(:transaction_date, NOW()))'
            );
            $stmt->execute([
                ':user_id'          => $userId,
                ':wallet_id'        => $walletId,
                ':category_id'      => $categoryId,
                ':amount'           => $amount,
                ':type'             => $type,
                ':note'             => $note !== '' ? $note : null,
                ':receipt_image'    => $receiptName,
                ':transaction_date' => $date,
            ]);
            $newId = (int) $pdo->lastInsertId();
        }

        // terapkan efek baru pada dompet (tambah maupun edit)
        updateBalance($pdo, $userId, $walletId, $type, $amount);

        // pindahkan file paling akhir, sebelum commit
        if ($file !== null) {
            $savedPath = receiptPath($receiptName);
            if (!move_uploaded_file($file['tmp_name'], $savedPath)) {
                throw new RuntimeException('Gagal menyimpan file struk');
            }
        }

        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        if ($savedPath !== null && is_file($savedPath)) {
            unlink($savedPath);   // hapus file yatim kalau database gagal
        }
        error_log('POST transaksi gagal: ' . $e->getMessage());
        jsonResponse(false, 'Terjadi kesalahan pada server', null, 500);
    }

    deleteReceipt($oldFileToDelete);   // struk lama dihapus SETELAH commit

    jsonResponse(
        true,
        $isEdit ? 'Transaksi berhasil diperbarui' : 'Transaksi berhasil ditambahkan',
        ['id' => $newId],
        $isEdit ? 200 : 201
    );
}


// ------DELETE-----------

function handleDelete(PDO $pdo, int $userId, ?int $id): void
{
    if ($id === null) {
        jsonResponse(false, 'ID transaksi tidak valid', null, 422);
    }

    $receiptToDelete = null;
    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'SELECT wallet_id, amount, type, receipt_image FROM transactions
             WHERE id = :id AND user_id = :user_id FOR UPDATE'
        );
        $stmt->execute([':id' => $id, ':user_id' => $userId]);
        $trx = $stmt->fetch();

        if ($trx === false) {
            $pdo->rollBack();
            jsonResponse(false, 'Transaksi tidak ditemukan', null, 404);
        }

        // kembalikan saldo: kebalikan dari saat dibuat
        updateBalance($pdo, $userId, (int) $trx['wallet_id'], $trx['type'], $trx['amount'], true);
        $pdo->prepare('DELETE FROM transactions WHERE id = :id')->execute([':id' => $id]);

        $pdo->commit();
        $receiptToDelete = $trx['receipt_image'];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('DELETE transaksi gagal: ' . $e->getMessage());
        jsonResponse(false, 'Terjadi kesalahan pada server', null, 500);
    }

    deleteReceipt($receiptToDelete);
    jsonResponse(true, 'Transaksi berhasil dihapus');
}


// --------- Panggil Function ------------


if($method === 'GET') {
    handleGet($pdo, $userId, $hasId, $id);
}elseif($method === 'POST'){
    // tambah: POST transactions.php
    // edit  : POST transactions.php?id=5 dengan _method=PUT (workaround multipart)
    $override = $_POST['_method'] ?? '';
    if($override !== '' && $override !== 'PUT') {
        jsonResponse(false, 'Metode belum didukung', null, 405);
    }
    $isEdit = $override === 'PUT';
    if($isEdit && $id ===null){
        jsonResponse(false, 'ID transaksi tidak valid', null, 422);
    }
    if(!$isEdit && $hasId){
        jsonResponse(false, 'Metode belum didukung', null, 405);
    }
    handleSave($pdo, $userId, $isEdit, $id);
}elseif ($method === 'DELETE'){
    handleDelete($pdo, $userId, $id);
}else{
    jsonResponse(false,'Metode Belum didukung', null, 405);
}
