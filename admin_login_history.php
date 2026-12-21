<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

try {
    $logs = [];

    try {
        $st1 = $pdo->query("SELECT name, email, last_login FROM students");
        foreach ($st1->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $rawLogin = $row['last_login'] ?? null;
            $logs[] = [
                'roleLabel' => '学生',
                'name' => $row['name'] ?? '',
                'email' => $row['email'] ?? '',
                'lastLoginAt' => !empty($rawLogin) ? $rawLogin : '記録なし',
                'sortTime' => !empty($rawLogin) ? strtotime((string)$rawLogin) : 0,
                'status' => '正常'
            ];
        }
    } catch (Exception $e) {}

    try {
        $st2 = $pdo->query("SELECT name, email, last_login FROM companies");
        foreach ($st2->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $rawLogin = $row['last_login'] ?? null;
            $logs[] = [
                'roleLabel' => '企業',
                'name' => $row['name'] ?? '',
                'email' => $row['email'] ?? '',
                'lastLoginAt' => !empty($rawLogin) ? $rawLogin : '記録なし',
                'sortTime' => !empty($rawLogin) ? strtotime((string)$rawLogin) : 0,
                'status' => '正常'
            ];
        }
    } catch (Exception $e) {}

    // 直近ログイン順（記録なしは後ろ）に並べ替え
    usort($logs, function ($a, $b) {
        if ($a['sortTime'] === $b['sortTime']) {
            return strcmp((string)$b['lastLoginAt'], (string)$a['lastLoginAt']);
        }
        return $b['sortTime'] <=> $a['sortTime'];
    });

    foreach ($logs as &$item) {
        unset($item['sortTime']);
    }
    unset($item);

    echo json_encode(['success' => true, 'logs' => $logs], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'logs' => [],
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}