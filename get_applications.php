<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$company = trim((string)($_GET['company'] ?? ''));
$studentName = trim((string)($_GET['studentName'] ?? ''));

try {
    if ($company !== '') {
        $stmt = $pdo->prepare("SELECT * FROM applications WHERE company = :company ORDER BY applied_date DESC, id DESC");
        $stmt->execute([':company' => $company]);
    } elseif ($studentName !== '') {
        $stmt = $pdo->prepare("SELECT * FROM applications WHERE student_name = :student_name ORDER BY applied_date DESC, id DESC");
        $stmt->execute([':student_name' => $studentName]);
    } else {
        $stmt = $pdo->query("SELECT * FROM applications ORDER BY applied_date DESC, id DESC");
    }

    $rows = $stmt->fetchAll();
    $result = array_map(function ($r) {
        return [
            'id'            => $r['id'],
            'jobId'         => $r['job_id'],
            'jobTitle'      => $r['job_title'],
            'company'       => $r['company'],
            'reward'        => (int)$r['reward'],
            'studentName'   => $r['student_name'],
            'studentSchool' => $r['student_school'],
            'studentDept'   => $r['student_dept'],
            'studentSkills' => $r['student_skills'],
            'appliedAt'     => $r['applied_date']
        ];
    }, $rows);

    echo json_encode($result, JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode([]);
}