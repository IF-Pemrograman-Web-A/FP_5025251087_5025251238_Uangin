<?php

declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$userId = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];

const ALLOWED_WALLET_TYPES = ['tunai', 'bank', 'ewallet', 'other'];

switch ($method) {
    case 'GET':
        handleGetWallets($pdo, $userId);
        break;
    case 'POST':
        handleCreateWallet($pdo, $userId);
        break;
    case 'PUT':
        handleUpdateWallet($pdo, $userId);
        break;
    case 'DELETE':
        handleDeleteWallet($pdo, $userId);
        break;
    default:
        jsonResponse(false, 'Metode HTTP tidak diizinkan.', null, 405);
}

function handleGetWallets(PDO $pdo, int $userId): void
{
    $stmt = $pdo->prepare(
        'SELECT id, name, type, balance, created_at
        FROM wallets
        WHERE user_id = ?
        ORDER BY created_at DESC, id DESC'
    );
    $stmt->execute([$userId]);
    $wallets = $stmt->fetchAll();

    foreach ($wallets as $wallet) {
        $wallet['id'] = (int) $wallet['id'];
        $wallet['balance'] = (float) $wallet['balance'];
    }
    unset($wallet);

    jsonResponse(true, 'Daftar dompet berhasil diambil', ['wallets' => $wallets], 200);
}

function handleCreateWallet(PDO $pdo, int $userId): void
{
    $input = getJsonInput();
    $name = trim((string) ($input['name'] ?? ''));
    $type = strtolower(trim((string) ($input['type'] ?? 'tunai')));
    $balanceRaw = $input['balance'] ?? 0;
    
    $errors = validateWalletInput($name, $type, $balanceRaw);
    if(!empty($errors)) {
        jsonResponse(false, 'Data dompet tidak valid', null, 422, $errors);
    }
    if(isDuplicateWallet($pdo, $userId, $name, $type)){
        jsonResponse(false, 'Dompet dengan nama dan tipe tersebut sudah ada', null, 409);
    }
    $balance = (float) $balanceRaw;

    $stmt = $pdo->prepare(
        'INSERT INTO  wallets (user_id, name, type, balance) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$userId, $name, $type, $balance]);

    $id = (int) $pdo->lastInsertID();
    $wallet = fetchOwnedWallet($pdo, $id, $userId);

    jsonResponse(true, 'Daftar berhasil ditambahkan', ['wallet' => $wallet], 201);
}

function handleUpdateWallet(PDO $pdo, int $userId): void
{
    $input = getJsonInput();
    $id = (int) ($_GET['id'] ?? $input['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(false, 'ID domopet tidak valid', null, 400);
    }

    $existing = fetchOwnedWallet($pdo, $id, $userId);
    if (!$existing) {
        jsonResponse(false, 'Dompet tidak ditemukan', null, 404);
    }
    
    $name = trim((string) ($input['name'] ?? $existig['name']));
    $type = strtolower(trim((string) ($input['type'] ?? $existing['type'])));
    $balanceRaw = $input['balance'] ?? $existing['balance'];
    
    $errors = validateWalletInput($name, $type, $balanceRaw);
    if(isDuplicateWallet($pdo, $userId, $name, $type, $id)){
        jsonResponse(false, 'Dompet dengan nama dan tipe tersebut sudah ada', null, 409);
    }
    if (!empty($errors)) {
        jsonResponse(false, 'Data dompet tidak valid', null, 422, $errors);
    }
    $balance = (float) $balanceRaw;

    $stmt = $pdo->prepare(
        'UPDATE wallets
        SET name = ?, type = ?, balance = ?
        WHERE id = ? AND user_id = ?'
    );
    $stmt->execute([$name, $type, $balance, $id, $userId]);

    $updated = fetchOwnedWallet($pdo, $id, $userId);

    jsonResponse(true, 'Dompet berhasil diperbarui', ['wallet' => $updated], 200);
}

function handleDeleteWallet(PDO $pdo, int $userId): void
{
    $input = getJsonInput();
    $id = (int) ($_GET['id'] ?? $input['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(false, 'ID domopet tidak valid', null, 400);
    }

    $existing = fetchOwnedWallet($pdo, $id, $userId);
    if (!$existing) {
        jsonResponse(false, 'Dompet tidak ditemukan', null, 404);
    }

    try {
        $stmt = $pdo->prepare('DELETE FROM wallets WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
    } catch (PDOException $e) {
        if($e->getCode() === '23000'){
            jsonResponse(false, 'Dompet tidak dapat dihapus karena masih memiliki riwayat transaksi', null, 409);
        }
        throw $e;
    }

    jsonResponse(true, 'Dompet berhasil dihapus', ['id' => $id], 200);
}

function validateWalletInput(string $name, string $type, mixed $balanceRaw): array
{
    $errors = [];

    if ($name === ''){
        $errors['name'] = 'Nama dompet wajib diisi';
    } else
    if (mb_strlen($name) > 100) {
        $errors['name'] = 'Nama dompet maksimal 100 karakter';
    }

    if (!in_array($type, ALLOWED_WALLET_TYPES, true)) {
        $errors['type'] = 'Tipe dompet tidak valid (tunai, bank, ewallet, other)';
    }

    if (!is_numeric($balanceRaw) || (float) $balanceRaw < 0) {
        $errors['balance'] = 'Saldo harus berupa angka minimal 0';
    }

    return $errors;
}

function isDuplicateWallet(
    PDO $pdo,
    int $userId,
    string $name,
    string $type,
    ?int $excludeId = null
): bool {
    if ($excludeId !== null) {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM wallets
             WHERE user_id = ? AND LOWER(name) = LOWER(?) AND type = ? AND id != ?'
        );
        $stmt->execute([$userId, $name, $type, $excludeId]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM wallets
             WHERE user_id = ? AND LOWER(name) = LOWER(?) AND type = ?'
        );
        $stmt->execute([$userId, $name, $type]);
    }

    return (int) $stmt->fetchColumn() > 0;
}

function fetchOwnedWallet(PDO $pdo, int $id, int $userId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT id, name, type, balance, created_at
        FROM wallets
        WHERE id = ? AND user_id = ?
        LIMIT 1'
    );
    $stmt->execute([$id, $userId]);
    $wallet = $stmt->fetch();

    if (!$wallet) {
        return null;
    }

    $wallet['id'] = (int) $wallet['id'];
    $wallet['balance'] = (float) $wallet['balance'];

    return $wallet;
}
