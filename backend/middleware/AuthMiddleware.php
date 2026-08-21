<?php
// backend/middleware/AuthMiddleware.php

require_once __DIR__ . '/../helpers/Jwt.php';
require_once __DIR__ . '/../helpers/Response.php';

class AuthMiddleware {
    public static function handle(): array {
        $headers = getallheaders();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';

        if (!preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
            Response::unauthorized('Missing or invalid Bearer authorization token header');
        }

        $token = $matches[1];
        $userData = Jwt::decode($token);

        if (!$userData) {
            Response::unauthorized('Invalid or expired authentication token');
        }

        return $userData;
    }
}
