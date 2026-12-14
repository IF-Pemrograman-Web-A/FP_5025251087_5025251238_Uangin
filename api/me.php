<?php

declare(strict_types=1);

require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonResponse(false, 'Metode HTTP tidak diizinkan. Gunakan GET.', null, 405);
}

$userId = requireAuth();

$stmt = $pdo->prepare('SELECT id, name, email, created_at FROM users WHERE id = ? LIMIT 1');
$stmt->execute([$userId]);
$user = $stmt->fetch();

if (!$user) {
    clearAuthSession();
    jsonResponse(false, 'Sesi tidak valid', null, 401);
}

$user['id'] = (int) $user['id'];

jsonResponse(true, 'Sesi aktif', ['user' => $user], 200);