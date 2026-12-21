<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'POSTメソッドのみ許可されています。'], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode(file_get_contents('php://input') ?: '{}', true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => '不正なJSONリクエストです。'], JSON_UNESCAPED_UNICODE);
    exit;
}

$reporterRole = trim((string)($input['reporterRole'] ?? 'guest'));
if (!in_array($reporterRole, ['student', 'company', 'guest'], true)) {
    $reporterRole = 'guest';
}

$reporterName = mb_substr(trim((string)($input['reporterName'] ?? '匿名')), 0, 100);
$targetType   = mb_substr(trim((string)($input['targetType'] ?? '案件')), 0, 50);
$targetName   = mb_substr(trim((string)($input['targetName'] ?? '')), 0, 200);
$reason       = mb_substr(trim((string)($input['reason'] ?? '')), 0, 100);
$description  = trim((string)($input['description'] ?? ''));

if ($targetName === '' || $reason === '' || $description === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => '対象名・通報種別・通報内容を入力してください。'], JSON_UNESCAPED_UNICODE);
    exit;
}

$targetLabel = $targetType !== '' ? "[{$targetType}] {$targetName}" : $targetName;

try {
    $stmt = $pdo->prepare(
        'INSERT INTO reports (reporter_role, reporter, target_type, target, reason, description, status)
         VALUES (:reporter_role, :reporter, :target_type, :target, :reason, :description, :status)'
    );
    $stmt->execute([
        ':reporter_role' => $reporterRole,
        ':reporter'      => $reporterName !== '' ? $reporterName : '匿名',
        ':target_type'   => $targetType,
        ':target'        => $targetLabel,
        ':reason'        => $reason,
        ':description'   => $description,
        ':status'        => '未対応',
    ]);

    echo json_encode([
        'success' => true,
        'id' => (int)$pdo->lastInsertId(),
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => '通報の登録に失敗しました。'], JSON_UNESCAPED_UNICODE);
}