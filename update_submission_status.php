<?php
header("Content-Type: application/json; charset=UTF-8");

// 共通のDB接続ファイルがある場合はそちらを利用（$pdo が作られる想定）
$dbFile = __DIR__ . "/db.php";
if (file_exists($dbFile)) {
    require_once $dbFile;
} else {
    $host = "localhost"; // 別サーバーのMySQLを使う場合のみIPを変更
    $dbname = "gakucon";
    $user = "root";
    $pass = "";

    try {
        $pdo = new PDO(
            "mysql:host={$host};dbname={$dbname};charset=utf8mb4",
            $user,
            $pass,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            ]
        );
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode([
            "success" => false,
            "message" => "データベース接続に失敗しました。"
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

if (($_SERVER["REQUEST_METHOD"] ?? "") !== "POST") {
    http_response_code(405);
    echo json_encode([
        "success" => false,
        "message" => "POSTメソッドのみ許可されています。"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$raw = file_get_contents("php://input");
$input = json_decode($raw ?: "{}", true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "不正なJSONリクエストです。"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$id = trim((string)($input["id"] ?? ""));
$status = trim((string)($input["status"] ?? ""));
$payoutStatus = trim((string)($input["payoutStatus"] ?? ""));

if ($id === "" || $status === "") {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "IDまたはステータスが指定されていません。"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$allowedStatuses = ["確認待ち", "確認済み", "修正依頼"];
if (!in_array($status, $allowedStatuses, true)) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "不正な検収ステータスです。"
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($payoutStatus === "") {
    $payoutStatus = $status === "確認済み"
        ? "報酬確定（本部へ入金待ち）"
        : "未確定（企業検収後に確定）";
}

try {
    // submissions.id は varchar(64) のため文字列のまま一致更新する
    $stmt = $pdo->prepare(
        "UPDATE submissions
         SET status = :status, payout_status = :payout_status
         WHERE id = :id"
    );
    $stmt->execute([
        ":status" => $status,
        ":payout_status" => $payoutStatus,
        ":id" => $id,
    ]);

    echo json_encode([
        "success" => true,
        "affectedRows" => $stmt->rowCount(),
        "status" => $status,
        "payoutStatus" => $payoutStatus
    ], JSON_UNESCAPED_UNICODE);
} catch (PDOException $e) {
    error_log("update_submission_status error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "制作物ステータスの更新に失敗しました。"
    ], JSON_UNESCAPED_UNICODE);
}