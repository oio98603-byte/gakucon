<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

// Render の環境変数 ADMIN_API_KEY を設定すればそちらを優先します
$adminApiKey = getenv('ADMIN_API_KEY') ?: 'change-this-admin-key-2026';

function respond(array $payload, int $statusCode = 200): void {
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function verifyAdminKey(string $expected): bool {
    $provided = $_SERVER['HTTP_X_ADMIN_KEY'] ?? ($_GET['adminKey'] ?? '');
    return $provided !== '' && hash_equals($expected, $provided);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    // 管理サイト用：問い合わせ一覧取得
    if ($method === 'GET') {
        if (!verifyAdminKey($adminApiKey)) {
            respond(['success' => false, 'message' => '認証エラーです。'], 401);
        }

        $statusFilter = trim((string)($_GET['status'] ?? ''));
        $allowedStatuses = ['未対応', '対応中', '対応済み'];

        if ($statusFilter !== '' && in_array($statusFilter, $allowedStatuses, true)) {
            $stmt = $pdo->prepare(
                'SELECT id, sender_role, sender_name, category, email, message, status, created_at
                 FROM inquiries
                 WHERE status = :status
                 ORDER BY created_at DESC, id DESC'
            );
            $stmt->execute([':status' => $statusFilter]);
        } else {
            $stmt = $pdo->query(
                'SELECT id, sender_role, sender_name, category, email, message, status, created_at
                 FROM inquiries
                 ORDER BY created_at DESC, id DESC'
            );
        }

        respond(['success' => true, 'inquiries' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    if ($method !== 'POST') {
        respond(['success' => false, 'message' => '許可されていないメソッドです。'], 405);
    }

    $raw = file_get_contents('php://input');
    $input = json_decode($raw ?: '{}', true);
    if (!is_array($input)) {
        respond(['success' => false, 'message' => 'リクエスト形式が不正です。'], 400);
    }

    $action = (string)($input['action'] ?? 'create');

    // 管理サイト用：対応ステータス更新
    if ($action === 'update_status') {
        if (!verifyAdminKey($adminApiKey)) {
            respond(['success' => false, 'message' => '認証エラーです。'], 401);
        }

        $id = (int)($input['id'] ?? 0);
        $status = (string)($input['status'] ?? '');
        $allowedStatuses = ['未対応', '対応中', '対応済み'];

        if ($id <= 0 || !in_array($status, $allowedStatuses, true)) {
            respond(['success' => false, 'message' => 'IDまたはステータスが不正です。'], 400);
        }

        $stmt = $pdo->prepare('UPDATE inquiries SET status = :status WHERE id = :id');
        $stmt->execute([':status' => $status, ':id' => $id]);

        respond(['success' => true]);
    }

    // サポート画面用：新規問い合わせ保存
    $role = (string)($input['role'] ?? 'guest');
    if (!in_array($role, ['student', 'company', 'guest'], true)) {
        $role = 'guest';
    }

    $senderName = mb_substr(trim((string)($input['senderName'] ?? '')), 0, 100);
    $category = (string)($input['category'] ?? 'usage');
    if (!in_array($category, ['usage', 'bug', 'report', 'account'], true)) {
        $category = 'usage';
    }

    $email = trim((string)($input['email'] ?? ''));
    $message = trim((string)($input['message'] ?? ''));

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 255) {
        respond(['success' => false, 'message' => '有効な返信先メールアドレスを入力してください。'], 400);
    }
    if ($message === '' || mb_strlen($message) > 5000) {
        respond(['success' => false, 'message' => 'お問い合わせ内容を入力してください（5000文字以内）。'], 400);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO inquiries (sender_role, sender_name, category, email, message, status)
         VALUES (:sender_role, :sender_name, :category, :email, :message, :status)'
    );
    $stmt->execute([
        ':sender_role' => $role,
        ':sender_name' => $senderName,
        ':category' => $category,
        ':email' => $email,
        ':message' => $message,
        ':status' => '未対応',
    ]);

    respond([
        'success' => true,
        'id' => (int)$pdo->lastInsertId(),
    ]);
} catch (Throwable $e) {
    respond(['success' => false, 'message' => 'サーバーエラーが発生しました。'], 500);
}