<?php

declare(strict_types=1);
require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Metode HTTP tidak diizinkan. Gunakan POST.', null, 405);
}

$input = getJsonInput();
$email = strtolower(trim((string) ($input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');

$errors = [];
if ($email === '') {
    $errors['email'] = 'Email tidak boleh kosong.';
} else
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Format email tidak valid.';
} else
if (mb_strlen($email) > 200) {
    $errors['email'] = 'Email tidak boleh lebih dari 200 karakter.';
}

if ($password === '') {
    $errors['password'] = 'Password tidak boleh kosong.';
}

if (!empty($errors)) {
    jsonResponse(false, 'Data login tidak valid.', null, 422, $errors);
}

$stmt = $pdo->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    jsonResponse(false, 'Email atau password salah.', null, 401);
}

$safeUser = [
    'id' => (int) $user['id'],
    'name' => (string) $user['name'],
    'email' => (string) $user['email'],
];

setAuthSession($safeUser);
jsonResponse(true, 'Login berhasil.', ['user' => $safeUser], 200);