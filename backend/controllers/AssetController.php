<?php
// backend/controllers/AssetController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/AssetModel.php';
require_once __DIR__ . '/../models/ActivityLog.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class AssetController extends BaseController {
    private AssetModel $assetModel;
    private ActivityLog $activityModel;
    private Notification $notificationModel;

    public function __construct() {
        parent::__construct();
        $this->assetModel = new AssetModel();
        $this->activityModel = new ActivityLog();
        $this->notificationModel = new Notification();
    }

    /**
     * GET /api/assets
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     * Query Parameters:
     * - page, limit
     * - search
     * - status (AVAILABLE, ASSIGNED, MAINTENANCE, RETIRED, LOST)
     * - category_id
     * - sort_by, sort_order
     */
    public function index(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : (isset($_GET['per_page']) ? min(100, max(1, (int)$_GET['per_page'])) : 10);
        $sortBy = $_GET['sort_by'] ?? 'id';
        $sortOrder = $_GET['sort_order'] ?? 'DESC';

        $filters = [];
        if (!empty($_GET['category_id'])) $filters['category_id'] = (int)$_GET['category_id'];
        if (!empty($_GET['status'])) $filters['status'] = trim($_GET['status']);
        if (!empty($_GET['search'])) $filters['search'] = trim($_GET['search']);

        $result = $this->assetModel->getPaginatedAssets($filters, $page, $limit, $sortBy, $sortOrder);

        Response::json([
            'success' => true,
            'message' => 'IT Assets retrieved successfully',
            'data' => $result['assets'],
            'pagination' => $result['pagination']
        ], 200);
    }

    /**
     * GET /api/assets/{id}
     */
    public function show(array $params): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];

        $asset = $this->assetModel->getAssetDetail($id);
        if (!$asset) {
            $this->notFound('IT Asset record not found');
        }

        $this->success($asset, 'Asset record details retrieved');
    }

    /**
     * POST /api/assets
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     */
    public function store(): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $input = $this->getJsonInput();

        $this->validate($input, [
            'name' => 'required|min:2|max:150',
            'category_id' => 'required|numeric'
        ]);

        $assetId = $this->assetModel->createAsset($input);
        $asset = $this->assetModel->getAssetDetail($assetId);

        $this->activityModel->log((int)$user['id'], 'ASSET_CREATE', 'assets', $assetId, [
            'asset_tag' => $asset['asset_tag'],
            'name' => $asset['name']
        ]);

        $this->success($asset, 'IT Asset registered successfully', 201);
    }

    /**
     * PUT /api/assets/{id}
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     */
    public function update(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $asset = $this->assetModel->getAssetDetail($id);
        if (!$asset) {
            $this->notFound('Asset record not found');
        }

        $updateData = [];
        if (isset($input['name'])) $updateData['name'] = trim($input['name']);
        if (isset($input['category_id'])) $updateData['category_id'] = (int)$input['category_id'];
        if (isset($input['brand']) || isset($input['manufacturer'])) $updateData['manufacturer'] = trim($input['brand'] ?? $input['manufacturer']);
        if (isset($input['model']) || isset($input['model_number'])) $updateData['model_number'] = trim($input['model'] ?? $input['model_number']);
        if (isset($input['serial_number'])) $updateData['serial_number'] = trim($input['serial_number']);
        if (isset($input['location'])) $updateData['location'] = trim($input['location']);
        if (isset($input['status'])) $updateData['status'] = AssetModel::normalizeStatus($input['status']);
        if (isset($input['notes'])) $updateData['notes'] = trim($input['notes']);

        if (!empty($updateData)) {
            $this->assetModel->update($id, $updateData);

            $this->activityModel->log((int)$user['id'], 'ASSET_UPDATE', 'assets', $id, $updateData);
        }

        $updated = $this->assetModel->getAssetDetail($id);
        $this->success($updated, 'Asset updated successfully');
    }

    /**
     * DELETE /api/assets/{id}
     * Allowed: ADMIN, IT_MANAGER
     */
    public function destroy(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $id = (int)$params['id'];

        $asset = $this->assetModel->getAssetDetail($id);
        if (!$asset) {
            $this->notFound('Asset not found');
        }

        $this->assetModel->delete($id);

        $this->activityModel->log((int)$user['id'], 'ASSET_DELETE', 'assets', $id, [
            'asset_tag' => $asset['asset_tag']
        ]);

        $this->success(null, 'Asset record deleted successfully');
    }

    /**
     * POST /api/assets/{id}/assign
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     */
    public function assign(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $this->validate($input, [
            'employee_id' => 'required|numeric'
        ]);

        $asset = $this->assetModel->getAssetDetail($id);
        if (!$asset) {
            $this->notFound('Asset record not found');
        }

        $empId = (int)$input['employee_id'];
        $condition = $input['condition'] ?? 'Good';
        $notes = $input['notes'] ?? null;

        $assignmentId = $this->assetModel->assignAssetToEmployee($id, $empId, (int)$user['id'], $condition, $notes);

        $this->activityModel->log((int)$user['id'], 'ASSET_ASSIGN', 'assets', $id, [
            'employee_id' => $empId,
            'assignment_id' => $assignmentId
        ]);

        $db = Database::getConnection();
        $empStmt = $db->prepare("SELECT user_id FROM employees WHERE id = ?");
        $empStmt->execute([$empId]);
        $empUserId = $empStmt->fetchColumn();

        if ($empUserId) {
            $this->notificationModel->create(
                (int)$empUserId,
                'ASSET_ASSIGNMENT',
                "Asset Assigned: {$asset['name']}",
                "Asset {$asset['asset_tag']} has been assigned to you."
            );
        }

        $updated = $this->assetModel->getAssetDetail($id);
        $this->success($updated, 'Asset assigned to employee successfully');
    }

    /**
     * POST /api/assets/{id}/return
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     */
    public function returnAsset(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $asset = $this->assetModel->getAssetDetail($id);
        if (!$asset) {
            $this->notFound('Asset record not found');
        }

        $conditionOnReturn = $input['condition'] ?? 'Good';
        $notes = $input['notes'] ?? null;

        $this->assetModel->returnAssetFromEmployee($id, $conditionOnReturn, $notes);

        $this->activityModel->log((int)$user['id'], 'ASSET_RETURN', 'assets', $id, [
            'condition_on_return' => $conditionOnReturn
        ]);

        $updated = $this->assetModel->getAssetDetail($id);
        $this->success($updated, 'Asset checked in successfully');
    }

    /**
     * GET /api/assets/{id}/history
     */
    public function history(array $params): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];

        $asset = $this->assetModel->getAssetDetail($id);
        if (!$asset) {
            $this->notFound('Asset record not found');
        }

        $history = $this->assetModel->getAssignmentHistory($id);
        $this->success($history, 'Asset assignment history retrieved');
    }

    public function meta(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $db = Database::getConnection();
        $categories = $db->query("SELECT * FROM asset_categories ORDER BY name ASC")->fetchAll();

        $this->success([
            'categories' => $categories,
            'statuses' => ['AVAILABLE', 'ASSIGNED', 'MAINTENANCE', 'RETIRED', 'LOST']
        ], 'Asset categories & status list');
    }
}
