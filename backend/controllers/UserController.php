<?php
// backend/controllers/UserController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/UserModel.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class UserController extends BaseController {
    private UserModel $userModel;

    public function __construct() {
        parent::__construct();
        $this->userModel = new UserModel();
    }

    /**
     * GET /api/users
     * Allowed: ADMIN, IT_MANAGER
     */
    public function index(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $users = $this->userModel->findAll([], 'id ASC');
        $sanitized = array_map([UserModel::class, 'sanitize'], $users);
        $this->success($sanitized, 'Users list');
    }

    /**
     * GET /api/users/technicians
     * Allowed: ADMIN, IT_MANAGER
     */
    public function technicians(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $stmt = Database::getConnection()->query("
            SELECT u.id, u.username, u.email, e.first_name, e.last_name, r.name as role_name
            FROM users u
            JOIN roles r ON u.role_id = r.id
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE r.name IN ('ADMIN', 'IT_MANAGER', 'TECHNICIAN') AND u.status = 'active'
            ORDER BY e.first_name ASC
        ");
        $techs = $stmt->fetchAll();
        $this->success($techs, 'Technicians list');
    }

    /**
     * POST /api/users
     * Allowed: ADMIN, IT_MANAGER
     */
    public function store(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $input = $this->getJsonInput();

        $this->validate($input, [
            'username' => 'required|min:3|max:50',
            'email' => 'required|email',
            'password' => 'required|min:6',
            'role_id' => 'required|numeric'
        ]);

        if ($this->userModel->exists($input['username'], $input['email'])) {
            $this->error('Username or email already exists', 400);
        }

        $newUser = $this->userModel->registerUser($input);
        $this->success($newUser, 'User account created', 201);
    }

    public function meta(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $db = Database::getConnection();
        $depts = $db->query("SELECT * FROM departments ORDER BY name ASC")->fetchAll();
        $roles = $db->query("SELECT * FROM roles ORDER BY id ASC")->fetchAll();

        $this->success([
            'departments' => $depts,
            'roles' => $roles
        ], 'User metadata');
    }
}
