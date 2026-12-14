<?php

declare(strict_types=1);
require_once __DIR__ . '/db.php';

function startSecureSession(): void
{
    if (PHP_SAPI === 'cli' || session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    $isHttps = (
        (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ||
        (($_SERVER['SERVER_PORT'] ?? null) === '443') ||
        (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
    );

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'domain' => '',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();
}

startSecureSession();

function getCurrentUserId(): ?int
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    return (int) $_SESSION['user_id'];
}

function requireAuth(): int
{
    $userId = getCurrentUserId();
    if ($userId === null) {
        jsonResponse(false, 'Sesi tidak valid atau belum login. Silakan login terlebih dahulu.', null, 401);
    }
    return $userId;
}

function setAuthSession(array $user): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
    }

    $_SESSION['user_id'] = (int) $user['id'];
    $_SESSION['user_name'] = (string) $user['name'];
    $_SESSION['user_email'] = (string) $user['email'];
}

function clearAuthSession(): void
{
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(), 
            '', 
            time() - 42000, 
            $params['path'], 
            $params['domain'], 
            $params['secure'], 
            $params['httponly']
        );

        if (session_status() === PHP_SESSION_ACTIVE) {
            session_destroy();
        }
    }
}
