<?php
// backend/models/Software.php

require_once __DIR__ . '/../config/database.php';

class Software {
    private PDO $db;

    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }

    public function getAll(): array {
        $stmt = $this->db->query("
            SELECT s.*, 
                   COUNT(si.id) as installed_seats
            FROM software s
            LEFT JOIN software_installations si ON si.software_id = s.id AND si.license_status = 'active'
            GROUP BY s.id
            ORDER BY s.name ASC
        ");
        return $stmt->fetchAll();
    }

    public function create(array $data): int {
        $stmt = $this->db->prepare("
            INSERT INTO software (name, vendor, license_key, license_type, total_licenses, available_licenses, purchase_date, expiration_date, cost)
            VALUES (:name, :vendor, :license_key, :license_type, :total_licenses, :available_licenses, :purchase_date, :expiration_date, :cost)
        ");
        $stmt->execute([
            'name' => $data['name'],
            'vendor' => $data['vendor'] ?? null,
            'license_key' => $data['license_key'] ?? null,
            'license_type' => $data['license_type'] ?? 'subscription',
            'total_licenses' => $data['total_licenses'] ?? 1,
            'available_licenses' => $data['total_licenses'] ?? 1,
            'purchase_date' => $data['purchase_date'] ?? null,
            'expiration_date' => $data['expiration_date'] ?? null,
            'cost' => $data['cost'] ?? null
        ]);
        return (int)$this->db->lastInsertId();
    }
}
