<?php
// backend/controllers/HealthController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../config/database.php';

class HealthController extends BaseController {
    public function check(): void {
        $dbConnected = Database::checkConnection();

        $this->success([
            'status' => 'healthy',
            'timestamp' => date('Y-m-d H:i:s'),
            'database' => $dbConnected ? 'connected' : 'disconnected',
            'php_version' => PHP_VERSION
        ], 'ITSM API is running');
    }
}
