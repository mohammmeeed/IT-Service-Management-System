<?php
// backend/models/TicketModel.php

require_once __DIR__ . '/BaseModel.php';

class TicketModel extends BaseModel {
    protected string $table = 'tickets';

    /**
     * Map status names to Database IDs
     */
    public static function resolveStatusId(mixed $statusInput, PDO $db): int {
        if (is_numeric($statusInput)) {
            return (int)$statusInput;
        }

        $inputStr = strtoupper(trim((string)$statusInput));
        $map = [
            'OPEN' => 'Open',
            'IN_PROGRESS' => 'In Progress',
            'WAITING_USER' => 'On Hold (Vendor/User)',
            'ON_HOLD' => 'On Hold (Vendor/User)',
            'RESOLVED' => 'Resolved',
            'CLOSED' => 'Closed',
            'CANCELLED' => 'Cancelled'
        ];

        $targetName = $map[$inputStr] ?? 'Open';

        $stmt = $db->prepare("SELECT id FROM ticket_statuses WHERE name = :name OR UPPER(name) = :input LIMIT 1");
        $stmt->execute(['name' => $targetName, 'input' => $inputStr]);
        $row = $stmt->fetch();

        return $row ? (int)$row['id'] : 1;
    }

    /**
     * Map priority names to Database IDs
     */
    public static function resolvePriorityId(mixed $prioInput, PDO $db): int {
        if (is_numeric($prioInput)) {
            return (int)$prioInput;
        }

        $inputStr = strtoupper(trim((string)$prioInput));
        $map = [
            'LOW' => 'Low',
            'MEDIUM' => 'Medium',
            'HIGH' => 'High',
            'CRITICAL' => 'Critical'
        ];

        $targetName = $map[$inputStr] ?? 'Medium';

        $stmt = $db->prepare("SELECT id FROM ticket_priorities WHERE name = :name OR UPPER(name) = :input LIMIT 1");
        $stmt->execute(['name' => $targetName, 'input' => $inputStr]);
        $row = $stmt->fetch();

        return $row ? (int)$row['id'] : 2;
    }

