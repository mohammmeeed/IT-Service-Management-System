<?php
// backend/middleware/RoleMiddleware.php

require_once __DIR__ . '/AuthMiddleware.php';
require_once __DIR__ . '/../helpers/Response.php';

class RoleMiddleware {
    public static function authorize(array $allowedRoles): array {
        $user = AuthMiddleware::handle();

        $roleName = strtoupper($user['role_name'] ?? '');
        $allowed = array_map('strtoupper', $allowedRoles);

        if (!in_array($roleName, $allowed, true)) {
            Response::forbidden("Access denied: Requires one of the following roles: [" . implode(', ', $allowedRoles) . "]");
        }

        return $user;
    }
}
