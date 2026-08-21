<?php
// backend/controllers/NotificationController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class NotificationController extends BaseController {
    private Notification $notificationModel;

    public function __construct() {
        parent::__construct();
        $this->notificationModel = new Notification();
    }

    public function index(): void {
        $user = AuthMiddleware::handle();
        $notifications = $this->notificationModel->getByUserId((int)$user['id']);
        
        $unreadCount = array_reduce($notifications, fn($acc, $n) => $acc + ($n['is_read'] ? 0 : 1), 0);

        $this->success([
            'unread_count' => $unreadCount,
            'notifications' => $notifications
        ], 'User notifications retrieved');
    }

    public function read(array $params): void {
        $user = AuthMiddleware::handle();
        $id = (int)$params['id'];
        $this->notificationModel->markAsRead($id, (int)$user['id']);
        $this->success(null, 'Notification marked as read');
    }

    public function readAll(): void {
        $user = AuthMiddleware::handle();
        $db = Database::getConnection();
        $stmt = $db->prepare("UPDATE notifications SET is_read = 1 WHERE user_id = :user_id");
        $stmt->execute(['user_id' => (int)$user['id']]);
        $this->success(null, 'All notifications marked as read');
    }
}
