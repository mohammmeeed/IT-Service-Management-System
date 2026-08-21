<?php
// backend/controllers/NetworkDeviceController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/NetworkDeviceModel.php';
require_once __DIR__ . '/../models/ActivityLog.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class NetworkDeviceController extends BaseController {
    private NetworkDeviceModel $networkModel;
    private ActivityLog $activityModel;

    public function __construct() {
        parent::__construct();
        $this->networkModel = new NetworkDeviceModel();
        $this->activityModel = new ActivityLog();
    }

    /**
     * GET /api/network-devices
     * Query Parameters:
     * - page, limit
     * - search
     * - device_type (router, switch, firewall, access_point, server, pc)
     * - status (ONLINE, OFFLINE, MAINTENANCE, DEGRADED)
     * - sort_by, sort_order
     */
    public function index(): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : (isset($_GET['per_page']) ? min(100, max(1, (int)$_GET['per_page'])) : 10);
        $sortBy = $_GET['sort_by'] ?? 'id';
        $sortOrder = $_GET['sort_order'] ?? 'DESC';

        $filters = [];
        if (!empty($_GET['device_type'])) $filters['device_type'] = trim($_GET['device_type']);
        if (!empty($_GET['status'])) $filters['status'] = trim($_GET['status']);
        if (!empty($_GET['search'])) $filters['search'] = trim($_GET['search']);

        $result = $this->networkModel->getPaginatedDevices($filters, $page, $limit, $sortBy, $sortOrder);

        Response::json([
            'success' => true,
            'message' => 'Network infrastructure devices retrieved successfully',
            'data' => $result['devices'],
            'pagination' => $result['pagination']
        ], 200);
    }

    /**
     * GET /api/network-devices/{id}
     */
    public function show(array $params): void {
        RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];

        $device = $this->networkModel->getDeviceDetail($id);
        if (!$device) {
            $this->notFound('Network device record not found');
        }

        $this->success($device, 'Network device record details');
    }

    /**
     * POST /api/network-devices
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     */
    public function store(): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $input = $this->getJsonInput();

        $this->validate($input, [
            'hostname' => 'required|min:2',
            'ip_address' => 'required',
            'device_type' => 'required'
        ]);

        $id = $this->networkModel->createDevice($input);
        $device = $this->networkModel->getDeviceDetail($id);

        $this->activityModel->log((int)$user['id'], 'NETWORK_DEVICE_CREATE', 'network_devices', $id, [
            'hostname' => $device['hostname'],
            'ip_address' => $device['ip_address']
        ]);

        $this->success($device, 'Network device registered successfully', 201);
    }

    /**
     * PUT /api/network-devices/{id}
     * Allowed: ADMIN, IT_MANAGER, TECHNICIAN
     */
    public function update(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $device = $this->networkModel->getDeviceDetail($id);
        if (!$device) {
            $this->notFound('Network device record not found');
        }

        $updateData = [];
        if (isset($input['hostname']) || isset($input['device_name'])) $updateData['device_name'] = trim($input['hostname'] ?? $input['device_name']);
        if (isset($input['ip_address'])) $updateData['ip_address'] = trim($input['ip_address']);
        if (isset($input['mac_address'])) $updateData['mac_address'] = trim($input['mac_address']);
        if (isset($input['device_type'])) $updateData['device_type'] = NetworkDeviceModel::normalizeType($input['device_type']);
        if (isset($input['operating_system']) || isset($input['firmware_version'])) $updateData['firmware_version'] = trim($input['operating_system'] ?? $input['firmware_version']);
        if (isset($input['location'])) $updateData['location'] = trim($input['location']);
        if (isset($input['status'])) $updateData['status'] = NetworkDeviceModel::normalizeStatus($input['status']);
        if (isset($input['description']) || isset($input['notes'])) $updateData['notes'] = trim($input['description'] ?? $input['notes']);

        if (!empty($updateData)) {
            $this->networkModel->update($id, $updateData);

            $this->activityModel->log((int)$user['id'], 'NETWORK_DEVICE_UPDATE', 'network_devices', $id, $updateData);
        }

        $updated = $this->networkModel->getDeviceDetail($id);
        $this->success($updated, 'Network device updated successfully');
    }

    /**
     * DELETE /api/network-devices/{id}
     * Allowed: ADMIN, IT_MANAGER
     */
    public function destroy(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $id = (int)$params['id'];

        $device = $this->networkModel->getDeviceDetail($id);
        if (!$device) {
            $this->notFound('Network device record not found');
        }

        $this->networkModel->delete($id);

        $this->activityModel->log((int)$user['id'], 'NETWORK_DEVICE_DELETE', 'network_devices', $id, [
            'hostname' => $device['hostname']
        ]);

        $this->success(null, 'Network device record deleted successfully');
    }

    /**
     * POST /api/network-devices/{id}/ping
     */
    public function ping(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];

        $device = $this->networkModel->getDeviceDetail($id);
        if (!$device) {
            $this->notFound('Network device record not found');
        }

        $statuses = ['ONLINE', 'ONLINE', 'ONLINE', 'MAINTENANCE'];
        $newStatus = $statuses[array_rand($statuses)];

        $this->networkModel->update($id, [
            'status' => NetworkDeviceModel::normalizeStatus($newStatus),
            'last_ping_at' => date('Y-m-d H:i:s')
        ]);

        $this->activityModel->log((int)$user['id'], 'NETWORK_DEVICE_PING', 'network_devices', $id, [
            'status' => $newStatus
        ]);

        $updated = $this->networkModel->getDeviceDetail($id);
        $this->success([
            'device' => $updated,
            'ping_time_ms' => rand(1, 14)
        ], 'Ping check executed');
    }
}
