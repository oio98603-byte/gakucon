<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$company = trim((string)($_GET['company'] ?? ''));

try {
    if ($company !== '') {
        $stmt = $pdo->prepare("SELECT * FROM submissions WHERE company = :company ORDER BY submitted_at DESC, id DESC");
        $stmt->execute([':company' => $company]);
    } else {
        $stmt = $pdo->query("SELECT * FROM submissions ORDER BY submitted_at DESC, id DESC");
    }

    $rows = $stmt->fetchAll();
    $result = array_map(function ($r) {
        return [
            'id'            => $r['id'],
            'jobId'         => $r['job_id'],
            'jobTitle'      => $r['job_title'],
            'company'       => $r['company'],
            'studentName'   => $r['student_name'],
            'studentSchool' => $r['student_school'],
            'studentDept'   => $r['student_dept'],
            'reward'        => (int)$r['reward'],
            'payoutStatus'  => $r['payout_status'],
            'workUrl'       => $r['work_url'],
            'workImage'     => $r['work_image'],
            'note'          => $r['note'],
            'submittedAt'   => $r['submitted_at'],
            'status'        => $r['status']
        ];
    }, $rows);

    echo json_encode($result, JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode([]);
}