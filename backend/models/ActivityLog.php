<?php
// backend/models/ActivityLog.php

require_once __DIR__ . '/../config/database.php';

class ActivityLog {
    private PDO $db;

    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }

    public function log(?int $userId, string $action, ?string $entityType = null, ?int $entityId = null, ?array $details = null): bool {
        $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        $ua = $_SERVER['HTTP_USER_AGENT'] ?? 'API';

        $stmt = $this->db->prepare("
            INSERT INTO activity_logs (user_id, action, entity_type, entity_id, ip_address, user_agent, details)
            VALUES (:user_id, :action, :entity_type, :entity_id, :ip_address, :user_agent, :details)
        ");
        return $stmt->execute([
            'user_id' => $userId,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'ip_address' => $ip,
            'user_agent' => substr($ua, 0, 255),
            'details' => $details ? json_encode($details) : null
        ]);
    }

    public function getRecent(int $limit = 20): array {
        $stmt = $this->db->prepare("
            SELECT al.*, u.username, r.name as role_name
            FROM activity_logs al
            LEFT JOIN users u ON al.user_id = u.id
            LEFT JOIN roles r ON u.role_id = r.id
            ORDER BY al.id DESC
            LIMIT :limit
        ");
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll();
    }
}
