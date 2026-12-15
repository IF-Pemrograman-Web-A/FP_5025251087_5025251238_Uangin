<?php

declare(strict_types=1);
require_once __DIR__ . '/db.php';


$userId = 1;    // sementara
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $sql = 'SELECT t.id, t.amount, t.type, t.note, t.receipt_image, t.transaction_date,
                   w.name AS wallet_name, c.name AS category_name
            FROM transactions t
            JOIN wallets w ON w.id = t.wallet_id
            JOIN categories c ON c.id = t.category_id
            WHERE t.user_id = :user_id
            ORDER BY t.transaction_date DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute([':user_id' => $userId]);

    jsonResponse(true, 'Daftar transaksi berhasil diambil', $stmt->fetchAll());

} elseif ($method === 'POST') {
    // untuk multipart/form-data memakai workaround _method: "PUT" untuk spoof
    // edit (POST ?id= + _method=PUT) belum dibuat, jangan sampai jadi transaksi baru
    if (isset($_GET['id']) || isset($_POST['_method'])) {
        jsonResponse(false, 'Edit transaksi belum didukung', null, 405);
    }

    // form-data masuk ke $_POST
    $walletId   = filter_var($_POST['wallet_id'] ?? null, FILTER_VALIDATE_INT);
    $categoryId = filter_var($_POST['category_id'] ?? null, FILTER_VALIDATE_INT);
    $type       = $_POST['type'] ?? '';
    $amount     = $_POST['amount'] ?? '';
    $note       = trim((string) ($_POST['note'] ?? ''));

    // validasi: jika salah balas 422 lalu berhenti
    if (!is_numeric($amount) || (float) $amount <= 0) {
        jsonResponse(false, 'Nominal harus berupa angka lebih dari 0', null, 422);
    }
    if (!$walletId || !$categoryId || !in_array($type, ['masuk', 'keluar'], true)) {
        jsonResponse(false, 'Dompet atau kategori tidak valid', null, 422);
    }

    // -- file dari multipart masuk ke $_FILES
    $file = null;
    $receiptName = null;
    $savedPath = null;

    if (isset($_FILES['receipt_image']) && $_FILES['receipt_image']['error'] !== UPLOAD_ERR_NO_FILE) {
        $file = $_FILES['receipt_image'];

        $allowed = [
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'webp' => 'image/webp',
        ];
        $ext  = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        $mime = $file['error'] === UPLOAD_ERR_OK
            ? (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name'])  // mime dari isi file
            : '';
        if (
            $file['error'] !== UPLOAD_ERR_OK
            || $file['size'] > 2 * 1024 * 1024
            || !isset($allowed[$ext])
            || $allowed[$ext] !== $mime
        ) {
            jsonResponse(false, 'Foto struk harus berformat JPG/PNG/WEBP dengan ukuran maksimal 2MB', null, 400);
        }
        // acak nama, fungsi: tidak bentrok & tidak bisa ditebak
        $receiptName = bin2hex(random_bytes(16)) . '.' . ($ext === 'jpeg' ? 'jpg' : $ext);
    }

    // simpan transaksi + ubah saldo + pindahkan file
    try {
        $pdo->beginTransaction();
        $stmt = $pdo->prepare(
            'INSERT INTO transactions (user_id, wallet_id, category_id, amount, type, note, receipt_image, transaction_date)
             VALUES (:user_id, :wallet_id, :category_id, :amount, :type, :note, :receipt_image, NOW())'
        );
        $stmt->execute([
            ':user_id'       => $userId,
            ':wallet_id'     => $walletId,
            ':category_id'   => $categoryId,
            ':amount'        => $amount,
            ':type'          => $type,
            ':note'          => $note !== '' ? $note : null,
            ':receipt_image' => $receiptName,
        ]);
        $newId = (int) $pdo->lastInsertId();

        $sign = $type === 'masuk' ? '+' : '-';
        $stmt = $pdo->prepare(
            "UPDATE wallets SET balance = balance $sign :amount
             WHERE id = :id AND user_id = :user_id"
        );
        $stmt->execute([':amount' => $amount, ':id' => $walletId, ':user_id' => $userId]);

        // pindahkan file paling akhir, sebelum commit
        if ($file !== null) {
            $savedPath = dirname(__DIR__) . '/uploads/' . $receiptName;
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
    jsonResponse(true, 'Transaksi berhasil ditambahkan', ['id' => $newId], 201);

} elseif ($method === 'DELETE') {
    $id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
    if (!$id) {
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
        $sign = $trx['type'] === 'masuk' ? '-' : '+';
        $pdo->prepare("UPDATE wallets SET balance = balance $sign :amount WHERE id = :id")
            ->execute([':amount' => $trx['amount'], ':id' => $trx['wallet_id']]);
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

    // hapus file struk SETELAH commit (kalau file duluan lalu database gagal, struk hilang percuma)
    if ($receiptToDelete !== null && preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $receiptToDelete)) {
        $path = dirname(__DIR__) . '/uploads/' . $receiptToDelete;
        if (is_file($path)) {
            unlink($path);
        }
    }
    jsonResponse(true, 'Transaksi berhasil dihapus');

} else {
    jsonResponse(false, 'Metode belum didukung', null, 405);
}
