<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$data = json_decode(file_get_contents('php://input'), true) ?? [];
$action = $data['action'] ?? 'apply';

try {
    if ($action === 'cancel') {
        $jobId = (string)($data['jobId'] ?? '');
        $studentName = trim((string)($data['studentName'] ?? ''));

        $stmt = $pdo->prepare("DELETE FROM applications WHERE job_id = :job_id AND student_name = :student_name");
        $stmt->execute([
            ':job_id' => $jobId,
            ':student_name' => $studentName
        ]);
        echo json_encode(["success" => true], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $jobId = (string)($data['jobId'] ?? '');
    $studentName = trim((string)($data['studentName'] ?? ''));

    if ($jobId === '' || $studentName === '') {
        echo json_encode(["success" => false, "message" => "必須項目が不足しています。"], JSON_UNESCAPED_UNICODE);
        exit();
    }

    // 重複応募チェック
    $chk = $pdo->prepare("SELECT COUNT(*) FROM applications WHERE job_id = :job_id AND student_name = :student_name");
    $chk->execute([':job_id' => $jobId, ':student_name' => $studentName]);
    if ((int)$chk->fetchColumn() > 0) {
        echo json_encode(["success" => false, "message" => "すでにこの案件に応募済みです。"], JSON_UNESCAPED_UNICODE);
        exit();
    }

    $id = 'app-' . uniqid();
    $sql = "INSERT INTO applications (id, job_id, job_title, company, reward, student_name, student_school, student_dept, student_skills, applied_date)
            VALUES (:id, :job_id, :job_title, :company, :reward, :student_name, :student_school, :student_dept, :student_skills, CURDATE())";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':id'             => $id,
        ':job_id'         => $jobId,
        ':job_title'      => $data['jobTitle'] ?? '',
        ':company'        => $data['company'] ?? '',
        ':reward'         => (int)($data['reward'] ?? 0),
        ':student_name'   => $studentName,
        ':student_school' => $data['studentSchool'] ?? '',
        ':student_dept'   => $data['studentDept'] ?? '',
        ':student_skills' => $data['studentSkills'] ?? ''
    ]);

    echo json_encode(["success" => true, "id" => $id], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}