<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$jobId         = trim((string)($_POST['jobId'] ?? ''));
$jobTitle      = trim((string)($_POST['jobTitle'] ?? ''));
$company       = trim((string)($_POST['company'] ?? ''));
$studentName   = trim((string)($_POST['studentName'] ?? ''));
$studentSchool = trim((string)($_POST['studentSchool'] ?? ''));
$studentDept   = trim((string)($_POST['studentDept'] ?? ''));
$reward        = (int)($_POST['reward'] ?? 0);
$workUrl       = trim((string)($_POST['workUrl'] ?? ''));
$note          = trim((string)($_POST['note'] ?? ''));
$submittedAt   = trim((string)($_POST['submittedAt'] ?? date('Y-m-d')));
$existingImage = trim((string)($_POST['existingImage'] ?? ''));

$workImage = $existingImage;

if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
    $uploadDir = __DIR__ . '/uploads/submissions';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    $ext = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
    $allowed = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
    if (!in_array($ext, $allowed, true)) {
        echo json_encode(["success" => false, "message" => "対応していない画像形式です。"], JSON_UNESCAPED_UNICODE);
        exit();
    }
    $filename = 'sub_' . uniqid() . '.' . $ext;
    $destPath = $uploadDir . '/' . $filename;
    if (move_uploaded_file($_FILES['image']['tmp_name'], $destPath)) {
        $workImage = 'uploads/submissions/' . $filename;
    }
}

if ($jobId === '' || $studentName === '' || $note === '' || ($workUrl === '' && $workImage === '')) {
    echo json_encode(["success" => false, "message" => "必須項目（コメントおよびURLまたは画像）が不足しています。"], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    $chk = $pdo->prepare("SELECT id, payout_status FROM submissions WHERE job_id = :job_id AND student_name = :student_name");
    $chk->execute([':job_id' => $jobId, ':student_name' => $studentName]);
    $existing = $chk->fetch();

    if ($existing) {
        $sql = "UPDATE submissions
                SET job_title = :job_title,
                    company = :company,
                    student_school = :student_school,
                    student_dept = :student_dept,
                    reward = :reward,
                    payout_status = CASE
                        WHEN payout_status = '支払済み' THEN payout_status
                        ELSE '未確定（企業検収後に確定）'
                    END,
                    work_url = :work_url,
                    work_image = :work_image,
                    note = :note,
                    submitted_at = :submitted_at,
                    status = '確認待ち'
                WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':job_title'      => $jobTitle,
            ':company'        => $company,
            ':student_school' => $studentSchool,
            ':student_dept'   => $studentDept,
            ':reward'         => $reward,
            ':work_url'       => $workUrl,
            ':work_image'     => $workImage,
            ':note'           => $note,
            ':submitted_at'   => $submittedAt,
            ':id'             => $existing['id']
        ]);
    } else {
        $id = 'sub-' . uniqid();
        $sql = "INSERT INTO submissions (id, job_id, job_title, company, student_name, student_school, student_dept, reward, payout_status, work_url, work_image, note, submitted_at, status)
                VALUES (:id, :job_id, :job_title, :company, :student_name, :student_school, :student_dept, :reward, '未確定（企業検収後に確定）', :work_url, :work_image, :note, :submitted_at, '確認待ち')";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id'             => $id,
            ':job_id'         => $jobId,
            ':job_title'      => $jobTitle,
            ':company'        => $company,
            ':student_name'   => $studentName,
            ':student_school' => $studentSchool,
            ':student_dept'   => $studentDept,
            ':reward'         => $reward,
            ':work_url'       => $workUrl,
            ':work_image'     => $workImage,
            ':note'           => $note,
            ':submitted_at'   => $submittedAt
        ]);
    }

    echo json_encode(["success" => true], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}