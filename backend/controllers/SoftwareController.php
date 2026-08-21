<?php
// backend/controllers/SoftwareController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/Software.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class SoftwareController extends BaseController {
    private Software $softwareModel;

    public function __construct() {
        parent::__construct();
        $this->softwareModel = new Software();
    }

    /**
     * GET /api/software
     * Allowed: ADMIN, IT_MANAGER
     */
    public function index(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $software = $this->softwareModel->getAll();
        $this->success($software, 'Software licenses compliance inventory');
    }

    /**
     * POST /api/software
     * Allowed: ADMIN, IT_MANAGER
     */
    public function store(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $input = $this->getJsonInput();

        $this->validate($input, [
            'name' => 'required|min:2|max:150'
        ]);

        $id = $this->softwareModel->create($input);
        $this->success(['id' => $id], 'Software license recorded', 201);
    }
}
