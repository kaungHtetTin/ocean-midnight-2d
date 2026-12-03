<?php

declare(strict_types=1);

namespace App\Services;

use Mini\Database as DB;
use RuntimeException;

/** Import the private MySQL snapshot into a newly migrated SQLite database. */
final class DatabaseImport
{
    private const TABLES = ['lottery_admin', 'lottery_login_attempts', 'lottery_schedules', 'lottery_results', 'lottery_announcement'];

    public static function run(string $file): array
    {
        if (!is_file($file)) throw new RuntimeException('Provide an existing database snapshot JSON file.');
        $snapshot = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
        if (($snapshot['version'] ?? null) !== 1 || array_keys($snapshot['tables'] ?? []) !== self::TABLES) {
            throw new RuntimeException('Invalid database snapshot format.');
        }
        return DB::transaction(function () use ($snapshot): array {
            foreach (self::TABLES as $table) {
                if ($table !== 'lottery_schedules' && (int) DB::fetchValue("SELECT COUNT(*) FROM {$table}") !== 0) {
                    throw new RuntimeException('Import requires a fresh migrated database; existing records will not be overwritten.');
                }
            }
            $defaults = DB::fetchAll('SELECT id, draw_time, label, active, deleted_at FROM lottery_schedules ORDER BY id');
            if (count($defaults) !== 6) throw new RuntimeException('Import requires untouched default schedules.');
            foreach ($defaults as $index => $row) {
                if ((int) $row['id'] !== $index + 1 || $row['draw_time'] !== sprintf('%02d:00:00', 17 + $index)
                    || $row['label'] !== '' || (int) $row['active'] !== 1 || $row['deleted_at'] !== null) {
                    throw new RuntimeException('Import requires untouched default schedules.');
                }
            }
            DB::statement('DELETE FROM lottery_schedules');
            DB::statement("DELETE FROM sqlite_sequence WHERE name IN ('lottery_schedules', 'lottery_results')");
            $counts = [];
            foreach (self::TABLES as $table) {
                foreach ($snapshot['tables'][$table] as $row) DB::insert($table, $row);
                $key = $table === 'lottery_login_attempts' ? 'bucket' : 'id';
                $actual = DB::fetchAll("SELECT * FROM {$table} ORDER BY {$key}");
                if (self::digest($actual) !== self::digest($snapshot['tables'][$table])) {
                    throw new RuntimeException("Data verification failed for {$table}; import rolled back.");
                }
                $counts[$table] = count($actual);
            }
            foreach (['lottery_schedules', 'lottery_results'] as $table) {
                $sequence = max((int) ($snapshot['sequences'][$table] ?? 0), (int) DB::fetchValue("SELECT COALESCE(MAX(id), 0) FROM {$table}"));
                DB::statement('DELETE FROM sqlite_sequence WHERE name = ?', [$table]);
                DB::statement('INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)', [$table, $sequence]);
            }
            if (DB::fetchAll('PRAGMA foreign_key_check') !== [] || DB::fetchValue('PRAGMA integrity_check') !== 'ok') {
                throw new RuntimeException('SQLite integrity validation failed; import rolled back.');
            }
            return ['driver' => 'sqlite', 'counts' => $counts, 'verified' => true];
        });
    }

    private static function digest(array $rows): string
    {
        return hash('sha256', json_encode(array_map(function (array $row): array {
            ksort($row);
            return array_map(fn ($value) => $value === null ? null : (string) $value, $row);
        }, $rows), JSON_THROW_ON_ERROR));
    }
}
