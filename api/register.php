<?php

declare(strict_types=1);
require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(false, 'Metode HTTP tidak diizinkan. Gunakan POST.', null, 405);
}

$input = getJsonInput();
$name = trim((string) ($input['name'] ?? ''));
$email = strtolower(trim((string) ($input['email'] ?? '')));
$password = (string) ($input['password'] ?? '');
$errors = [];

// cek nama
if ($name === '') {
    $errors['name'] = 'Nama tidak boleh kosong.';
} else
if (mb_strlen($name) > 100) {
    $errors['name'] = 'Nama tidak boleh lebih dari 100 karakter.';
}

// cek email
if ($email === '') {
    $errors['email'] = 'Email tidak boleh kosong.';
} else
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Format email tidak valid.';
} else
if (mb_strlen($email) > 200) {
    $errors['email'] = 'Email tidak boleh lebih dari 200 karakter.';
}

// cek password
if (strlen($password) < 8) {
    $errors['password'] = 'Password harus minimal 8 karakter.';
}

if (!empty($errors)) {
    jsonResponse(false, 'Data registrasi tidak valid.', null, 422, $errors);
}

$stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
if ($stmt->fetch()) {
    jsonResponse(false, 'Email sudah terdaftar. Silakan gunakan email lain.', null, 409, [
        'email' => 'Email sudah terdaftar. Silakan gunakan email lain.',
    ]);
}

$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$insert = $pdo->prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
$insert->execute([$name, $email, $passwordHash]);

$user = [
    'id' => (int) $pdo->lastInsertId(),
    'name' => $name,
    'email' => $email,
];

setAuthSession($user);
jsonResponse(true, 'Registrasi berhasil.', ['user' => $user], 201);