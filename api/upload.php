<?php

declare(strict_types=1);


// Helper foto struk (F5,R4) upload
function hasReceipt() : bool
{
    return isset($_FILES['receipt_image']) && $_FILES['receipt_image']['error'] !== UPLOAD_ERR_NO_FILE;
}

// return null kalau valid, atau string error
function validateReceipt(array $file): ?string
{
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
        return 'Foto struk harus berformat JPG/PNG/WEBP dengan ukuran maksimal 2MB';
    }
    return null;
}

// acak nama, fungsi: tidak bentrok & tidak bisa ditebak
function receiptName(array $file): string
{
    $ext  = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    return bin2hex(random_bytes(16)) . '.' . ($ext === 'jpeg' ? 'jpg' : $ext);
}

function receiptPath(string $name): string
{
    return dirname(__DIR__) . '/uploads/' . $name;
}

function deleteReceipt(?string $name): void
{
    if ($name !== null && preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $name)) {
        $path = receiptPath($name);
        if(is_file($path)){
            unlink($path);
        }
    }
}
