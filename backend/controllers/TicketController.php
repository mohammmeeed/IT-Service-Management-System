<?php
// backend/controllers/TicketController.php

require_once __DIR__ . '/BaseController.php';
require_once __DIR__ . '/../models/TicketModel.php';
require_once __DIR__ . '/../models/Notification.php';
require_once __DIR__ . '/../models/ActivityLog.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../middleware/RoleMiddleware.php';

class TicketController extends BaseController {
    private TicketModel $ticketModel;
    private Notification $notificationModel;
    private ActivityLog $activityModel;

    public function __construct() {
        parent::__construct();
        $this->ticketModel = new TicketModel();
        $this->notificationModel = new Notification();
        $this->activityModel = new ActivityLog();
    }

    /**
     * GET /api/tickets
     * Query Parameters:
     * - page (default 1)
     * - limit (default 10)
     * - search (matches ticket_number, title, description)
     * - status / status_id (OPEN, IN_PROGRESS, WAITING_USER, RESOLVED, CLOSED, CANCELLED)
     * - priority / priority_id (LOW, MEDIUM, HIGH, CRITICAL)
     * - category_id
     * - sort_by (created_at, priority, status, title)
     * - sort_order (ASC, DESC)
     */
    public function index(): void {
        $user = AuthMiddleware::handle();
        $db = Database::getConnection();

        $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : (isset($_GET['per_page']) ? min(100, max(1, (int)$_GET['per_page'])) : 10);
        $sortBy = $_GET['sort_by'] ?? 'created_at';
        $sortOrder = $_GET['sort_order'] ?? 'DESC';

        $filters = [];

        // Status filter (string or ID)
        if (!empty($_GET['status'])) {
            $filters['status_id'] = TicketModel::resolveStatusId($_GET['status'], $db);
        } elseif (!empty($_GET['status_id'])) {
            $filters['status_id'] = (int)$_GET['status_id'];
        }

        // Priority filter (string or ID)
        if (!empty($_GET['priority'])) {
            $filters['priority_id'] = TicketModel::resolvePriorityId($_GET['priority'], $db);
        } elseif (!empty($_GET['priority_id'])) {
            $filters['priority_id'] = (int)$_GET['priority_id'];
        }

        if (!empty($_GET['category_id'])) {
            $filters['category_id'] = (int)$_GET['category_id'];
        }

        if (!empty($_GET['search'])) {
            $filters['search'] = trim($_GET['search']);
        }

        // Role Scoping
        if ($user['role_name'] === 'EMPLOYEE') {
            $filters['creator_id'] = (int)$user['id'];
        } elseif ($user['role_name'] === 'TECHNICIAN') {
            $filters['user_id'] = (int)$user['id'];
        }

        $result = $this->ticketModel->getPaginatedTickets($filters, $page, $limit, $sortBy, $sortOrder);

        Response::json([
            'success' => true,
            'message' => 'Tickets retrieved successfully',
            'data' => $result['tickets'],
            'pagination' => $result['pagination']
        ], 200);
    }

    /**
     * GET /api/tickets/{id}
     * Full ticket details + requester + technician + department + comments + history logs
     */
    public function show(array $params): void {
        $user = AuthMiddleware::handle();
        $id = (int)$params['id'];

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        // Scope verification
        if ($user['role_name'] === 'EMPLOYEE' && (int)$ticket['requester']['id'] !== (int)$user['id']) {
            $this->forbidden('Forbidden: You can only view your own support tickets');
        }

        // For employees, filter out internal comments from the comments list
        if ($user['role_name'] === 'EMPLOYEE' && isset($ticket['comments'])) {
            $ticket['comments'] = array_values(array_filter($ticket['comments'], fn($c) => !$c['is_internal']));
        }

        $this->success($ticket, 'Ticket details retrieved successfully');
    }

