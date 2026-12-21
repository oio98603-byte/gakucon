<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/db.php';

try {
    // 1. 提出物データの取得
    $submissions = [];
    try {
        $stSub = $pdo->query("SELECT reward, status, payout_status, submitted_at FROM submissions");
        $submissions = $stSub->fetchAll(PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        $submissions = [];
    }

    // 確定提出物・検収対象・全提出物を分類
    $confirmedRows = [];
    $inspectedRows = [];
    foreach ($submissions as $row) {
        $status = (string)($row['status'] ?? '');
        $payout = (string)($row['payout_status'] ?? '');

        $isConfirmed = (
            mb_strpos($payout, '未確定') === false && $payout !== ''
        ) || in_array($status, ['確定', '承認', '承認済み', '完了', '検収完了'], true);

        $isInspected = $isConfirmed || ($status !== '' && $status !== '確認待ち');

        if ($isConfirmed) {
            $confirmedRows[] = $row;
        }
        if ($isInspected) {
            $inspectedRows[] = $row;
        }
    }

    // 2. 掲載案件データの取得（フォールバック用）
    $jobs = [];
    try {
        $stJobs = $pdo->query("SELECT reward FROM jobs");
        $jobs = $stJobs->fetchAll(PDO::FETCH_ASSOC);
    } catch (Exception $e) {
        $jobs = [];
    }

    $confirmedReward = array_sum(array_map(fn($r) => (float)($r['reward'] ?? 0), $confirmedRows));
    $inspectedReward = array_sum(array_map(fn($r) => (float)($r['reward'] ?? 0), $inspectedRows));
    $jobsReward      = array_sum(array_map(fn($r) => (float)($r['reward'] ?? 0), $jobs));

    // 優先度: 1) 確定提出物 -> 2) 検収ベース -> 3) 掲載案件ベース
    if (!empty($confirmedRows)) {
        $basis = 'confirmed_submissions';
        $basisLabel = '確定した提出物ベース';
        $baseAmount = $confirmedReward;
        $monthlySourceRows = $confirmedRows;
    } elseif (!empty($inspectedRows)) {
        $basis = 'inspected_submissions';
        $basisLabel = '検収ベース';
        $baseAmount = $inspectedReward;
        $monthlySourceRows = $inspectedRows;
    } else {
        $basis = 'jobs';
        $basisLabel = '掲載案件ベース';
        $baseAmount = $jobsReward;
        $monthlySourceRows = [];
    }

    $yearRevenue  = (int)floor($baseAmount * 0.1);
    $monthRevenue = (int)floor($yearRevenue * 0.3);

    // 3. 直近6か月のラベルと月別売上集計
    $monthKeys = [];
    $labels = [];
    $revenueByMonth = [];

    $baseDt = new DateTime('first day of this month');
    for ($i = 5; $i >= 0; $i--) {
        $dt = (clone $baseDt)->modify("-{$i} months");
        $ym = $dt->format('Y-m');
        $monthKeys[] = $ym;
        $labels[] = (int)$dt->format('n') . '月';
        $revenueByMonth[$ym] = 0.0;
    }

    foreach ($monthlySourceRows as $r) {
        $rawDate = (string)($r['submitted_at'] ?? '');
        $ts = $rawDate !== '' ? strtotime($rawDate) : false;
        if ($ts !== false) {
            $ym = date('Y-m', $ts);
            if (array_key_exists($ym, $revenueByMonth)) {
                $revenueByMonth[$ym] += ((float)($r['reward'] ?? 0)) * 0.1;
            }
        }
    }

    $revenueData = array_map(fn($ym) => (int)floor($revenueByMonth[$ym]), $monthKeys);

    // 月別データが空の場合は直近月に月間売上を反映
    if (array_sum($revenueData) === 0 && $monthRevenue > 0) {
        $revenueData[count($revenueData) - 1] = $monthRevenue;
    }

    // 4. ユーザー数集計
    $cntStudents = 0;
    $cntCompanies = 0;
    try {
        $cntStudents = (int)$pdo->query("SELECT COUNT(*) FROM students")->fetchColumn();
    } catch (Exception $e) {}
    try {
        $cntCompanies = (int)$pdo->query("SELECT COUNT(*) FROM companies")->fetchColumn();
    } catch (Exception $e) {}

    $totalUsers = $cntStudents + $cntCompanies;
    $usersData = [
        max(0, $totalUsers - 5),
        max(0, $totalUsers - 4),
        max(0, $totalUsers - 3),
        max(0, $totalUsers - 2),
        max(0, $totalUsers - 1),
        $totalUsers
    ];

    echo json_encode([
        'success' => true,
        'basis' => $basis,
        'basisLabel' => $basisLabel,
        'yearRevenue' => $yearRevenue,
        'monthRevenue' => $monthRevenue,
        'totalUsers' => $totalUsers,
        'labels' => $labels,
        'revenueData' => $revenueData,
        'usersData' => $usersData
    ], JSON_UNESCAPED_UNICODE);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'basis' => 'none',
        'basisLabel' => '集計エラー',
        'yearRevenue' => 0,
        'monthRevenue' => 0,
        'totalUsers' => 0,
        'labels' => [],
        'revenueData' => [],
        'usersData' => [],
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}