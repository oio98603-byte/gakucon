<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $stmt = $pdo->query("
            SELECT
                id,
                sender_role,
                sender_name,
                category,
                email,
                message,
                status,
                created_at
            FROM inquiries
            ORDER BY id DESC
        ");
        $inquiries = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "inquiries" => $inquiries
        ], JSON_UNESCAPED_UNICODE);
        exit();
    }

    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $action = $input['action'] ?? '';
        $id = $input['id'] ?? '';

        if ($action === 'resolve' && $id !== '') {
            $stmt = $pdo->prepare("UPDATE inquiries SET status = '対応済み' WHERE id = :id");
            $stmt->execute([':id' => $id]);
            echo json_encode(["success" => true], JSON_UNESCAPED_UNICODE);
            exit();
        }
    }

    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "不正なリクエストです。"
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "処理に失敗しました。",
        "inquiries" => []
    ], JSON_UNESCAPED_UNICODE);
}