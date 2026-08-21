<?php
// backend/models/AssetModel.php

require_once __DIR__ . '/BaseModel.php';

class AssetModel extends BaseModel {
    protected string $table = 'assets';

    /**
     * Map uppercase asset status string to DB enum value
     */
    public static function normalizeStatus(string $statusInput): string {
        $map = [
            'AVAILABLE' => 'available',
            'ASSIGNED' => 'assigned',
            'MAINTENANCE' => 'under_repair',
            'UNDER_REPAIR' => 'under_repair',
            'RETIRED' => 'retired',
            'LOST' => 'disposed',
            'DISPOSED' => 'disposed'
        ];
        return $map[strtoupper(trim($statusInput))] ?? 'available';
    }

    /**
     * Format DB status string to clean uppercase output
     */
    public static function formatStatus(string $statusDb): string {
        $map = [
            'available' => 'AVAILABLE',
            'assigned' => 'ASSIGNED',
            'under_repair' => 'MAINTENANCE',
            'retired' => 'RETIRED',
            'disposed' => 'LOST'
        ];
        return $map[strtolower(trim($statusDb))] ?? strtoupper($statusDb);
    }

    /**
     * Fetch Paginated & Filtered Assets List
     */
    public function getPaginatedAssets(array $filters, int $page = 1, int $limit = 10, string $sortBy = 'id', string $sortOrder = 'DESC'): array {
        $offset = ($page - 1) * $limit;

        $where = ["1=1"];
        $params = [];

        if (!empty($filters['category_id'])) {
            $where[] = "a.category_id = :category_id";
            $params['category_id'] = $filters['category_id'];
        }

        if (!empty($filters['status'])) {
            $where[] = "a.status = :status";
            $params['status'] = self::normalizeStatus($filters['status']);
        }

        if (!empty($filters['search'])) {
            $where[] = "(a.asset_tag LIKE :search OR a.name LIKE :search OR a.serial_number LIKE :search OR a.manufacturer LIKE :search OR a.model_number LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }

        $whereClause = implode(' AND ', $where);

        // Count total matching records
        $countSql = "SELECT COUNT(*) as total FROM assets a WHERE {$whereClause}";
        $totalCount = (int)($this->fetchOne($countSql, $params)['total'] ?? 0);

        $allowedSorts = [
            'id' => 'a.id',
            'name' => 'a.name',
            'asset_tag' => 'a.asset_tag',
            'purchase_date' => 'a.purchase_date',
            'purchase_cost' => 'a.purchase_cost',
            'status' => 'a.status'
        ];

        $sortColumn = $allowedSorts[$sortBy] ?? 'a.id';
        $order = (strtoupper($sortOrder) === 'ASC') ? 'ASC' : 'DESC';

        $sql = "
            SELECT a.id, a.asset_tag, a.name, a.serial_number, a.model_number, a.manufacturer as brand,
                   a.purchase_date, a.purchase_cost, a.warranty_expiration, a.status, a.location, a.notes,
                   a.created_at, a.updated_at,
                   c.id as category_id, c.name as category_name,
                   aa.id as current_assignment_id, aa.assigned_date,
                   e.id as assigned_employee_id, e.first_name as assigned_employee_first_name, e.last_name as assigned_employee_last_name, e.job_title as assigned_employee_title,
                   u.email as assigned_employee_email
            FROM assets a
            JOIN asset_categories c ON a.category_id = c.id
            LEFT JOIN asset_assignments aa ON aa.asset_id = a.id AND aa.returned_date IS NULL
            LEFT JOIN employees e ON aa.assigned_to_employee_id = e.id
            LEFT JOIN users u ON e.user_id = u.id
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
        $formatted = array_map([$this, 'formatAssetRecord'], $rows);

        $totalPages = (int)ceil($totalCount / $limit);

        return [
            'assets' => $formatted,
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
     * Get detailed asset record including assignment history
     */
    public function getAssetDetail(int $id): ?array {
        $sql = "
            SELECT a.id, a.asset_tag, a.name, a.serial_number, a.model_number, a.manufacturer as brand,
                   a.purchase_date, a.purchase_cost, a.warranty_expiration, a.status, a.location, a.notes,
                   a.created_at, a.updated_at,
                   c.id as category_id, c.name as category_name, c.description as category_description,
                   aa.id as current_assignment_id, aa.assigned_date,
                   e.id as assigned_employee_id, e.first_name as assigned_employee_first_name, e.last_name as assigned_employee_last_name, e.job_title as assigned_employee_title,
                   u.email as assigned_employee_email
            FROM assets a
            JOIN asset_categories c ON a.category_id = c.id
            LEFT JOIN asset_assignments aa ON aa.asset_id = a.id AND aa.returned_date IS NULL
            LEFT JOIN employees e ON aa.assigned_to_employee_id = e.id
            LEFT JOIN users u ON e.user_id = u.id
            WHERE a.id = :id
            LIMIT 1
        ";

        $row = $this->fetchOne($sql, ['id' => $id]);
        if (!$row) return null;

        $asset = $this->formatAssetRecord($row);

        // Include full assignment history array
        $asset['assignment_history'] = $this->getAssignmentHistory($id);

        return $asset;
    }

    /**
     * Assign an asset to an employee
     */
    public function assignAssetToEmployee(int $assetId, int $employeeId, int $assignedByUserId, ?string $condition = 'Good', ?string $notes = null): int {
        // Close previous active assignment if exists
        $this->query(
            "UPDATE asset_assignments SET returned_date = NOW() WHERE asset_id = :asset_id AND returned_date IS NULL",
            ['asset_id' => $assetId]
        );

        // Insert new assignment record
        $stmt = $this->db->prepare("
            INSERT INTO asset_assignments (asset_id, assigned_to_employee_id, assigned_by_user_id, condition_on_assign, notes)
            VALUES (:asset_id, :employee_id, :assigned_by, :condition, :notes)
        ");
        $stmt->execute([
            'asset_id' => $assetId,
            'employee_id' => $employeeId,
            'assigned_by' => $assignedByUserId,
            'condition' => $condition,
            'notes' => $notes
        ]);

        $assignmentId = (int)$this->db->lastInsertId();

        // Update asset status to ASSIGNED ('assigned')
        $this->query("UPDATE assets SET status = 'assigned' WHERE id = :id", ['id' => $assetId]);

        return $assignmentId;
    }

    /**
     * Check in / Return asset from employee
     */
    public function returnAssetFromEmployee(int $assetId, ?string $conditionOnReturn = 'Good', ?string $notes = null): bool {
        $stmt = $this->db->prepare("
            UPDATE asset_assignments
            SET returned_date = NOW(),
                condition_on_return = :condition,
                notes = COALESCE(:notes, notes)
            WHERE asset_id = :asset_id AND returned_date IS NULL
        ");
        $stmt->execute([
            'asset_id' => $assetId,
            'condition' => $conditionOnReturn,
            'notes' => $notes
        ]);

        // Update asset status to AVAILABLE ('available')
        $this->query("UPDATE assets SET status = 'available' WHERE id = :id", ['id' => $assetId]);

        return true;
    }

    /**
     * Fetch assignment history for asset
     */
    public function getAssignmentHistory(int $assetId): array {
        $sql = "
            SELECT aa.id, aa.assigned_date, aa.returned_date, aa.condition_on_assign, aa.condition_on_return, aa.notes,
                   e.id as employee_id, e.employee_code, e.first_name, e.last_name, e.job_title,
                   u.email as employee_email,
                   ab.username as assigned_by_username
            FROM asset_assignments aa
            LEFT JOIN employees e ON aa.assigned_to_employee_id = e.id
            LEFT JOIN users u ON e.user_id = u.id
            JOIN users ab ON aa.assigned_by_user_id = ab.id
            WHERE aa.asset_id = :asset_id
            ORDER BY aa.id DESC
        ";

        $rows = $this->fetchAll($sql, ['asset_id' => $assetId]);

        return array_map(function($h) {
            return [
                'id' => (int)$h['id'],
                'assigned_date' => $h['assigned_date'],
                'returned_date' => $h['returned_date'],
                'condition_on_assign' => $h['condition_on_assign'],
                'condition_on_return' => $h['condition_on_return'],
                'notes' => $h['notes'],
                'assigned_employee' => $h['employee_id'] ? [
                    'id' => (int)$h['employee_id'],
                    'employee_code' => $h['employee_code'],
                    'first_name' => $h['first_name'],
                    'last_name' => $h['last_name'],
                    'email' => $h['employee_email'],
                    'job_title' => $h['job_title']
                ] : null,
                'assigned_by' => $h['assigned_by_username']
            ];
        }, $rows);
    }

    /**
     * Create asset record
     */
    public function createAsset(array $data): int {
        $assetTag = $data['asset_tag'] ?? 'AST-' . date('Y') . '-' . sprintf('%03d', rand(100, 999));
        $statusDb = self::normalizeStatus($data['status'] ?? 'AVAILABLE');

        $stmt = $this->db->prepare("
            INSERT INTO assets (asset_tag, name, category_id, serial_number, model_number, manufacturer, purchase_date, purchase_cost, warranty_expiration, status, location, notes)
            VALUES (:asset_tag, :name, :category_id, :serial_number, :model_number, :brand, :purchase_date, :purchase_cost, :warranty_expiration, :status, :location, :notes)
        ");

        $stmt->execute([
            'asset_tag' => $assetTag,
            'name' => $data['name'],
            'category_id' => $data['category_id'],
            'serial_number' => $data['serial_number'] ?? null,
            'model_number' => $data['model_number'] ?? ($data['model'] ?? null),
            'brand' => $data['brand'] ?? ($data['manufacturer'] ?? null),
            'purchase_date' => $data['purchase_date'] ?? null,
            'purchase_cost' => $data['purchase_cost'] ?? null,
            'warranty_expiration' => $data['warranty_expiration'] ?? null,
            'status' => $statusDb,
            'location' => $data['location'] ?? null,
            'notes' => $data['notes'] ?? null
        ]);

        return (int)$this->db->lastInsertId();
    }

    /**
     * Format SQL row into clean output JSON structure
     */
    private function formatAssetRecord(array $r): array {
        return [
            'id' => (int)$r['id'],
            'asset_id' => (int)$r['id'],
            'asset_tag' => $r['asset_tag'],
            'name' => $r['name'],
            'category' => [
                'id' => (int)$r['category_id'],
                'name' => $r['category_name']
            ],
            'brand' => $r['brand'],
            'model' => $r['model_number'],
            'serial_number' => $r['serial_number'],
            'purchase_date' => $r['purchase_date'],
            'purchase_cost' => $r['purchase_cost'] ? (float)$r['purchase_cost'] : null,
            'warranty_expiration' => $r['warranty_expiration'],
            'status' => self::formatStatus($r['status']),
            'location' => $r['location'],
            'assigned_employee' => !empty($r['assigned_employee_id']) ? [
                'id' => (int)$r['assigned_employee_id'],
                'first_name' => $r['assigned_employee_first_name'],
                'last_name' => $r['assigned_employee_last_name'],
                'email' => $r['assigned_employee_email'],
                'job_title' => $r['assigned_employee_title']
            ] : null,
            'notes' => $r['notes'],
            'created_at' => $r['created_at'],
            'updated_at' => $r['updated_at']
        ];
    }
}
