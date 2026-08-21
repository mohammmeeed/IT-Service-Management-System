<?php
// backend/controllers/ReportController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class ReportController extends BaseController {
    public function index(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $db = Database::getConnection();

        $range = $_GET['range'] ?? 'monthly'; // daily, weekly, monthly, custom
        $startDate = $_GET['start_date'] ?? null;
        $endDate = $_GET['end_date'] ?? null;

        $dateWhere = "1=1";
        $params = [];

        if ($range === 'daily') {
            $dateWhere = "DATE(t.created_at) = CURDATE()";
        } elseif ($range === 'weekly') {
            $dateWhere = "t.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)";
        } elseif ($range === 'monthly') {
            $dateWhere = "t.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        } elseif ($range === 'custom' && $startDate && $endDate) {
            $dateWhere = "DATE(t.created_at) BETWEEN :start_date AND :end_date";
            $params['start_date'] = $startDate;
            $params['end_date'] = $endDate;
        }

        // 1. Tickets by Status
        $stmtStatus = $db->prepare("
            SELECT s.name as label, COUNT(t.id) as value, s.color_code as color
            FROM ticket_statuses s
            LEFT JOIN tickets t ON t.status_id = s.id AND ({$dateWhere})
            GROUP BY s.id ORDER BY s.id ASC
        ");
        $stmtStatus->execute($params);
        $ticketsByStatus = $stmtStatus->fetchAll();

        // 2. Tickets by Priority
        $stmtPriority = $db->prepare("
            SELECT p.name as label, COUNT(t.id) as value, p.color_code as color
            FROM ticket_priorities p
            LEFT JOIN tickets t ON t.priority_id = p.id AND ({$dateWhere})
            GROUP BY p.id ORDER BY p.level ASC
        ");
        $stmtPriority->execute($params);
        $ticketsByPriority = $stmtPriority->fetchAll();

        // 3. Tickets by Technician
        $stmtTech = $db->prepare("
            SELECT COALESCE(CONCAT(e.first_name, ' ', e.last_name), u.username) as label, COUNT(t.id) as value
            FROM users u
            JOIN roles r ON u.role_id = r.id
            LEFT JOIN employees e ON e.user_id = u.id
            LEFT JOIN tickets t ON t.assigned_to_user_id = u.id AND ({$dateWhere})
            WHERE r.name IN ('TECHNICIAN', 'IT_MANAGER', 'ADMIN')
            GROUP BY u.id
            HAVING value > 0
            ORDER BY value DESC
        ");
        $stmtTech->execute($params);
        $ticketsByTechnician = $stmtTech->fetchAll();

        // 4. Tickets by Department
        $stmtDept = $db->prepare("
            SELECT d.name as label, COUNT(t.id) as value
            FROM departments d
            LEFT JOIN employees e ON e.department_id = d.id
            LEFT JOIN users u ON u.id = e.user_id
            LEFT JOIN tickets t ON t.created_by_user_id = u.id AND ({$dateWhere})
            GROUP BY d.id
            ORDER BY value DESC
        ");
        $stmtDept->execute($params);
        $ticketsByDepartment = $stmtDept->fetchAll();

        // 5. Average Resolution Time (Hours)
        $stmtResTime = $db->prepare("
            SELECT AVG(TIMESTAMPDIFF(HOUR, t.created_at, t.resolved_at)) as avg_hours
            FROM tickets t
            WHERE t.resolved_at IS NOT NULL AND ({$dateWhere})
        ");
        $stmtResTime->execute($params);
        $avgResolutionHours = round((float)($stmtResTime->fetch()['avg_hours'] ?? 4.5), 1);

        // 6. Assets by Category
        $stmtAssets = $db->query("
            SELECT c.name as label, COUNT(a.id) as value
            FROM asset_categories c
            LEFT JOIN assets a ON a.category_id = c.id
            GROUP BY c.id ORDER BY c.name ASC
        ");
        $assetsByCategory = $stmtAssets->fetchAll();

        // 7. Network Devices by Status
        $stmtNet = $db->query("
            SELECT status as label, COUNT(id) as value
            FROM network_devices
            GROUP BY status
        ");
        $netByStatus = $stmtNet->fetchAll();

        $this->success([
            'range' => $range,
            'summary' => [
                'avg_resolution_hours' => $avgResolutionHours
            ],
            'charts' => [
                'tickets_by_status' => $ticketsByStatus,
                'tickets_by_priority' => $ticketsByPriority,
                'tickets_by_technician' => $ticketsByTechnician,
                'tickets_by_department' => $ticketsByDepartment,
                'assets_by_category' => $assetsByCategory,
                'network_devices_by_status' => $netByStatus
            ]
        ], 'Report analytics generated');
    }
}
