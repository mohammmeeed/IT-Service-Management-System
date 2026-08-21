<?php
// backend/routes/Router.php

require_once __DIR__ . '/../helpers/Response.php';

class Router {
    private array $routes = [];

    public function add(string $method, string $path, callable|array $handler, array $middleware = []): void {
        $method = strtoupper($method);
        $pattern = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '(?P<$1>[a-zA-Z0-9_-]+)', $path);
        $pattern = "#^" . $pattern . "$#";

        $this->routes[] = [
            'method' => $method,
            'path' => $path,
            'pattern' => $pattern,
            'handler' => $handler,
            'middleware' => $middleware
        ];
    }

    public function get(string $path, callable|array $handler, array $middleware = []): void {
        $this->add('GET', $path, $handler, $middleware);
    }

    public function post(string $path, callable|array $handler, array $middleware = []): void {
        $this->add('POST', $path, $handler, $middleware);
    }

    public function put(string $path, callable|array $handler, array $middleware = []): void {
        $this->add('PUT', $path, $handler, $middleware);
    }

    public function patch(string $path, callable|array $handler, array $middleware = []): void {
        $this->add('PATCH', $path, $handler, $middleware);
    }

    public function delete(string $path, callable|array $handler, array $middleware = []): void {
        $this->add('DELETE', $path, $handler, $middleware);
    }

    public function dispatch(string $method, string $uri): void {
        $method = strtoupper($method);
        $path = parse_url($uri, PHP_URL_PATH);

        // Normalize base subfolder if needed
        $scriptDir = dirname($_SERVER['SCRIPT_NAME']);
        if ($scriptDir !== '/' && strpos($path, $scriptDir) === 0) {
            $path = substr($path, strlen($scriptDir));
        }

        if (empty($path)) {
            $path = '/';
        }

        foreach ($this->routes as $route) {
            if ($route['method'] === $method && preg_match($route['pattern'], $path, $matches)) {
                $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);

                // Run Route Middlewares
                foreach ($route['middleware'] as $mw) {
                    if (is_callable($mw)) {
                        call_user_func($mw);
                    }
                }

                $handler = $route['handler'];

                if (is_array($handler)) {
                    $controllerClass = $handler[0];
                    $methodName = $handler[1];
                    $controller = new $controllerClass();
                    call_user_func_array([$controller, $methodName], [$params]);
                } else {
                    call_user_func_array($handler, [$params]);
                }
                return;
            }
        }

        Response::notFound("Endpoint not found: {$method} {$path}");
    }
}