    /**
     * POST /api/tickets
     * Create ticket
     */
    public function store(): void {
        $user = AuthMiddleware::handle();
        $input = $this->getJsonInput();
        $db = Database::getConnection();

        $this->validate($input, [
            'title' => 'required|min:3|max:200',
            'description' => 'required|min:5'
        ]);

        $categoryId = !empty($input['category_id']) ? (int)$input['category_id'] : 1;
        $priorityId = !empty($input['priority']) ? TicketModel::resolvePriorityId($input['priority'], $db) : (!empty($input['priority_id']) ? (int)$input['priority_id'] : 2);

        $data = [
            'title' => trim($input['title']),
            'description' => trim($input['description']),
            'category_id' => $categoryId,
            'priority_id' => $priorityId,
            'status_id' => 1, // Open
            'created_by_user_id' => (int)$user['id'],
            'assigned_to_user_id' => !empty($input['assigned_to_user_id']) ? (int)$input['assigned_to_user_id'] : null,
            'asset_id' => !empty($input['asset_id']) ? (int)$input['asset_id'] : null
        ];

        $ticketId = $this->ticketModel->createTicket($data);

        // Record creation in activity_logs for history tracking
        $this->activityModel->log((int)$user['id'], 'TICKET_CREATE', 'tickets', $ticketId, [
            'title' => $data['title'],
            'priority_id' => $priorityId,
            'category_id' => $categoryId
        ]);

        $createdTicket = $this->ticketModel->getTicketDetail($ticketId);
        $this->success($createdTicket, 'Support ticket created successfully', 201);
    }

    /**
     * PUT /api/tickets/{id}
     * Update ticket title, description, category, priority
     */
    public function update(array $params): void {
        $user = AuthMiddleware::handle();
        $id = (int)$params['id'];
        $input = $this->getJsonInput();
        $db = Database::getConnection();

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        // Scope check
        if ($user['role_name'] === 'EMPLOYEE' && (int)$ticket['requester']['id'] !== (int)$user['id']) {
            $this->forbidden('Forbidden: You can only edit your own tickets');
        }

        $updateData = [];
        if (isset($input['title'])) $updateData['title'] = trim($input['title']);
        if (isset($input['description'])) $updateData['description'] = trim($input['description']);
        if (isset($input['category_id'])) $updateData['category_id'] = (int)$input['category_id'];
        if (isset($input['priority'])) $updateData['priority_id'] = TicketModel::resolvePriorityId($input['priority'], $db);
        elseif (isset($input['priority_id'])) $updateData['priority_id'] = (int)$input['priority_id'];

        if (!empty($updateData)) {
            $this->ticketModel->update($id, $updateData);

            $this->activityModel->log((int)$user['id'], 'TICKET_UPDATE', 'tickets', $id, $updateData);
        }

        $updated = $this->ticketModel->getTicketDetail($id);
        $this->success($updated, 'Ticket updated successfully');
    }

    /**
     * DELETE /api/tickets/{id}
     * Delete ticket (Allowed for ADMIN & IT_MANAGER, or EMPLOYEE cancelling own open ticket)
     */
    public function destroy(array $params): void {
        $user = AuthMiddleware::handle();
        $id = (int)$params['id'];

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        if ($user['role_name'] === 'EMPLOYEE') {
            if ((int)$ticket['requester']['id'] !== (int)$user['id']) {
                $this->forbidden('Forbidden: You can only delete/cancel your own tickets');
            }
        } elseif (!in_array($user['role_name'], ['ADMIN', 'IT_MANAGER'])) {
            $this->forbidden('Forbidden: Only IT Managers and Admins can delete tickets');
        }

        $this->ticketModel->delete($id);

        $this->activityModel->log((int)$user['id'], 'TICKET_DELETE', 'tickets', $id, [
            'ticket_number' => $ticket['ticket_number']
        ]);

        $this->success(null, 'Ticket deleted successfully');
    }

    /**
     * GET /api/tickets/{id}/comments
     */
    public function getComments(array $params): void {
        $user = AuthMiddleware::handle();
        $id = (int)$params['id'];

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        $includeInternal = ($user['role_name'] !== 'EMPLOYEE');
        $comments = $this->ticketModel->getTicketComments($id, $includeInternal);

        $this->success($comments, 'Ticket comments retrieved');
    }

