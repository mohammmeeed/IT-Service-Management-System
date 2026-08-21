<?php
// backend/index.php - Central Gateway Entry Point

// 1. Load CORS Headers
require_once __DIR__ . '/helpers/Cors.php';
Cors::handle();

// 2. Register Global Error Handler
require_once __DIR__ . '/middleware/ErrorHandler.php';
ErrorHandler::register();

// 3. Load Environment & Config
require_once __DIR__ . '/config/config.php';
Config::load();

// 4. Load API Routes & Dispatch Request
$router = require_once __DIR__ . '/routes/api.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = $_SERVER['REQUEST_URI'] ?? '/';

$router->dispatch($method, $uri);
