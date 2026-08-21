<?php
// backend/models/UserModel.php

require_once __DIR__ . '/BaseModel.php';

class UserModel extends BaseModel {
    protected string $table = 'users';

    /**
     * Find user by username or email for authentication (includes password_hash)
     */
    public function findByUsernameOrEmail(string $identifier): ?array {
        $sql = "
            SELECT u.*, 
                   r.name as role_name, r.description as role_description,
                   e.id as employee_id, e.employee_code, e.first_name, e.last_name, e.phone, e.job_title, e.office_location,
                   d.id as department_id, d.name as department_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            LEFT JOIN employees e ON e.user_id = u.id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE (u.username = :identifier OR u.email = :identifier)
            LIMIT 1
        ";
        return $this->fetchOne($sql, ['identifier' => $identifier]);
    }

    /**
     * Find user profile by ID (Sanitized, password_hash excluded)
     */
    public function findByIdSanitized(int $id): ?array {
        $sql = "
            SELECT u.id, u.role_id, u.username, u.email, u.status, u.last_login_at, u.created_at, u.updated_at,
                   r.name as role_name, r.description as role_description,
                   e.id as employee_id, e.employee_code, e.first_name, e.last_name, e.phone, e.job_title, e.office_location,
                   d.id as department_id, d.name as department_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            LEFT JOIN employees e ON e.user_id = u.id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE u.id = :id
            LIMIT 1
        ";
        return $this->fetchOne($sql, ['id' => $id]);
    }

    /**
     * Register a new user account with hashed password
     */
    public function registerUser(array $data): array {
        // Hash password securely using PHP 8 password_hash
        $hashedPassword = password_hash($data['password'], PASSWORD_BCRYPT);

        // Fetch role_id by role_name if passed as string (default to EMPLOYEE = 4)
        $roleId = $data['role_id'] ?? null;
        if (!$roleId && !empty($data['role_name'])) {
            $stmtRole = $this->db->prepare("SELECT id FROM roles WHERE name = :name LIMIT 1");
            $stmtRole->execute(['name' => strtoupper($data['role_name'])]);
            $roleRow = $stmtRole->fetch();
            $roleId = $roleRow ? (int)$roleRow['id'] : 4;
        }

        if (!$roleId) {
            $roleId = 4; // EMPLOYEE by default
        }

        $userId = $this->create([
            'role_id' => $roleId,
            'username' => trim($data['username']),
            'email' => strtolower(trim($data['email'])),
            'password_hash' => $hashedPassword,
            'status' => 'active'
        ]);

        // Create linked employee profile if details are supplied
        if (!empty($data['first_name']) && !empty($data['last_name'])) {
            $deptId = $data['department_id'] ?? 3; // HR or default department
            $empCode = $data['employee_code'] ?? 'EMP-' . str_pad((string)$userId, 3, '0', STR_PAD_LEFT);

            $stmtEmp = $this->db->prepare("
                INSERT INTO employees (user_id, department_id, employee_code, first_name, last_name, phone, job_title, office_location)
                VALUES (:user_id, :department_id, :employee_code, :first_name, :last_name, :phone, :job_title, :office_location)
            ");
            $stmtEmp->execute([
                'user_id' => $userId,
                'department_id' => $deptId,
                'employee_code' => $empCode,
                'first_name' => trim($data['first_name']),
                'last_name' => trim($data['last_name']),
                'phone' => $data['phone'] ?? null,
                'job_title' => $data['job_title'] ?? 'Staff',
                'office_location' => $data['office_location'] ?? null
            ]);
        }

        return $this->findByIdSanitized($userId);
    }

    /**
     * Update last_login_at timestamp
     */
    public function updateLastLogin(int $userId): void {
        $this->query("UPDATE users SET last_login_at = NOW() WHERE id = :id", ['id' => $userId]);
    }

    /**
     * Check if username or email already exists
     */
    public function exists(string $username, string $email): bool {
        $result = $this->fetchOne(
            "SELECT id FROM users WHERE username = :username OR email = :email LIMIT 1",
            ['username' => $username, 'email' => $email]
        );
        return $result !== null;
    }

    /**
     * Strip password_hash from array before JSON serialization
     */
    public static function sanitize(array $user): array {
        unset($user['password_hash']);
        return $user;
    }
}
