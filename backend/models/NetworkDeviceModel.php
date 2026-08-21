<?php
// backend/models/NetworkDeviceModel.php

require_once __DIR__ . '/BaseModel.php';

class NetworkDeviceModel extends BaseModel {
    protected string $table = 'network_devices';

    /**
     * Map uppercase device type to database ENUM value
     */
    public static function normalizeType(string $typeInput): string {
        $map = [
            'ROUTER' => 'router',
            'SWITCH' => 'switch',
            'FIREWALL' => 'firewall',
            'ACCESS_POINT' => 'access_point',
            'SERVER' => 'server',
            'PC' => 'other',
            'GATEWAY' => 'gateway',
            'OTHER' => 'other'
        ];
        return $map[strtoupper(trim($typeInput))] ?? strtolower(trim($typeInput));
    }

    /**
     * Map status to database status string
     */
    public static function normalizeStatus(string $statusInput): string {
        $map = [
            'ONLINE' => 'online',
            'OFFLINE' => 'offline',
            'MAINTENANCE' => 'maintenance',
            'DEGRADED' => 'degraded'
        ];
        return $map[strtoupper(trim($statusInput))] ?? 'online';
    }

    public static function formatStatus(string $statusDb): string {
        return strtoupper(trim($statusDb));
    }

    /**
     * Fetch Paginated & Filtered Network Devices List
     */
    public function getPaginatedDevices(array $filters, int $page = 1, int $limit = 10, string $sortBy = 'id', string $sortOrder = 'DESC'): array {
        $offset = ($page - 1) * $limit;

        $where = ["1=1"];
        $params = [];

        if (!empty($filters['device_type'])) {
            $where[] = "nd.device_type = :device_type";
            $params['device_type'] = self::normalizeType($filters['device_type']);
        }

        if (!empty($filters['status'])) {
            $where[] = "nd.status = :status";
            $params['status'] = self::normalizeStatus($filters['status']);
        }

        if (!empty($filters['search'])) {
            $where[] = "(nd.device_name LIKE :search OR nd.ip_address LIKE :search OR nd.mac_address LIKE :search OR nd.location LIKE :search)";
            $params['search'] = '%' . $filters['search'] . '%';
        }

        $whereClause = implode(' AND ', $where);

        $countSql = "SELECT COUNT(*) as total FROM network_devices nd WHERE {$whereClause}";
        $totalCount = (int)($this->fetchOne($countSql, $params)['total'] ?? 0);

        $allowedSorts = [
            'id' => 'nd.id',
            'hostname' => 'nd.device_name',
            'ip_address' => 'nd.ip_address',
            'device_type' => 'nd.device_type',
            'status' => 'nd.status',
            'created_at' => 'nd.created_at'
        ];

        $sortColumn = $allowedSorts[$sortBy] ?? 'nd.id';
        $order = (strtoupper($sortOrder) === 'ASC') ? 'ASC' : 'DESC';

        $sql = "
            SELECT nd.id, nd.asset_id, nd.device_name as hostname, nd.device_type, nd.ip_address, nd.mac_address,
                   nd.subnet_mask, nd.gateway, nd.location, nd.status, nd.firmware_version as operating_system,
                   nd.last_ping_at, nd.notes as description, nd.created_at, nd.updated_at,
                   a.asset_tag, a.name as asset_name
            FROM network_devices nd
            LEFT JOIN assets a ON nd.asset_id = a.id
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
        $formatted = array_map([$this, 'formatDeviceRecord'], $rows);

        $totalPages = (int)ceil($totalCount / $limit);

        return [
            'devices' => $formatted,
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
     * Get single device record
     */
    public function getDeviceDetail(int $id): ?array {
        $sql = "
            SELECT nd.id, nd.asset_id, nd.device_name as hostname, nd.device_type, nd.ip_address, nd.mac_address,
                   nd.subnet_mask, nd.gateway, nd.location, nd.status, nd.firmware_version as operating_system,
                   nd.last_ping_at, nd.notes as description, nd.created_at, nd.updated_at,
                   a.asset_tag, a.name as asset_name
            FROM network_devices nd
            LEFT JOIN assets a ON nd.asset_id = a.id
            WHERE nd.id = :id
            LIMIT 1
        ";

        $row = $this->fetchOne($sql, ['id' => $id]);
        return $row ? $this->formatDeviceRecord($row) : null;
    }

    /**
     * Create network device
     */
    public function createDevice(array $data): int {
        $deviceType = self::normalizeType($data['device_type'] ?? 'switch');
        $status = self::normalizeStatus($data['status'] ?? 'ONLINE');

        $stmt = $this->db->prepare("
            INSERT INTO network_devices (asset_id, device_name, device_type, ip_address, mac_address, subnet_mask, gateway, location, status, firmware_version, notes)
            VALUES (:asset_id, :hostname, :device_type, :ip_address, :mac_address, :subnet_mask, :gateway, :location, :status, :operating_system, :description)
        ");

        $stmt->execute([
            'asset_id' => $data['asset_id'] ?? null,
            'hostname' => $data['hostname'] ?? ($data['device_name'] ?? 'Device'),
            'device_type' => $deviceType,
            'ip_address' => $data['ip_address'],
            'mac_address' => $data['mac_address'] ?? null,
            'subnet_mask' => $data['subnet_mask'] ?? '255.255.255.0',
            'gateway' => $data['gateway'] ?? null,
            'location' => $data['location'] ?? null,
            'status' => $status,
            'operating_system' => $data['operating_system'] ?? ($data['firmware_version'] ?? null),
            'description' => $data['description'] ?? ($data['notes'] ?? null)
        ]);

        return (int)$this->db->lastInsertId();
    }

    /**
     * Format SQL row to output JSON representation
     */
    private function formatDeviceRecord(array $r): array {
        return [
            'id' => (int)$r['id'],
            'hostname' => $r['hostname'],
            'device_name' => $r['hostname'],
            'ip_address' => $r['ip_address'],
            'mac_address' => $r['mac_address'],
            'device_type' => strtoupper($r['device_type']),
            'operating_system' => $r['operating_system'],
            'subnet_mask' => $r['subnet_mask'],
            'gateway' => $r['gateway'],
            'location' => $r['location'],
            'status' => self::formatStatus($r['status']),
            'description' => $r['description'],
            'last_ping_at' => $r['last_ping_at'],
            'linked_asset' => !empty($r['asset_id']) ? [
                'id' => (int)$r['asset_id'],
                'asset_tag' => $r['asset_tag'],
                'name' => $r['asset_name']
            ] : null,
            'created_at' => $r['created_at'],
            'updated_at' => $r['updated_at']
        ];
    }
}
