<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

$action = $input['action'] ?? 'create';

if ($action === 'delete') {
    $id = $input['id'] ?? '';
    if ($id === '') {
        echo json_encode(["success" => false, "message" => "案件IDが指定されていません。"], JSON_UNESCAPED_UNICODE);
        exit();
    }
    try {
        $stmt = $pdo->prepare("DELETE FROM jobs WHERE id = :id");
        $stmt->execute([':id' => $id]);
        echo json_encode(["success" => true], JSON_UNESCAPED_UNICODE);
    } catch (Exception $e) {
        echo json_encode(["success" => false, "message" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
    }
    exit();
}

$category         = trim((string)($input['category'] ?? 'other'));
$title            = trim((string)($input['title'] ?? ''));
$company          = trim((string)($input['company'] ?? ''));
$reward           = isset($input['reward']) ? (int)$input['reward'] : null;
$deadline         = trim((string)($input['deadline'] ?? ''));
$deliveryDeadline = trim((string)($input['deliveryDeadline'] ?? $deadline));
$detail           = trim((string)($input['detail'] ?? ''));

if ($title === '' || $company === '' || $reward === null || $deadline === '' || $deliveryDeadline === '') {
    echo json_encode(["success" => false, "message" => "必須項目が不足しています。"], JSON_UNESCAPED_UNICODE);
    exit();
}

if ($deliveryDeadline < $deadline) {
    echo json_encode(["success" => false, "message" => "提出期限日は応募締切日以降の日付を指定してください。"], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    $sql = "INSERT INTO jobs (category, title, company, reward, deadline, delivery_deadline, detail)
            VALUES (:category, :title, :company, :reward, :deadline, :delivery_deadline, :detail)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':category'          => $category,
        ':title'             => $title,
        ':company'           => $company,
        ':reward'            => $reward,
        ':deadline'          => $deadline,
        ':delivery_deadline' => $deliveryDeadline,
        ':detail'            => $detail
    ]);

    echo json_encode([
        "success" => true,
        "id" => $pdo->lastInsertId()
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}