<?php
// backend/config/config.php

class Config {
    private static ?array $settings = null;

    public static function load(): array {
        if (self::$settings !== null) {
            return self::$settings;
        }

        // Simple .env parser if .env exists
        $envFile = __DIR__ . '/../.env';
        if (file_exists($envFile)) {
            $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            foreach ($lines as $line) {
                if (strpos(trim($line), '#') === 0) continue;
                list($name, $value) = explode('=', $line, 2);
                $name = trim($name);
                $value = trim($value);
                if (!array_key_exists($name, $_SERVER) && !array_key_exists($name, $_ENV)) {
                    putenv("{$name}={$value}");
                    $_ENV[$name] = $value;
                    $_SERVER[$name] = $value;
                }
            }
        }

        self::$settings = [
            'app_env' => getenv('APP_ENV') ?: 'development',
            'app_debug' => (getenv('APP_DEBUG') === 'true' || getenv('APP_DEBUG') === '1'),
            'db' => [
                'host' => getenv('DB_HOST') ?: 'localhost',
                'port' => getenv('DB_PORT') ?: '3306',
                'name' => getenv('DB_NAME') ?: 'itsm_db',
                'user' => getenv('DB_USER') ?: 'root',
                'pass' => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
                'charset' => getenv('DB_CHARSET') ?: 'utf8mb4'
            ],
            'jwt' => [
                'secret' => getenv('JWT_SECRET') ?: 'itsm_default_secret_key_change_me',
                'expiration' => (int)(getenv('JWT_EXPIRATION') ?: 604800)
            ],
            'uploads_dir' => __DIR__ . '/../uploads'
        ];

        return self::$settings;
    }

    public static function get(string $key, mixed $default = null): mixed {
        $config = self::load();
        $parts = explode('.', $key);

        foreach ($parts as $part) {
            if (!is_array($config) || !array_key_exists($part, $config)) {
                return $default;
            }
            $config = $config[$part];
        }

        return $config;
    }
}
