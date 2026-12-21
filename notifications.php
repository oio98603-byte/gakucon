<?php
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . '/db.php';

$method = $_SERVER["REQUEST_METHOD"] ?? "GET";

if ($method === "GET") {
    $role = trim((string)($_GET["role"] ?? "all"));
    $name = trim((string)($_GET["name"] ?? ""));

    if ($role === "" || $role === "all") {
        $stmt = $pdo->query(
            "SELECT id, target_role AS targetRole, target_name AS targetName, message AS text, created_date AS date
             FROM notifications
             ORDER BY created_at DESC, id DESC"
        );
        echo json_encode($stmt->fetchAll(), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($role === "admin") {
        $stmt = $pdo->query(
            "SELECT id, target_role AS targetRole, target_name AS targetName, message AS text, created_date AS date
             FROM notifications
             WHERE target_role = 'admin'
             ORDER BY created_at DESC, id DESC"
        );
        echo json_encode($stmt->fetchAll(), JSON_UNESCAPED_UNICODE);
        exit;
    }

    $sql = "SELECT id, target_role AS targetRole, target_name AS targetName, message AS text, created_date AS date
            FROM notifications
            WHERE (target_role = 'all' OR target_role = :role)
              AND (target_name = '' OR target_name IS NULL OR target_name = :name)
            ORDER BY created_at DESC, id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ":role" => $role,
        ":name" => $name,
    ]);

    echo json_encode($stmt->fetchAll(), JSON_UNESCAPED_UNICODE);
    exit;
}

if ($method === "POST") {
    $raw = file_get_contents("php://input");
    $input = json_decode($raw ?: "{}", true);
    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "不正なJSONリクエストです。"], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $action = trim((string)($input["action"] ?? "create"));

    if ($action === "create") {
        $targetRole = trim((string)($input["targetRole"] ?? "all"));
        if (!in_array($targetRole, ["all", "student", "company", "admin"], true)) {
            $targetRole = "all";
        }
        $targetName = trim((string)($input["targetName"] ?? ""));
        $text = trim((string)($input["text"] ?? ""));
        $date = trim((string)($input["date"] ?? ""));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $date = date("Y-m-d");
        }

        if ($text === "") {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "通知本文が空です。"], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $stmt = $pdo->prepare(
            "INSERT INTO notifications (target_role, target_name, message, created_date)
             VALUES (:target_role, :target_name, :message, :created_date)"
        );
        $stmt->execute([
            ":target_role" => $targetRole,
            ":target_name" => $targetName,
            ":message" => $text,
            ":created_date" => $date,
        ]);

        echo json_encode(["success" => true, "id" => (int)$pdo->lastInsertId()], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === "clear") {
        $role = trim((string)($input["role"] ?? ""));
        $name = trim((string)($input["name"] ?? ""));

        if ($role === "student" || $role === "company" || $role === "admin") {
            $stmt = $pdo->prepare(
                "DELETE FROM notifications
                 WHERE (target_role = 'all' OR target_role = :role)
                   AND (target_name = '' OR target_name IS NULL OR target_name = :name)"
            );
            $stmt->execute([":role" => $role, ":name" => $name]);
        } else {
            $pdo->exec("DELETE FROM notifications");
        }

        echo json_encode(["success" => true], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(400);
    echo json_encode(["success" => false, "message" => "未対応のactionです。"], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "message" => "許可されていないHTTPメソッドです。"], JSON_UNESCAPED_UNICODE);