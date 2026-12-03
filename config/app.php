<?php

return [
    'name' => env('APP_NAME', 'Ocean Midnight'),
    'debug' => filter_var(env('APP_DEBUG', false), FILTER_VALIDATE_BOOL),
    // Draw times and server timestamps always use Myanmar time.
    'timezone' => 'Asia/Yangon',
    'session_name' => env('SESSION_NAME', 'mini_php_session'),
    'session_secure' => filter_var(env('SESSION_SECURE_COOKIE', false), FILTER_VALIDATE_BOOL),
    'layout' => 'layouts/app',
];
