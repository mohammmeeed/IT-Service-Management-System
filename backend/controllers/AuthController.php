<?php
// backend/controllers/AuthController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/UserModel.php';
require_once __DIR__ . '/../models/ActivityLog.php';
require_once __DIR__ . '/../helpers/Jwt.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class AuthController extends BaseController {
    private UserModel $userModel;
    private ActivityLog $activityModel;

    public function __construct() {
        parent::__construct();
        $this->userModel = new UserModel();
        $this->activityModel = new ActivityLog();
    }

    /**
     * POST /api/auth/login
     */
    public function login(): void {
        $input = $this->getJsonInput();

        $this->validate($input, [
            'username' => 'required',
            'password' => 'required'
        ]);

        $username = trim($input['username']);
        $password = trim($input['password']);

        // Find user by username or email
        $user = $this->userModel->findByUsernameOrEmail($username);

        // Verify password using native password_verify()
        if (!$user || !password_verify($password, $user['password_hash'])) {
            $this->activityModel->log(null, 'LOGIN_FAILED', 'users', null, ['identifier' => $username]);
            $this->unauthorized('Invalid username/email or password');
        }

        // Account status check
        if ($user['status'] !== 'active') {
            $this->forbidden('Account is inactive or suspended. Contact system administrator.');
        }

        // Update last login timestamp
        $this->userModel->updateLastLogin((int)$user['id']);

        // Log audit event
        $this->activityModel->log((int)$user['id'], 'LOGIN_SUCCESS', 'users', (int)$user['id']);

        // Prepare JWT Payload (Sanitized - NO password included)
        $payload = [
            'id' => (int)$user['id'],
            'username' => $user['username'],
            'email' => $user['email'],
            'role_id' => (int)$user['role_id'],
            'role_name' => $user['role_name'],
            'first_name' => $user['first_name'] ?? '',
            'last_name' => $user['last_name'] ?? '',
            'job_title' => $user['job_title'] ?? '',
            'department_name' => $user['department_name'] ?? ''
        ];

        $token = Jwt::encode($payload);

        $sanitizedUser = UserModel::sanitize($user);

        $this->success([
            'token' => $token,
            'user' => $sanitizedUser
        ], 'Login successful');
    }

    /**
     * POST /api/auth/register
     */
    public function register(): void {
        $input = $this->getJsonInput();

        $this->validate($input, [
            'username' => 'required|min:3|max:50',
            'email' => 'required|email',
            'password' => 'required|min:6'
        ]);

        $username = trim($input['username']);
        $email = strtolower(trim($input['email']));

        // Check if username or email already exists
        if ($this->userModel->exists($username, $email)) {
            $this->error('Username or email address is already registered', 400);
        }

        // Register user securely
        $newUser = $this->userModel->registerUser($input);

        // Generate JWT Token
        $token = Jwt::encode([
            'id' => (int)$newUser['id'],
            'username' => $newUser['username'],
            'email' => $newUser['email'],
            'role_id' => (int)$newUser['role_id'],
            'role_name' => $newUser['role_name'],
            'first_name' => $newUser['first_name'] ?? '',
            'last_name' => $newUser['last_name'] ?? ''
        ]);

        $this->activityModel->log((int)$newUser['id'], 'USER_REGISTER', 'users', (int)$newUser['id']);

        $this->success([
            'token' => $token,
            'user' => $newUser
        ], 'User account created successfully', 201);
    }

    /**
     * POST /api/auth/logout
     */
    public function logout(): void {
        $user = AuthMiddleware::handle();
        
        $this->activityModel->log((int)$user['id'], 'LOGOUT', 'users', (int)$user['id']);

        $this->success(null, 'Successfully logged out');
    }

    /**
     * GET /api/auth/me
     */
    public function me(): void {
        $userPayload = AuthMiddleware::handle();

        $freshUser = $this->userModel->findByIdSanitized((int)$userPayload['id']);

        if (!$freshUser) {
            $this->notFound('User account not found');
        }

        $this->success($freshUser, 'Current user profile');
    }
}
