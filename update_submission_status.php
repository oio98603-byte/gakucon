<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

$data = json_decode(file_get_contents('php://input'), true) ?? [];
$id           = trim((string)($data['id'] ?? ''));
$status       = trim((string)($data['status'] ?? ''));
$payoutStatus = trim((string)($data['payoutStatus'] ?? ''));

if ($id === '') {
    echo json_encode(["success" => false, "message" => "IDが指定されていません。"], JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    if ($status !== '' && $payoutStatus !== '') {
        $stmt = $pdo->prepare("UPDATE submissions SET status = :status, payout_status = :payout_status WHERE id = :id");
        $stmt->execute([':status' => $status, ':payout_status' => $payoutStatus, ':id' => $id]);
    } elseif ($payoutStatus !== '') {
        $stmt = $pdo->prepare("UPDATE submissions SET payout_status = :payout_status WHERE id = :id");
        $stmt->execute([':payout_status' => $payoutStatus, ':id' => $id]);
    }

    echo json_encode(["success" => true], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}