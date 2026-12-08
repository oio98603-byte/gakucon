<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

try {
    $stmt = $pdo->query("SELECT * FROM jobs ORDER BY id DESC");
    $jobs = $stmt->fetchAll();
    echo json_encode($jobs, JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode([]);
}