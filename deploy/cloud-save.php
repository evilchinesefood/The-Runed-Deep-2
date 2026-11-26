<?php
declare(strict_types=1);

// Install beside index.html, two directories below the hosting account's home.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
umask(0077);

function respond(int $status, object $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_THROW_ON_ERROR);
    exit;
}

function reject(int $status): never {
    respond($status, (object) []);
}

function isCampaign($state): bool {
    return is_object($state) && ($state->version ?? null) === 1
        && is_array($state->mine->map ?? null) && is_object($state->hero ?? null)
        && is_array($state->pack ?? null);
}

try {
    $token = $_SERVER['HTTP_X_RD2_PAIR'] ?? '';
    if (!preg_match('/\A[0-9a-f]{64}\z/', $token)) reject(403);
    $directory = dirname(__DIR__, 2) . '/.rd2-campaigns/' . hash('sha256', $token);
    if (!is_dir($directory)) reject(403);

    $method = $_SERVER['REQUEST_METHOD'];
    if ($method !== 'GET' && $method !== 'PUT') {
        header('Allow: GET, PUT');
        reject(405);
    }
    if ($method === 'PUT') {
        $limit = 4 * 1024 * 1024;
        if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) reject(413);
        $body = file_get_contents('php://input', false, null, 0, $limit + 1);
        if ($body === false) reject(500);
        if (strlen($body) > $limit) reject(413);
        $update = json_decode($body);
        if (!is_int($update->revision ?? null) || $update->revision < 0
            || !isCampaign($update->state ?? null)) reject(400);
    }

    // Keep the lock on a stable file while replacing campaign.json atomically.
    $lock = fopen($directory . '/campaign.lock', 'c');
    if (!$lock || !flock($lock, $method === 'GET' ? LOCK_SH : LOCK_EX)) reject(500);
    $file = $directory . '/campaign.json';
    $current = (object) ['revision' => 0, 'state' => null];
    if (file_exists($file)) {
        $current = json_decode(file_get_contents($file), false, 512, JSON_THROW_ON_ERROR);
        if (!is_int($current->revision ?? null) || $current->revision < 0
            || !property_exists($current, 'state')
            || !($current->state === null && $current->revision === 0 || isCampaign($current->state))) reject(500);
    }
    if ($method === 'GET') respond(200, $current);
    if ($update->revision !== $current->revision) respond(409, (object) ['revision' => $current->revision]);

    $revision = $current->revision + 1;
    $bytes = json_encode(['revision' => $revision, 'state' => $update->state], JSON_THROW_ON_ERROR);
    $temporary = $file . '.tmp';
    if (file_put_contents($temporary, $bytes) !== strlen($bytes) || !rename($temporary, $file)) {
        if (is_file($temporary)) unlink($temporary);
        reject(500);
    }
    respond(200, (object) ['revision' => $revision]);
} catch (Throwable $error) {
    reject(500);
}
