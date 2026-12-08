<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

try {
    $stJobs = $pdo->query("SELECT SUM(reward) as total_reward FROM jobs");
    $rowJobs = $stJobs->fetch();
    $totalReward = (float)($rowJobs['total_reward'] ?? 0);
    $yearRevenue = floor($totalReward * 0.1);
    $monthRevenue = floor($yearRevenue * 0.3);

    $cntStudents = 0;
    $cntCompanies = 0;
    try {
        $cntStudents = (int)$pdo->query("SELECT COUNT(*) FROM students")->fetchColumn();
    } catch (Exception $e) {}
    try {
        $cntCompanies = (int)$pdo->query("SELECT COUNT(*) FROM companies")->fetchColumn();
    } catch (Exception $e) {}

    $totalUsers = $cntStudents + $cntCompanies;

    $labels = ["5月", "6月", "7月", "8月", "9月", "10月"];
    $revenueData = [
        floor($yearRevenue * 0.1),
        floor($yearRevenue * 0.15),
        floor($yearRevenue * 0.2),
        floor($yearRevenue * 0.12),
        floor($yearRevenue * 0.18),
        $monthRevenue
    ];
    $usersData = [
        max(1, $totalUsers - 5),
        max(2, $totalUsers - 4),
        max(3, $totalUsers - 3),
        max(4, $totalUsers - 2),
        max(5, $totalUsers - 1),
        $totalUsers
    ];

    echo json_encode([
        "success" => true,
        "yearRevenue" => $yearRevenue,
        "monthRevenue" => $monthRevenue,
        "totalUsers" => $totalUsers,
        "labels" => $labels,
        "revenueData" => $revenueData,
        "usersData" => $usersData
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "yearRevenue" => 0,
        "monthRevenue" => 0,
        "totalUsers" => 0,
        "labels" => [],
        "revenueData" => [],
        "usersData" => []
    ]);
}