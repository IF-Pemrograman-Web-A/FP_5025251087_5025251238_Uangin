<?php

declare(strict_types=1);
require_once __DIR__ . '/auth.php';

$userId = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];

const ALLOWED_CATEGORY_TYPES = ['masuk', 'keluar'];

switch ($method){
    case 'GET':
        handleGetCategories($pdo, $userId);
        break;
    case 'POST':
        handleCreateCategory($pdo, $userId);
        break;
    case 'PUT':
        handleUpdateCategory($pdo, $userId);
        break;
    case 'DELETE':
        handleDeleteCategory($pdo, $userId);
        break;
    default:
        jsonResponse(false, 'Metode HTTP tidak diizinkan.', null, 405);
}

function handleGetCategories(PDO $pdo, int $userId): void
{
    $typeFilter = isset($_GET['type']) ? strtolower(trim((string) $_GET['type'])) : '';

    if($typeFilter != ''){
        if(!in_array($typeFilter, ALLOWED_CATEGORY_TYPES, true)) {
            jsonResponse(false, 'Filter tipe kategori tidak valid', null, 400);
        }

        $stmt = $pdo->prepare(
            'SELECT id, name, type, color, created_at
            FROM categories
            WHERE user_id = ? AND type = ?
            ORDER BY name ASC, id DESC'
        );
        $stmt->execute([$userId, $typeFilter]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT id, name, type, color, created_at
            FROM categories
            WHERE user_id = ?
            ORDER BY name ASC, id DESC'
        );
        $stmt->execute([$userId]);
    }

    $categories = $stmt->fetchAll();

    foreach ($categories as $category) {
        $category['id'] = (int) $category['id'];
    }
    unset($category);

    jsonResponse(true, 'Daftar kategori berhasil diambil', ['categories' => $categories], 200);
}

function handleCreateCategory(PDO $pdo, int $userId): void
{
    $input = getJsonInput();
    $name = trim((string) ($input['name'] ?? ''));
    $type = strtolower(trim((string) ($input['type'] ?? 'keluar')));
    $color = trim((string) ($input['color'] ?? '#3b82f6'));

    $errors = validateCategoryInput($name, $type);
    if(!empty($errors)){
        jsonResponse(false, 'Date kategori tidak valid', null, 422, $errors);
    }
    if(isDuplicateCategory($pdo, $userId, $name, $type)){
        jsonResponse(false, 'Kategori dengan nama dan tipe tersebut sudah ada', null, 409);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO categories (user_id, name, type, color) VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$userId, $name, $type, $color]);

    $id = (int) $pdo->lastInsertId();
    $category = fetchOwnedCategory($pdo, $id, $userId);

    jsonResponse(true, 'Kategori berhasil ditambahkan', ['category' => $category], 201);
}

function handleUpdateCategory(PDO $pdo, int $userId): void
{
    $input = getJsonInput();
    $id = (int) ($_GET['id'] ?? $input['id'] ?? 0);
    if($id <= 0){
        jsonResponse(false, 'ID kategori tidak valid', null, 400);
    }
    $existing = fetchOwnedCategory($pdo, $id, $userId);
    if(!$existing){
        jsonResponse(false, 'Kategori tidak ditemukan', null, 404);
    }
    $name = trim((string) ($input['name'] ?? $existing['name']));
    $type = strtolower(trim((string) ($input['type'] ?? $existing['type'])));
    $color = trim((string) ($input['color'] ?? '#3b82f6'));

    $errors = validateCategoryInput($name, $type);
    if(!empty($errors)){
        jsonResponse(false, 'Data kategori tidak valid', null, 422, $errors);
    }
    if(isDuplicateCategory($pdo, $userId, $name, $type, $id)){
        jsonResponse(false, 'Kategori dengan nama dan tipe tersebut sudah ada', null, 409);
    }

    $stmt = $pdo->prepare(
        'UPDATE categories
        SET name = ?, type = ?, color = ?
        WHERE id = ? AND user_id = ?'
    );
    $stmt->execute([$name, $type, $color, $id, $userId]);

    $updated = fetchOwnedCategory($pdo, $id, $userId);

    jsonResponse(true, 'Kategori berhasil diperbarui', ['category' => $updated], 200);
}

function handleDeleteCategory(PDO $pdo, int $userId): void
{
    $input = getJsonInput();
    $id = (int) ($_GET['id'] ?? $input['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(false, 'ID kategori tidak valid', null, 400);
    }

    $existing = fetchOwnedCategory($pdo, $id, $userId);
    if (!$existing) {
        jsonResponse(false, 'Kategori tidak ditemukan', null, 404);
    }

    $checkStmt = $pdo->prepare(
        'SELECT COUNT(*) FROM transactions WHERE category_id = ? AND user_id = ?'
    );
    $checkStmt->execute([$id, $userId]);
    $usageCount = (int) $checkStmt->fetchColumn();

    if ($usageCount > 0) {
        jsonResponse( false, 'Kategori tidak dapat dihapus karena masih digunakan oleh transaksi', null, 409);
    }

    try {
        $stmt = $pdo->prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            jsonResponse(false, 'Kategori tidak dapat dihapus karena masih digunakan oleh transaksi', null, 409);
        }
        throw $e;
    }

    jsonResponse(true, 'Kategori berhasil dihapus', ['id' => $id], 200);
}

function validateCategoryInput(string $name, string $type): array
{
    $errors = [];

    if ($name === '') {
        $errors['name'] = 'Nama kategori wajib diisi';
    } elseif (mb_strlen($name) > 100) {
        $errors['name'] = 'Nama kategori maksimal 100 karakter';
    }

    if (!in_array($type, ALLOWED_CATEGORY_TYPES, true)) {
        $allowed = implode(', ', ALLOWED_CATEGORY_TYPES);
        $errors['type'] = "Tipe kategori tidak valid ({$allowed})";
    }

    return $errors;
}

function isDuplicateCategory(
    PDO $pdo,
    int $userId,
    string $name,
    string $type,
    ?int $excludeId = null
): bool {
    if ($excludeId !== null) {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM categories
             WHERE user_id = ? AND LOWER(name) = LOWER(?) AND type = ? AND id != ?'
        );
        $stmt->execute([$userId, $name, $type, $excludeId]);
    } else {
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) FROM categories
             WHERE user_id = ? AND LOWER(name) = LOWER(?) AND type = ?'
        );
        $stmt->execute([$userId, $name, $type]);
    }

    return (int) $stmt->fetchColumn() > 0;
}

function fetchOwnedCategory(PDO $pdo, int $id, int $userId): ?array
{
    $stmt = $pdo->prepare(
        'SELECT id, name, type, color, created_at
         FROM categories
         WHERE id = ? AND user_id = ?
         LIMIT 1'
    );
    $stmt->execute([$id, $userId]);
    $category = $stmt->fetch();

    if (!$category) {
        return null;
    }

    $category['id'] = (int) $category['id'];
    return $category;
}