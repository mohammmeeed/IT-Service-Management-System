<?php
// backend/config/database.php

require_once __DIR__ . '/config.php';

class Database {
    private static ?PDO $instance = null;

    public static function getConnection(): PDO {
        if (self::$instance === null) {
            $host = Config::get('db.host');
            $port = Config::get('db.port');
            $dbName = Config::get('db.name');
            $user = Config::get('db.user');
            $pass = Config::get('db.pass');
            $charset = Config::get('db.charset');

            $dsn = "mysql:host={$host};port={$port};dbname={$dbName};charset={$charset}";
            
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES {$charset} COLLATE utf8mb4_unicode_ci"
            ];

            try {
                self::$instance = new PDO($dsn, $user, $pass, $options);
            } catch (PDOException $e) {
                // Return clean error response without exposing database credentials
                throw new Exception("Database Connection Failure: " . (Config::get('app_debug') ? $e->getMessage() : "Unable to connect to MySQL database."));
            }
        }

        return self::$instance;
    }

    public static function checkConnection(): bool {
        try {
            $conn = self::getConnection();
            $stmt = $conn->query("SELECT 1");
            return $stmt !== false;
        } catch (Throwable $e) {
            return false;
        }
    }
}
