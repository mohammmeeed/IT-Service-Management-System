<?php
// backend/controllers/DashboardController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class DashboardController extends BaseController {
    public function index(): void {
        $user = AuthMiddleware::handle();
        $db = Database::getConnection();

        $userClause = "";
        $params = [];

        if ($user['role_name'] === 'EMPLOYEE') {
            $userClause = " WHERE created_by_user_id = :uid";
            $params['uid'] = (int)$user['id'];
        } elseif ($user['role_name'] === 'TECHNICIAN') {
            $userClause = " WHERE (assigned_to_user_id = :uid OR created_by_user_id = :uid)";
            $params['uid'] = (int)$user['id'];
        }

        // 1. Open Tickets Count
        $stmtOpen = $db->prepare("SELECT COUNT(*) as cnt FROM tickets t JOIN ticket_statuses s ON t.status_id = s.id WHERE s.is_closed = 0 " . ($userClause ? "AND " . substr($userClause, 7) : ""));
        $stmtOpen->execute($params);
        $openTickets = (int)$stmtOpen->fetch()['cnt'];

        // 2. Critical Tickets Count
        $stmtCritical = $db->prepare("SELECT COUNT(*) as cnt FROM tickets t JOIN ticket_priorities p ON t.priority_id = p.id JOIN ticket_statuses s ON t.status_id = s.id WHERE p.name = 'Critical' AND s.is_closed = 0 " . ($userClause ? "AND " . substr($userClause, 7) : ""));
        $stmtCritical->execute($params);
        $criticalTickets = (int)$stmtCritical->fetch()['cnt'];

        // 3. In Progress Tickets Count
        $stmtProgress = $db->prepare("SELECT COUNT(*) as cnt FROM tickets t JOIN ticket_statuses s ON t.status_id = s.id WHERE s.name = 'In Progress' " . ($userClause ? "AND " . substr($userClause, 7) : ""));
        $stmtProgress->execute($params);
        $inProgressTickets = (int)$stmtProgress->fetch()['cnt'];

        // 4. Resolved Today Count
        $stmtResolvedToday = $db->prepare("SELECT COUNT(*) as cnt FROM tickets t JOIN ticket_statuses s ON t.status_id = s.id WHERE s.name IN ('Resolved', 'Closed') AND DATE(t.resolved_at) = CURDATE() " . ($userClause ? "AND " . substr($userClause, 7) : ""));
        $stmtResolvedToday->execute($params);
        $resolvedTodayTickets = (int)$stmtResolvedToday->fetch()['cnt'];

        // 5. Total Assets Count
        $stmtAssets = $db->query("SELECT COUNT(*) as cnt FROM assets");
        $totalAssets = (int)$stmtAssets->fetch()['cnt'];

        // 6. Online Network Devices Count
        $stmtNetOnline = $db->query("SELECT COUNT(*) as cnt FROM network_devices WHERE status = 'online'");
        $onlineNetworkDevices = (int)$stmtNetOnline->fetch()['cnt'];

        // 7. Active Technicians Count
        $stmtTechs = $db->query("SELECT COUNT(*) as cnt FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name IN ('ADMIN', 'IT_MANAGER', 'TECHNICIAN') AND u.status = 'active'");
        $activeTechnicians = (int)$stmtTechs->fetch()['cnt'];

        // CHART 1: Tickets By Status
        $stmtChartStatus = $db->prepare("
            SELECT s.name as label, COUNT(t.id) as value, s.color_code as color
            FROM ticket_statuses s
            LEFT JOIN tickets t ON t.status_id = s.id " . ($userClause ? $userClause : "") . "
            GROUP BY s.id
            ORDER BY s.id ASC
        ");
        $stmtChartStatus->execute($params);
        $ticketsByStatus = $stmtChartStatus->fetchAll();

        // CHART 2: Tickets By Priority
        $stmtChartPriority = $db->prepare("
            SELECT p.name as label, COUNT(t.id) as value, p.color_code as color
            FROM ticket_priorities p
            LEFT JOIN tickets t ON t.priority_id = p.id " . ($userClause ? $userClause : "") . "
            GROUP BY p.id
            ORDER BY p.level ASC
        ");
        $stmtChartPriority->execute($params);
        $ticketsByPriority = $stmtChartPriority->fetchAll();

        // CHART 3: Tickets Over Time (Last 7 Days)
        $stmtChartOverTime = $db->prepare("
            SELECT DATE_FORMAT(t.created_at, '%b %d') as label, COUNT(t.id) as value
            FROM tickets t
            " . ($userClause ? $userClause : "") . "
            GROUP BY DATE(t.created_at)
            ORDER BY DATE(t.created_at) ASC
            LIMIT 7
        ");
        $stmtChartOverTime->execute($params);
        $ticketsOverTime = $stmtChartOverTime->fetchAll();

        // CHART 4: Assets By Category
        $stmtChartAssets = $db->query("
            SELECT c.name as label, COUNT(a.id) as value
            FROM asset_categories c
            LEFT JOIN assets a ON a.category_id = c.id
            GROUP BY c.id
            ORDER BY c.name ASC
        ");
        $assetsByCategory = $stmtChartAssets->fetchAll();

        // Recent Tickets List
        $stmtRecent = $db->prepare("
            SELECT t.id, t.ticket_number, t.title, t.created_at,
                   c.name as category_name,
                   p.name as priority_name, p.color_code as priority_color,
                   s.name as status_name, s.color_code as status_color,
                   cu.username as creator_username, ce.first_name as creator_first_name, ce.last_name as creator_last_name,
                   au.username as assignee_username, ae.first_name as assignee_first_name, ae.last_name as assignee_last_name
            FROM tickets t
            JOIN ticket_categories c ON t.category_id = c.id
            JOIN ticket_priorities p ON t.priority_id = p.id
            JOIN ticket_statuses s ON t.status_id = s.id
            JOIN users cu ON t.created_by_user_id = cu.id
            LEFT JOIN employees ce ON ce.user_id = cu.id
            LEFT JOIN users au ON t.assigned_to_user_id = au.id
            LEFT JOIN employees ae ON ae.user_id = au.id
            " . ($userClause ? $userClause : "") . "
            ORDER BY t.id DESC
            LIMIT 5
        ");
        $stmtRecent->execute($params);
        $recentTickets = $stmtRecent->fetchAll();

        $this->success([
            'metrics' => [
                'open_tickets' => $openTickets,
                'critical_tickets' => $criticalTickets,
                'in_progress_tickets' => $inProgressTickets,
                'resolved_today' => $resolvedTodayTickets,
                'total_assets' => $totalAssets,
                'online_network_devices' => $onlineNetworkDevices,
                'active_technicians' => $activeTechnicians
            ],
            'charts' => [
                'tickets_by_status' => $ticketsByStatus,
                'tickets_by_priority' => $ticketsByPriority,
                'tickets_over_time' => $ticketsOverTime,
                'assets_by_category' => $assetsByCategory
            ],
            'recent_tickets' => $recentTickets
        ], 'Dashboard statistics and charts');
    }
}
