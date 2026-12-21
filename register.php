<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '[]', true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'リクエスト形式が不正です。'], JSON_UNESCAPED_UNICODE);
    exit;
}

$role = trim((string)($input['role'] ?? ''));
$email = trim((string)($input['email'] ?? ''));
$password = (string)($input['password'] ?? '');

if (!in_array($role, ['student', 'company'], true) || $email === '' || $password === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => '必須項目が不足しています。'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    if ($role === 'student') {
        $chk = $pdo->prepare('SELECT id FROM students WHERE email = :email LIMIT 1');
        $chk->execute([':email' => $email]);
        if ($chk->fetch()) {
            echo json_encode(['success' => false, 'message' => 'このメールアドレスは既に登録されています。'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $name = trim((string)($input['name'] ?? ''));
        $school = trim((string)($input['school'] ?? ''));
        $dept = trim((string)($input['dept'] ?? ''));
        $studentId = trim((string)($input['studentId'] ?? ''));
        $studentCardImage = (string)($input['studentCardImage'] ?? '');
        $isStudentVerified = !empty($input['isStudentVerified']) ? 1 : 0;
        $verificationMethod = trim((string)($input['verificationMethod'] ?? ''));
        $skills = trim((string)($input['skills'] ?? ''));
        $pr = trim((string)($input['pr'] ?? ''));

        $stmt = $pdo->prepare(
            'INSERT INTO students (name, email, password, school, dept, student_id, student_card_image, is_student_verified, verification_method, skills, pr)
             VALUES (:name, :email, :password, :school, :dept, :student_id, :student_card_image, :is_student_verified, :verification_method, :skills, :pr)'
        );
        $stmt->execute([
            ':name' => $name,
            ':email' => $email,
            ':password' => $password,
            ':school' => $school,
            ':dept' => $dept,
            ':student_id' => $studentId,
            ':student_card_image' => $studentCardImage,
            ':is_student_verified' => $isStudentVerified,
            ':verification_method' => $verificationMethod,
            ':skills' => $skills,
            ':pr' => $pr,
        ]);

        echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $chk = $pdo->prepare('SELECT id FROM companies WHERE email = :email LIMIT 1');
    $chk->execute([':email' => $email]);
    if ($chk->fetch()) {
        echo json_encode(['success' => false, 'message' => 'このメールアドレスは既に登録されています。'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $name = trim((string)($input['name'] ?? ''));
    $corporateNumber = trim((string)($input['corporateNumber'] ?? ''));
    $website = trim((string)($input['website'] ?? ''));
    $address = trim((string)($input['address'] ?? ''));
    $industry = trim((string)($input['industry'] ?? ''));
    $description = trim((string)($input['description'] ?? ''));
    $contactName = trim((string)($input['contactName'] ?? ''));

    $stmt = $pdo->prepare(
        'INSERT INTO companies (name, email, password, corporate_number, website, address, industry, description, contact_name)
         VALUES (:name, :email, :password, :corporate_number, :website, :address, :industry, :description, :contact_name)'
    );
    $stmt->execute([
        ':name' => $name,
        ':email' => $email,
        ':password' => $password,
        ':corporate_number' => $corporateNumber,
        ':website' => $website,
        ':address' => $address,
        ':industry' => $industry,
        ':description' => $description,
        ':contact_name' => $contactName,
    ]);

    echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => '登録処理に失敗しました: ' . $e->getMessage()], JSON_UNESCAPED_UNICODE);
}