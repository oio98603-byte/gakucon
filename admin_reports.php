<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT id, target, reporter, reason, status, created_at AS createdAt FROM reports ORDER BY id DESC");
        $reports = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "reports" => $reports], JSON_UNESCAPED_UNICODE);
        exit();
    }

    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $action = $input['action'] ?? '';
        $id = $input['id'] ?? '';

        if ($action === 'resolve' && $id !== '') {
            $stmt = $pdo->prepare("UPDATE reports SET status = '対応済み' WHERE id = :id");
            $stmt->execute([':id' => $id]);
            echo json_encode(["success" => true]);
            exit();
        }
    }

    echo json_encode(["success" => false, "message" => "不正なリクエストです。"]);
} catch (Exception $e) {
    echo json_encode(["success" => false, "reports" => [], "message" => $e->getMessage()]);
}