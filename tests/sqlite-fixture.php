<?php

declare(strict_types=1);

require dirname(__DIR__) . '/bootstrap/app.php';

use Mini\Database as DB;

$directory = realpath(BASE_PATH . '/storage/testing');
if (env('APP_ENV') !== 'testing' || $directory === false || realpath(dirname(DB::path())) !== $directory
    || !preg_match('/^lottery_tj_test_[a-z0-9_]+\.sqlite$/D', basename(DB::path()))) {
    throw new RuntimeException('SQLite verification requires an isolated test database.');
}

$action = $argv[1] ?? 'check';
if ($action === 'account') {
    echo json_encode(DB::fetch('SELECT username, auth_version FROM lottery_admin WHERE id = 1'), JSON_THROW_ON_ERROR);
    exit;
}
if ($action === 'increment') {
    for ($i = 0; $i < 5; $i++) {
        DB::transaction(function (): void {
            DB::statement("INSERT INTO lottery_login_attempts VALUES ('concurrency-check', 0, ?) ON CONFLICT(bucket) DO NOTHING", [date('Y-m-d H:i:s')]);
            $attempts = (int) DB::fetchValue("SELECT attempts FROM lottery_login_attempts WHERE bucket = 'concurrency-check'");
            usleep(5000);
            DB::statement("UPDATE lottery_login_attempts SET attempts = ? WHERE bucket = 'concurrency-check'", [$attempts + 1]);
        });
    }
    exit;
}
if ($action === 'count') {
    echo DB::fetchValue("SELECT attempts FROM lottery_login_attempts WHERE bucket = 'concurrency-check'");
    exit;
}
if ($action === 'tables') {
    echo json_encode(DB::fetchAll("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'lottery_%'"), JSON_THROW_ON_ERROR);
    exit;
}
if ($action === 'snapshot') {
    DB::insert('lottery_admin', ['id' => 1, 'username' => 'admin', 'password_hash' => password_hash('test-only-password', PASSWORD_DEFAULT), 'updated_at' => '2026-12-01 00:00:00']);
    DB::insert('lottery_results', ['id' => 42, 'schedule_id' => 1, 'draw_date' => '2026-12-01', 'draw_time' => '17:00:00',
        'draw_label' => '', 'number' => '07', 'published_at' => '2026-12-01 17:00:00', 'updated_at' => '2026-12-01 17:00:00']);
    $snapshot = ['version' => 1, 'tables' => [], 'sequences' => ['lottery_schedules' => 90, 'lottery_results' => 100]];
    foreach (['lottery_admin', 'lottery_login_attempts', 'lottery_schedules', 'lottery_results', 'lottery_announcement'] as $table) {
        $key = $table === 'lottery_login_attempts' ? 'bucket' : 'id';
        $snapshot['tables'][$table] = array_map(fn ($row) => array_map(fn ($value) => $value === null ? null : (string) $value, $row), DB::fetchAll("SELECT * FROM {$table} ORDER BY {$key}"));
    }
    echo json_encode($snapshot, JSON_THROW_ON_ERROR);
    exit;
}
if ($action === 'imported') {
    echo json_encode([
        'number' => DB::fetchValue('SELECT number FROM lottery_results WHERE id = 42'),
        'scheduleSequence' => (int) DB::fetchValue("SELECT seq FROM sqlite_sequence WHERE name = 'lottery_schedules'"),
        'resultSequence' => (int) DB::fetchValue("SELECT seq FROM sqlite_sequence WHERE name = 'lottery_results'"),
    ], JSON_THROW_ON_ERROR);
    exit;
}

$checks = [
    'sqlite' => DB::connection()->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite',
    'foreignKeys' => (int) DB::fetchValue('PRAGMA foreign_keys') === 1,
    'wal' => DB::fetchValue('PRAGMA journal_mode') === 'wal',
];
try {
    DB::transaction(function (): void {
        DB::statement("UPDATE lottery_schedules SET label = 'must roll back' WHERE id = 1");
        throw new RuntimeException('intentional rollback');
    });
} catch (RuntimeException $e) {
    if ($e->getMessage() !== 'intentional rollback') throw $e;
}
$checks['rollback'] = DB::fetchValue('SELECT label FROM lottery_schedules WHERE id = 1') === '' && !DB::connection()->inTransaction();
try {
    DB::insert('lottery_results', ['schedule_id' => 99999, 'draw_date' => '2026-12-01', 'draw_time' => '17:00:00',
        'draw_label' => '', 'number' => '07', 'published_at' => '2026-12-01 17:00:00', 'updated_at' => '2026-12-01 17:00:00']);
    $checks['rejectOrphan'] = false;
} catch (PDOException $e) {
    $checks['rejectOrphan'] = $e->getCode() === '23000';
}
DB::update('lottery_schedules', 1, ['active' => false]);
$checks['booleanBinding'] = (int) DB::fetchValue('SELECT active FROM lottery_schedules WHERE id = 1') === 0;
DB::update('lottery_schedules', 1, ['active' => true]);
echo json_encode($checks, JSON_THROW_ON_ERROR);
