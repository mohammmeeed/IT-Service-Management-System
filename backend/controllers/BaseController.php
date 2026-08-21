<?php
// backend/controllers/BaseController.php

require_once __DIR__ . '/../helpers/Response.php';
require_once __DIR__ . '/../helpers/Validator.php';

abstract class BaseController {
    protected Validator $validator;

    public function __construct() {
        $this->validator = new Validator();
    }

    protected function getJsonInput(): array {
        $input = file_get_contents('php://input');
        $data = json_decode($input, true);
        return is_array($data) ? $data : [];
    }

    protected function validate(array $data, array $rules): void {
        if (!$this->validator->validate($data, $rules)) {
            Response::validationError($this->validator->getErrors());
        }
    }

    protected function success(mixed $data = null, string $message = 'Success', int $statusCode = 200): void {
        Response::success($data, $message, $statusCode);
    }

    protected function error(string $message = 'An error occurred', int $statusCode = 400, mixed $errors = null): void {
        Response::error($message, $statusCode, $errors);
    }

    protected function notFound(string $message = 'Resource not found'): void {
        Response::notFound($message);
    }

    protected function unauthorized(string $message = 'Unauthorized'): void {
        Response::unauthorized($message);
    }

    protected function forbidden(string $message = 'Forbidden'): void {
        Response::forbidden($message);
    }
}
