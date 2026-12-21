<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '[]', true);
if (!is_array($input) || empty($input)) {
    $input = $_POST;
}

$role = trim((string)($input['role'] ?? ''));
$email = trim((string)($input['email'] ?? ''));
$password = (string)($input['password'] ?? '');

if (!in_array($role, ['student', 'company'], true) || $email === '' || $password === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'role、email、password を入力してください。'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $table = $role === 'student' ? 'students' : 'companies';
    $stmt = $pdo->prepare("SELECT * FROM {$table} WHERE email = :email LIMIT 1");
    $stmt->execute([':email' => $email]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$row) {
        echo json_encode([
            'success' => false,
            'message' => 'メールアドレスまたはパスワードが違います。'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // パスワードが password_hash 形式か平文かの両方に対応
    $storedPass = (string)($row['password'] ?? '');
    $passOk = false;
    if ($storedPass !== '') {
        $info = password_get_info($storedPass);
        if (!empty($info['algo'])) {
            $passOk = password_verify($password, $storedPass);
        } else {
            $passOk = hash_equals($storedPass, $password);
        }
    }

    if (!$passOk) {
        echo json_encode([
            'success' => false,
            'message' => 'メールアドレスまたはパスワードが違います。'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // ログイン成功時に last_login を更新
    $upd = $pdo->prepare("UPDATE {$table} SET last_login = NOW() WHERE id = :id");
    $upd->execute([':id' => $row['id']]);

    // パスワードは返却データから除外
    unset($row['password']);
    $row['last_login'] = date('Y-m-d H:i:s');
    if ($role === 'student') {
        $row['studentCardImage'] = $row['student_card_image'] ?? '';
        $row['isStudentVerified'] = !empty($row['is_student_verified']);
        $row['verificationMethod'] = $row['verification_method'] ?? '';
    }

    echo json_encode([
        'success' => true,
        'user' => $row
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'ログイン処理に失敗しました: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}