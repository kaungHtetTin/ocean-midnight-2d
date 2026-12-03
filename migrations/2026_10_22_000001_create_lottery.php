<?php

$now = date('Y-m-d H:i:s');

return [
    'up' => [
        "CREATE TABLE lottery_admin (
            id INTEGER PRIMARY KEY,
            username TEXT NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            auth_version INTEGER NOT NULL DEFAULT 1,
            updated_at DATETIME NOT NULL,
            CONSTRAINT single_lottery_admin CHECK (id = 1)
        )",
        "CREATE TABLE lottery_login_attempts (
            bucket TEXT NOT NULL PRIMARY KEY,
            attempts INTEGER NOT NULL DEFAULT 0,
            started_at DATETIME NOT NULL
        )",
        "CREATE TABLE lottery_schedules (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            draw_time TEXT NOT NULL UNIQUE,
            label TEXT NOT NULL DEFAULT '',
            active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
            deleted_at DATETIME NULL,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL
        )",
        "CREATE TABLE lottery_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            schedule_id INTEGER NOT NULL,
            draw_date TEXT NOT NULL,
            draw_time TEXT NOT NULL,
            draw_label TEXT NOT NULL DEFAULT '',
            number TEXT NOT NULL CHECK (number GLOB '[0-9][0-9]'),
            published_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            CONSTRAINT lottery_result_schedule FOREIGN KEY (schedule_id) REFERENCES lottery_schedules(id),
            CONSTRAINT lottery_result_occurrence UNIQUE (draw_date, schedule_id)
        )",
        'CREATE INDEX lottery_result_date_time ON lottery_results (draw_date, draw_time)',
        "INSERT INTO lottery_schedules (draw_time, created_at, updated_at) VALUES
            ('17:00:00', '$now', '$now'), ('18:00:00', '$now', '$now'), ('19:00:00', '$now', '$now'),
            ('20:00:00', '$now', '$now'), ('21:00:00', '$now', '$now'), ('22:00:00', '$now', '$now')",
    ],
    'down' => [
        'DROP TABLE lottery_results', 'DROP TABLE lottery_schedules',
        'DROP TABLE lottery_login_attempts', 'DROP TABLE lottery_admin',
    ],
];
