<?php

declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$userId = requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonResponse(false, 'Metode HTTP tidak diizinkan.', null, 405);
}

// --Validasi filter (opsional): wallet_id, start_date, end_date--
$walletId = null;
if (isset($_GET['wallet_id']) && $_GET['wallet_id'] !== '') {
    $walletId = filter_var($_GET['wallet_id'], FILTER_VALIDATE_INT);
    if ($walletId === false || $walletId <= 0) {
        jsonResponse(false, 'Filter wallet_id tidak valid', null, 422);
    }
}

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
if ($start !== '' && $end !== '' && $start > $end) {
    jsonResponse(false, 'Tanggal awal tidak boleh lebih besar dari tanggal akhir', null, 422);
}

// --Bagian WHERE yang dipakai semua query transaksi (alias t)--
$where  = ['t.user_id = :user_id'];
$params = [':user_id' => $userId];
if ($walletId !== null) {
    $where[] = 't.wallet_id = :wallet_id';
    $params[':wallet_id'] = $walletId;
}
if ($start !== '') {
    $where[] = 't.transaction_date >= :start_date';
    $params[':start_date'] = $start . ' 00:00:00';
}
if ($end !== '') {
    $where[] = 't.transaction_date < DATE_ADD(:end_date, INTERVAL 1 DAY)'; // end_date inklusif
    $params[':end_date'] = $end;
}
$whereSql = implode(' AND ', $where);

// --1. Total saldo = jumlah saldo dompet (ikut filter dompet, bukan filter tanggal)--
$sql = 'SELECT COALESCE(SUM(balance), 0) AS total FROM wallets WHERE user_id = :user_id';
$walletParams = [':user_id' => $userId];
if ($walletId !== null) {
    $sql .= ' AND id = :wallet_id';
    $walletParams[':wallet_id'] = $walletId;
}
$stmt = $pdo->prepare($sql);
$stmt->execute($walletParams);
$totalBalance = (float) $stmt->fetchColumn();

// --2. Total pemasukan dan pengeluaran--
$stmt = $pdo->prepare(
    "SELECT
        COALESCE(SUM(CASE WHEN t.type = 'masuk'  THEN t.amount END), 0) AS income,
        COALESCE(SUM(CASE WHEN t.type = 'keluar' THEN t.amount END), 0) AS expense
     FROM transactions t
     WHERE $whereSql"
);
$stmt->execute($params);
$totals = $stmt->fetch();

// --3. Per kategori--
$stmt = $pdo->prepare(
    "SELECT c.id, c.name, c.type, c.color, SUM(t.amount) AS total
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE $whereSql
     GROUP BY c.id, c.name, c.type, c.color
     ORDER BY total DESC"
);
$stmt->execute($params);
$byCategory = array_map(static fn(array $r): array => [
    'id'    => (int) $r['id'],
    'name'  => $r['name'],
    'type'  => $r['type'],
    'color' => $r['color'],
    'total' => (float) $r['total'],
], $stmt->fetchAll());

// --4. Per bulan--
$stmt = $pdo->prepare(
    "SELECT DATE_FORMAT(t.transaction_date, '%Y-%m') AS month,
            COALESCE(SUM(CASE WHEN t.type = 'masuk'  THEN t.amount END), 0) AS income,
            COALESCE(SUM(CASE WHEN t.type = 'keluar' THEN t.amount END), 0) AS expense
     FROM transactions t
     WHERE $whereSql
     GROUP BY month
     ORDER BY month ASC"
);
$stmt->execute($params);
$byMonth = array_map(static fn(array $r): array => [
    'month'   => $r['month'],
    'income'  => (float) $r['income'],
    'expense' => (float) $r['expense'],
], $stmt->fetchAll());

// --5. Per hari (tanpa filter tanggal: 30 hari terakhir saja agar grafik tetap terbaca)--
$dayWhere  = $whereSql;
$dayParams = $params;
if ($start === '' && $end === '') {
    $dayWhere .= ' AND t.transaction_date >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)';
}
$stmt = $pdo->prepare(
    "SELECT DATE(t.transaction_date) AS day,
            COALESCE(SUM(CASE WHEN t.type = 'masuk'  THEN t.amount END), 0) AS income,
            COALESCE(SUM(CASE WHEN t.type = 'keluar' THEN t.amount END), 0) AS expense
     FROM transactions t
     WHERE $dayWhere
     GROUP BY day
     ORDER BY day ASC"
);
$stmt->execute($dayParams);
$byDay = array_map(static fn(array $r): array => [
    'day'     => $r['day'],
    'income'  => (float) $r['income'],
    'expense' => (float) $r['expense'],
], $stmt->fetchAll());

jsonResponse(true, 'Ringkasan berhasil diambil', [
    'total_balance' => $totalBalance,
    'total_income'  => (float) $totals['income'],
    'total_expense' => (float) $totals['expense'],
    'by_category'   => $byCategory,
    'by_month'      => $byMonth,
    'by_day'        => $byDay,
]);