    /**
     * POST /api/tickets/{id}/comments
     */
    public function addComment(array $params): void {
        $user = AuthMiddleware::handle();
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $this->validate($input, [
            'comment' => 'required|min:1'
        ]);

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        // Scope check for employee
        if ($user['role_name'] === 'EMPLOYEE' && (int)$ticket['requester']['id'] !== (int)$user['id']) {
            $this->forbidden('Forbidden: You can only comment on your own tickets');
        }

        $isInternal = !empty($input['is_internal']) && in_array($user['role_name'], ['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);

        $commentId = $this->ticketModel->addComment($id, (int)$user['id'], trim($input['comment']), $isInternal);

        // Record history log
        $this->activityModel->log((int)$user['id'], 'TICKET_COMMENT_ADD', 'tickets', $id, [
            'comment_id' => $commentId,
            'is_internal' => $isInternal
        ]);

        // Notify reporter if comment was added by technician
        if (!$isInternal && (int)$ticket['requester']['id'] !== (int)$user['id']) {
            $this->notificationModel->create(
                (int)$ticket['requester']['id'],
                "New comment on ticket {$ticket['ticket_number']}",
                "{$user['first_name']} replied to your ticket.",
                'ticket_update',
                "/tickets/{$id}"
            );
        }

        $comments = $this->ticketModel->getTicketComments($id, ($user['role_name'] !== 'EMPLOYEE'));
        $this->success($comments, 'Comment added successfully', 201);
    }

    /**
     * PUT /api/tickets/{id}/status
     * Statuses: OPEN, IN_PROGRESS, WAITING_USER, RESOLVED, CLOSED, CANCELLED
     */
    public function updateStatus(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER', 'TECHNICIAN']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();
        $db = Database::getConnection();

        $statusInput = $input['status'] ?? $input['status_id'] ?? null;
        if (!$statusInput) {
            $this->error('status or status_id is required', 400);
        }

        $statusId = TicketModel::resolveStatusId($statusInput, $db);

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        $this->ticketModel->updateTicketStatus($id, $statusId);

        // Record history log
        $this->activityModel->log((int)$user['id'], 'TICKET_STATUS_CHANGE', 'tickets', $id, [
            'old_status' => $ticket['status']['name'],
            'new_status_id' => $statusId
        ]);

        // Notify reporter
        if ((int)$ticket['requester']['id'] !== (int)$user['id']) {
            $this->notificationModel->create(
                (int)$ticket['requester']['id'],
                "Ticket Status Updated: {$ticket['ticket_number']}",
                "Your ticket status has been updated.",
                'ticket_update',
                "/tickets/{$id}"
            );
        }

        $updated = $this->ticketModel->getTicketDetail($id);
        $this->success($updated, 'Ticket status updated successfully');
    }

    /**
     * PUT /api/tickets/{id}/assign
     */
    public function assignTechnician(array $params): void {
        $user = RoleMiddleware::authorize(['ADMIN', 'IT_MANAGER']);
        $id = (int)$params['id'];
        $input = $this->getJsonInput();

        $techUserId = !empty($input['assigned_to_user_id']) ? (int)$input['assigned_to_user_id'] : (!empty($input['technician_id']) ? (int)$input['technician_id'] : null);

        $ticket = $this->ticketModel->getTicketDetail($id);
        if (!$ticket) {
            $this->notFound('Ticket not found');
        }

        $this->ticketModel->assignTechnician($id, $techUserId);

        // Record history log
        $this->activityModel->log((int)$user['id'], 'TICKET_ASSIGN_TECHNICIAN', 'tickets', $id, [
            'technician_id' => $techUserId
        ]);

        if ($techUserId) {
            $this->notificationModel->create(
                $techUserId,
                "Ticket Assigned: {$ticket['ticket_number']}",
                "You have been assigned to ticket '{$ticket['title']}'.",
                'ticket_update',
                "/tickets/{$id}"
            );
        }

        $updated = $this->ticketModel->getTicketDetail($id);
        $this->success($updated, 'Technician assigned successfully');
    }

    /**
     * GET /api/tickets/categories or /api/tickets/meta
     */
    public function meta(): void {
        AuthMiddleware::handle();
        $db = Database::getConnection();

        $categories = $db->query("SELECT * FROM ticket_categories ORDER BY name ASC")->fetchAll();
        $priorities = $db->query("SELECT * FROM ticket_priorities ORDER BY level ASC")->fetchAll();
        $statuses = $db->query("SELECT * FROM ticket_statuses ORDER BY id ASC")->fetchAll();

        $this->success([
            'categories' => $categories,
            'priorities' => $priorities,
            'statuses' => $statuses
        ], 'Ticket categories, priorities, and statuses metadata');
    }
}
