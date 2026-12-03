<?php

namespace Mini;

use PDO;

final class Database
{
    private static ?PDO $pdo = null;

    public static function path(): string
    {
        $path = (string) env('DB_DATABASE', 'storage/database/ocean-midnight.sqlite');
        if ($path === ':memory:') return $path;
        if ($path === '' || str_contains($path, "\0")) {
            throw new \InvalidArgumentException('DB_DATABASE must be a SQLite file path.');
        }
        return preg_match('~^(?:[a-zA-Z]:[\\\\/]|/)~', $path) ? $path : BASE_PATH . '/' . $path;
    }

    public static function disconnect(): void
    {
        self::$pdo = null;
    }

    public static function connection(): PDO
    {
        if (self::$pdo) {
            return self::$pdo;
        }
        if (env('DB_CONNECTION', 'sqlite') !== 'sqlite') {
            throw new \RuntimeException('This application uses SQLite. Set DB_CONNECTION=sqlite and DB_DATABASE to its file path.');
        }
        $path = self::path();
        if ($path !== ':memory:' && !is_dir(dirname($path)) && !mkdir(dirname($path), 0770, true) && !is_dir(dirname($path))) {
            throw new \RuntimeException('Could not create the SQLite database directory.');
        }
        $pdo = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 10,
        ]);
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec('PRAGMA busy_timeout = 10000');
        $pdo->exec('PRAGMA journal_mode = WAL');
        if ($path !== ':memory:') @chmod($path, 0660);
        self::$pdo = $pdo;
        return $pdo;
    }

    public static function statement(string $sql, array $bindings = []): \PDOStatement
    {
        $statement = self::connection()->prepare($sql);
        foreach (array_values($bindings) as $index => $value) {
            $type = $value === null ? PDO::PARAM_NULL : (is_bool($value) || is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR);
            $statement->bindValue($index + 1, is_bool($value) ? (int) $value : $value, $type);
        }
        $statement->execute();
        return $statement;
    }

    public static function fetch(string $sql, array $bindings = []): ?array
    {
        $row = self::statement($sql, $bindings)->fetch();
        return $row ?: null;
    }

    public static function fetchAll(string $sql, array $bindings = []): array
    {
        return self::statement($sql, $bindings)->fetchAll();
    }

    public static function fetchValue(string $sql, array $bindings = []): mixed
    {
        return self::statement($sql, $bindings)->fetchColumn();
    }

    public static function fetchPairs(string $sql, array $bindings = []): array
    {
        return self::statement($sql, $bindings)->fetchAll(PDO::FETCH_KEY_PAIR);
    }

    public static function insert(string $table, array $data): int
    {
        self::identifier($table);
        if ($data === []) {
            throw new \InvalidArgumentException('Insert data cannot be empty.');
        }
        $columns = array_keys($data);
        foreach ($columns as $column) {
            self::identifier($column);
        }
        $quoted = array_map(fn ($column) => "`{$column}`", $columns);
        $sql = "INSERT INTO `{$table}` (" . implode(', ', $quoted) . ') VALUES (' . implode(', ', array_fill(0, count($columns), '?')) . ')';
        self::statement($sql, array_values($data));
        return (int) self::connection()->lastInsertId();
    }

    public static function update(string $table, int $id, array $data): void
    {
        self::identifier($table);
        if ($data === []) {
            throw new \InvalidArgumentException('Update data cannot be empty.');
        }
        foreach (array_keys($data) as $column) {
            self::identifier($column);
        }
        $sets = array_map(fn ($column) => "`{$column}` = ?", array_keys($data));
        self::statement("UPDATE `{$table}` SET " . implode(', ', $sets) . ' WHERE id = ?', [...array_values($data), $id]);
    }

    private static function identifier(string $name): void
    {
        if (!preg_match('/^[a-zA-Z_][a-zA-Z0-9_]*$/', $name)) {
            throw new \InvalidArgumentException('Invalid SQL identifier.');
        }
    }

    public static function transaction(callable $callback): mixed
    {
        $pdo = self::connection();
        // Acquire the write reservation before reading, including login counters.
        // This replaces MySQL row locks and avoids read-to-write upgrade races.
        $pdo->exec('BEGIN IMMEDIATE');
        try {
            $result = $callback($pdo);
            $pdo->exec('COMMIT');
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) $pdo->exec('ROLLBACK');
            throw $e;
        }
    }
}