    /**
     * Fetch Paginated & Filtered Tickets List
     */
    public function getPaginatedTickets(array $filters, int $page = 1, int $limit = 10, string $sortBy = 'created_at', string $sortOrder = 'DESC'): array {
        $offset = ($page - 1) * $limit;

        $where = ["1=1"];
        $params = [];

        // Role-based scope restrictions
        if (!empty($filters['creator_id'])) {
            $where[] = "t.created_by_user_id = :creator_id";
            $params['creator_id'] = $filters['creator_id'];
        }

        if (!empty($filters['assignee_id'])) {
            $where[] = "t.assigned_to_user_id = :assignee_id";
            $params['assignee_id'] = $filters['assignee_id'];
        }

        if (!empty($filters['user_id'])) {
            // General user scoping (assigned OR created)
            $where[] = "(t.created_by_user_id = :user_id OR t.assigned_to_user_id = :user_id OR t.assigned_to_user_id IS NULL)";
            $params['user_id'] = $filters['user_id'];
        }

        // Filtering by status
        if (!empty($filters['status_id'])) {
            $where[] = "t.status_id = :status_id";
            $params['status_id'] = $filters['status_id'];
        }

        // Filtering by priority
        if (!empty($filters['priority_id'])) {
            $where[] = "t.priority_id = :priority_id";
            $params['priority_id'] = $filters['priority_id'];
        }

        // Filtering by category
        if (!empty($filters['category_id'])) {
            $where[] = "t.category_id = :category_id";
            $params['category_id'] = $filters['category_id'];
        }

        // Search in ticket_number, title, or description
        if (!empty($filters['search'])) {
            $where[] = "(t.ticket_number LIKE :search OR t.title LIKE :search OR t.description LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }

        $whereClause = implode(' AND ', $where);

        // Count total matching records for pagination
        $countSql = "SELECT COUNT(*) as total FROM tickets t WHERE {$whereClause}";
        $totalCount = (int)($this->fetchOne($countSql, $params)['total'] ?? 0);

        // Sorting mapping to prevent SQL injection
        $allowedSorts = [
            'created_at' => 't.created_at',
            'updated_at' => 't.updated_at',
            'priority' => 'p.level',
            'status' => 's.id',
            'title' => 't.title',
            'ticket_number' => 't.ticket_number'
        ];

        $sortColumn = $allowedSorts[$sortBy] ?? 't.created_at';
        $order = (strtoupper($sortOrder) === 'ASC') ? 'ASC' : 'DESC';

        // Select Tickets Query
        $sql = "
            SELECT t.id, t.ticket_number, t.title, t.description, t.due_date, t.resolved_at, t.closed_at, t.created_at, t.updated_at,
                   c.id as category_id, c.name as category_name,
                   p.id as priority_id, p.name as priority_name, p.level as priority_level, p.color_code as priority_color,
                   s.id as status_id, s.name as status_name, s.is_closed as status_closed, s.color_code as status_color,
                   cu.id as requester_id, cu.username as requester_username, cu.email as requester_email,
                   ce.first_name as requester_first_name, ce.last_name as requester_last_name,
                   d.id as department_id, d.name as department_name, d.code as department_code,
                   au.id as technician_id, au.username as technician_username, au.email as technician_email,
                   ae.first_name as technician_first_name, ae.last_name as technician_last_name
            FROM tickets t
            JOIN ticket_categories c ON t.category_id = c.id
            JOIN ticket_priorities p ON t.priority_id = p.id
            JOIN ticket_statuses s ON t.status_id = s.id
            JOIN users cu ON t.created_by_user_id = cu.id
            LEFT JOIN employees ce ON ce.user_id = cu.id
            LEFT JOIN departments d ON ce.department_id = d.id
            LEFT JOIN users au ON t.assigned_to_user_id = au.id
            LEFT JOIN employees ae ON ae.user_id = au.id
            WHERE {$whereClause}
            ORDER BY {$sortColumn} {$order}
            LIMIT :limit OFFSET :offset
        ";

        $stmt = $this->db->prepare($sql);
        foreach ($params as $key => $val) {
            $stmt->bindValue(":{$key}", $val);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();

        $rows = $stmt->fetchAll();

        // Structure response object fields cleanly
        $formatted = array_map([$this, 'formatTicketRecord'], $rows);

        $totalPages = (int)ceil($totalCount / $limit);

        return [
            'tickets' => $formatted,
            'pagination' => [
                'total' => $totalCount,
                'page' => $page,
                'limit' => $limit,
                'total_pages' => $totalPages,
                'has_next_page' => $page < $totalPages,
                'has_prev_page' => $page > 1
            ]
        ];
    }

    /**
     * Get detailed ticket record including comments and audit history
     */
    public function getTicketDetail(int $id): ?array {
        $sql = "
            SELECT t.id, t.ticket_number, t.title, t.description, t.due_date, t.resolved_at, t.closed_at, t.created_at, t.updated_at,
                   c.id as category_id, c.name as category_name, c.description as category_description,
                   p.id as priority_id, p.name as priority_name, p.level as priority_level, p.color_code as priority_color, p.sla_response_hours, p.sla_resolve_hours,
                   s.id as status_id, s.name as status_name, s.is_closed as status_closed, s.color_code as status_color,
                   cu.id as requester_id, cu.username as requester_username, cu.email as requester_email,
                   ce.first_name as requester_first_name, ce.last_name as requester_last_name,
                   d.id as department_id, d.name as department_name, d.code as department_code,
                   au.id as technician_id, au.username as technician_username, au.email as technician_email,
                   ae.first_name as technician_first_name, ae.last_name as technician_last_name,
                   a.id as asset_id, a.asset_tag, a.name as asset_name
            FROM tickets t
            JOIN ticket_categories c ON t.category_id = c.id
            JOIN ticket_priorities p ON t.priority_id = p.id
            JOIN ticket_statuses s ON t.status_id = s.id
            JOIN users cu ON t.created_by_user_id = cu.id
            LEFT JOIN employees ce ON ce.user_id = cu.id
            LEFT JOIN departments d ON ce.department_id = d.id
            LEFT JOIN users au ON t.assigned_to_user_id = au.id
            LEFT JOIN employees ae ON ae.user_id = au.id
            LEFT JOIN assets a ON t.asset_id = a.id
            WHERE t.id = :id
            LIMIT 1
        ";

        $row = $this->fetchOne($sql, ['id' => $id]);
        if (!$row) return null;

        $ticket = $this->formatTicketRecord($row);

        // Fetch Ticket Comments
        $ticket['comments'] = $this->getTicketComments($id);

        // Fetch Ticket Audit Log History
        $ticket['history'] = $this->getTicketHistory($id);

        return $ticket;
    }

    /**
     * Get ticket comments with optional filtering of internal notes
     */
    public function getTicketComments(int $ticketId, bool $includeInternal = true): array {
        $sql = "
            SELECT tc.id, tc.ticket_id, tc.comment, tc.is_internal, tc.created_at, tc.updated_at,
                   u.id as author_id, u.username as author_username, u.email as author_email,
                   r.name as author_role,
                   e.first_name as author_first_name, e.last_name as author_last_name
            FROM ticket_comments tc
            JOIN users u ON tc.user_id = u.id
            JOIN roles r ON u.role_id = r.id
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE tc.ticket_id = :ticket_id
        ";

        if (!$includeInternal) {
            $sql .= " AND tc.is_internal = 0";
        }

        $sql .= " ORDER BY tc.created_at ASC";

        $rows = $this->fetchAll($sql, ['ticket_id' => $ticketId]);

        return array_map(function($c) {
            return [
                'id' => (int)$c['id'],
                'ticket_id' => (int)$c['ticket_id'],
                'comment' => $c['comment'],
                'is_internal' => (bool)$c['is_internal'],
                'created_at' => $c['created_at'],
                'updated_at' => $c['updated_at'],
                'author' => [
                    'id' => (int)$c['author_id'],
                    'username' => $c['author_username'],
                    'first_name' => $c['author_first_name'] ?? $c['author_username'],
                    'last_name' => $c['author_last_name'] ?? '',
                    'role' => $c['author_role']
                ]
            ];
        }, $rows);
    }

    /**
     * Add comment to ticket
     */
    public function addComment(int $ticketId, int $userId, string $commentText, bool $isInternal = false): int {
        $stmt = $this->db->prepare("
            INSERT INTO ticket_comments (ticket_id, user_id, comment, is_internal)
            VALUES (:ticket_id, :user_id, :comment, :is_internal)
        ");
        $stmt->execute([
            'ticket_id' => $ticketId,
            'user_id' => $userId,
            'comment' => $commentText,
            'is_internal' => $isInternal ? 1 : 0
        ]);

        return (int)$this->db->lastInsertId();
    }

    /**
     * Get ticket audit history from activity_logs
     */
    public function getTicketHistory(int $ticketId): array {
        $sql = "
            SELECT al.id, al.action, al.details, al.created_at,
                   u.id as user_id, u.username, r.name as role_name,
                   e.first_name, e.last_name
            FROM activity_logs al
            LEFT JOIN users u ON al.user_id = u.id
            LEFT JOIN roles r ON u.role_id = r.id
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE al.entity_type = 'tickets' AND al.entity_id = :ticket_id
            ORDER BY al.id DESC
        ";
        $rows = $this->fetchAll($sql, ['ticket_id' => $ticketId]);

        return array_map(function($h) {
            return [
                'id' => (int)$h['id'],
                'action' => $h['action'],
                'details' => $h['details'] ? json_decode($h['details'], true) : null,
                'created_at' => $h['created_at'],
                'user' => $h['user_id'] ? [
                    'id' => (int)$h['user_id'],
                    'username' => $h['username'],
                    'first_name' => $h['first_name'] ?? $h['username'],
                    'last_name' => $h['last_name'] ?? '',
                    'role' => $h['role_name']
                ] : null
            ];
        }, $rows);
    }

    /**
     * Update ticket status with resolved_at / closed_at updates
     */
    public function updateTicketStatus(int $ticketId, int $statusId): bool {
        $stmtStatus = $this->db->prepare("SELECT name, is_closed FROM ticket_statuses WHERE id = :id");
        $stmtStatus->execute(['id' => $statusId]);
        $status = $stmtStatus->fetch();

        $resolvedAt = null;
        $closedAt = null;

        if ($status) {
            if ($status['name'] === 'Resolved') {
                $resolvedAt = date('Y-m-d H:i:s');
            } elseif ($status['is_closed']) {
                $closedAt = date('Y-m-d H:i:s');
            }
        }

        $stmt = $this->db->prepare("
            UPDATE tickets
            SET status_id = :status_id,
                resolved_at = COALESCE(:resolved_at, resolved_at),
                closed_at = COALESCE(:closed_at, closed_at)
            WHERE id = :id
        ");

        return $stmt->execute([
            'status_id' => $statusId,
            'resolved_at' => $resolvedAt,
            'closed_at' => $closedAt,
            'id' => $ticketId
        ]);
    }

    /**
     * Assign ticket to technician
     */
    public function assignTechnician(int $ticketId, ?int $technicianUserId): bool {
        $stmt = $this->db->prepare("UPDATE tickets SET assigned_to_user_id = :user_id WHERE id = :id");
        return $stmt->execute(['user_id' => $technicianUserId, 'id' => $ticketId]);
    }

    /**
     * Create new ticket
     */
    public function createTicket(array $data): int {
        $ticketNumber = 'TCK-' . date('Ymd') . '-' . sprintf('%03d', rand(100, 999));

        // Fetch SLA hours for priority
        $stmtPrio = $this->db->prepare("SELECT sla_resolve_hours FROM ticket_priorities WHERE id = :id");
        $stmtPrio->execute(['id' => $data['priority_id']]);
        $prio = $stmtPrio->fetch();
        $hours = $prio['sla_resolve_hours'] ?? 48;
        $dueDate = date('Y-m-d H:i:s', strtotime("+{$hours} hours"));

        $stmt = $this->db->prepare("
            INSERT INTO tickets (ticket_number, title, description, category_id, priority_id, status_id, created_by_user_id, assigned_to_user_id, asset_id, due_date)
            VALUES (:ticket_number, :title, :description, :category_id, :priority_id, :status_id, :created_by_user_id, :assigned_to_user_id, :asset_id, :due_date)
        ");

        $stmt->execute([
            'ticket_number' => $ticketNumber,
            'title' => $data['title'],
            'description' => $data['description'],
            'category_id' => $data['category_id'],
            'priority_id' => $data['priority_id'],
            'status_id' => $data['status_id'] ?? 1, // Open
            'created_by_user_id' => $data['created_by_user_id'],
            'assigned_to_user_id' => $data['assigned_to_user_id'] ?? null,
            'asset_id' => $data['asset_id'] ?? null,
            'due_date' => $dueDate
        ]);

        return (int)$this->db->lastInsertId();
    }

    /**
     * Format SQL row into structured JSON ticket representation
     */
    private function formatTicketRecord(array $r): array {
        return [
            'id' => (int)$r['id'],
            'ticket_number' => $r['ticket_number'],
            'title' => $r['title'],
            'description' => $r['description'],
            'category' => [
                'id' => (int)$r['category_id'],
                'name' => $r['category_name']
            ],
            'priority' => [
                'id' => (int)$r['priority_id'],
                'name' => $r['priority_name'],
                'level' => (int)$r['priority_level'],
                'color_code' => $r['priority_color']
            ],
            'status' => [
                'id' => (int)$r['status_id'],
                'name' => $r['status_name'],
                'is_closed' => (bool)$r['status_closed'],
                'color_code' => $r['status_color']
            ],
            'requester' => [
                'id' => (int)$r['requester_id'],
                'username' => $r['requester_username'],
                'email' => $r['requester_email'],
                'first_name' => $r['requester_first_name'] ?? $r['requester_username'],
                'last_name' => $r['requester_last_name'] ?? ''
            ],
            'department' => $r['department_id'] ? [
                'id' => (int)$r['department_id'],
                'name' => $r['department_name'],
                'code' => $r['department_code']
            ] : null,
            'assigned_technician' => $r['technician_id'] ? [
                'id' => (int)$r['technician_id'],
                'username' => $r['technician_username'],
                'email' => $r['technician_email'],
                'first_name' => $r['technician_first_name'] ?? $r['technician_username'],
                'last_name' => $r['technician_last_name'] ?? ''
            ] : null,
            'asset' => !empty($r['asset_id']) ? [
                'id' => (int)$r['asset_id'],
                'asset_tag' => $r['asset_tag'],
                'name' => $r['asset_name']
            ] : null,
            'due_date' => $r['due_date'],
            'resolved_at' => $r['resolved_at'],
            'closed_at' => $r['closed_at'],
            'created_at' => $r['created_at'],
            'updated_at' => $r['updated_at']
        ];
    }
}
