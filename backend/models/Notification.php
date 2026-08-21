<?php
// backend/models/Notification.php

require_once __DIR__ . '/../config/database.php';

class Notification {
    private PDO $db;

    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }

    public function getByUserId(int $userId): array {
        $stmt = $this->db->prepare("
            SELECT * FROM notifications 
            WHERE user_id = :user_id 
            ORDER BY is_read ASC, created_at DESC 
            LIMIT 20
        ");
        $stmt->execute(['user_id' => $userId]);
        return $stmt->fetchAll();
    }

    public function markAsRead(int $notificationId, int $userId): bool {
        $stmt = $this->db->prepare("
            UPDATE notifications 
            SET is_read = 1, read_at = NOW() 
            WHERE id = :id AND user_id = :user_id
        ");
        return $stmt->execute(['id' => $notificationId, 'user_id' => $userId]);
    }

    public function create(int $userId, string $title, string $message, string $type = 'ticket_update', ?string $link = null): int {
        $stmt = $this->db->prepare("
            INSERT INTO notifications (user_id, title, message, type, reference_link)
            VALUES (:user_id, :title, :message, :type, :reference_link)
        ");
        $stmt->execute([
            'user_id' => $userId,
            'title' => $title,
            'message' => $message,
            'type' => $type,
            'reference_link' => $link
        ]);
        return (int)$this->db->lastInsertId();
    }
}
