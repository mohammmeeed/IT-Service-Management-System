<?php
// backend/routes/api.php

require_once __DIR__ . '/Router.php';

// Load Controllers
require_once __DIR__ . '/../controllers/HealthController.php';
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/DashboardController.php';
require_once __DIR__ . '/../controllers/TicketController.php';
require_once __DIR__ . '/../controllers/AssetController.php';
require_once __DIR__ . '/../controllers/NetworkDeviceController.php';
require_once __DIR__ . '/../controllers/SoftwareController.php';
require_once __DIR__ . '/../controllers/KbController.php';
require_once __DIR__ . '/../controllers/NotificationController.php';
require_once __DIR__ . '/../controllers/ReportController.php';
require_once __DIR__ . '/../controllers/UserController.php';

$router = new Router();

// Health Check Endpoint
$router->get('/api/health', [HealthController::class, 'check']);

// Auth Endpoints
$router->post('/api/auth/login', [AuthController::class, 'login']);
$router->post('/api/auth/register', [AuthController::class, 'register']);
$router->post('/api/auth/logout', [AuthController::class, 'logout']);
$router->get('/api/auth/me', [AuthController::class, 'me']);

// Support Tickets Endpoints
$router->get('/api/tickets', [TicketController::class, 'index']);
$router->get('/api/tickets/categories', [TicketController::class, 'meta']);
$router->get('/api/tickets/meta', [TicketController::class, 'meta']);
$router->get('/api/tickets/{id}', [TicketController::class, 'show']);
$router->post('/api/tickets', [TicketController::class, 'store']);
$router->put('/api/tickets/{id}', [TicketController::class, 'update']);
$router->delete('/api/tickets/{id}', [TicketController::class, 'destroy']);
$router->get('/api/tickets/{id}/comments', [TicketController::class, 'getComments']);
$router->post('/api/tickets/{id}/comments', [TicketController::class, 'addComment']);
$router->put('/api/tickets/{id}/status', [TicketController::class, 'updateStatus']);
$router->put('/api/tickets/{id}/assign', [TicketController::class, 'assignTechnician']);

// IT Asset Management (ITAM) Endpoints
$router->get('/api/assets', [AssetController::class, 'index']);
$router->get('/api/assets/meta', [AssetController::class, 'meta']);
$router->get('/api/assets/{id}', [AssetController::class, 'show']);
$router->post('/api/assets', [AssetController::class, 'store']);
$router->put('/api/assets/{id}', [AssetController::class, 'update']);
$router->delete('/api/assets/{id}', [AssetController::class, 'destroy']);
$router->post('/api/assets/{id}/assign', [AssetController::class, 'assign']);
$router->post('/api/assets/{id}/return', [AssetController::class, 'returnAsset']);
$router->get('/api/assets/{id}/history', [AssetController::class, 'history']);

// Network Devices Endpoints
$router->get('/api/network-devices', [NetworkDeviceController::class, 'index']);
$router->get('/api/network-devices/{id}', [NetworkDeviceController::class, 'show']);
$router->post('/api/network-devices', [NetworkDeviceController::class, 'store']);
$router->put('/api/network-devices/{id}', [NetworkDeviceController::class, 'update']);
$router->delete('/api/network-devices/{id}', [NetworkDeviceController::class, 'destroy']);
$router->post('/api/network-devices/{id}/ping', [NetworkDeviceController::class, 'ping']);

// Knowledge Base Endpoints
$router->get('/api/kb', [KbController::class, 'index']);
$router->get('/api/kb/{id}', [KbController::class, 'show']);
$router->post('/api/kb', [KbController::class, 'store']);
$router->put('/api/kb/{id}', [KbController::class, 'update']);
$router->delete('/api/kb/{id}', [KbController::class, 'destroy']);

// Notifications Endpoints
$router->get('/api/notifications', [NotificationController::class, 'index']);
$router->put('/api/notifications/read-all', [NotificationController::class, 'readAll']);
$router->put('/api/notifications/{id}/read', [NotificationController::class, 'read']);

// Reports Analytics Endpoint
$router->get('/api/reports', [ReportController::class, 'index']);

// Users & IAM Endpoints
$router->get('/api/users', [UserController::class, 'index']);
$router->get('/api/users/technicians', [UserController::class, 'technicians']);
$router->get('/api/users/meta', [UserController::class, 'meta']);
$router->post('/api/users', [UserController::class, 'store']);

// Dashboard KPI Endpoint
$router->get('/api/dashboard', [DashboardController::class, 'index']);

return $router;
