<?php
// backend/helpers/Validator.php

class Validator {
    private array $errors = [];

    public function validate(array $data, array $rules): bool {
        $this->errors = [];

        foreach ($rules as $field => $fieldRules) {
            $value = $data[$field] ?? null;
            $ruleList = is_string($fieldRules) ? explode('|', $fieldRules) : $fieldRules;

            foreach ($ruleList as $rule) {
                $ruleName = $rule;
                $parameter = null;

                if (strpos($rule, ':') !== false) {
                    list($ruleName, $parameter) = explode(':', $rule, 2);
                }

                switch ($ruleName) {
                    case 'required':
                        if ($value === null || $value === '' || (is_array($value) && empty($value))) {
                            $this->addError($field, "The {$field} field is required.");
                        }
                        break;

                    case 'email':
                        if (!empty($value) && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                            $this->addError($field, "The {$field} must be a valid email address.");
                        }
                        break;

                    case 'numeric':
                        if (!empty($value) && !is_numeric($value)) {
                            $this->addError($field, "The {$field} must be a number.");
                        }
                        break;

                    case 'min':
                        if (!empty($value)) {
                            if (is_numeric($value) && $value < (float)$parameter) {
                                $this->addError($field, "The {$field} must be at least {$parameter}.");
                            } elseif (is_string($value) && strlen($value) < (int)$parameter) {
                                $this->addError($field, "The {$field} must be at least {$parameter} characters.");
                            }
                        }
                        break;

                    case 'max':
                        if (!empty($value)) {
                            if (is_numeric($value) && $value > (float)$parameter) {
                                $this->addError($field, "The {$field} may not be greater than {$parameter}.");
                            } elseif (is_string($value) && strlen($value) > (int)$parameter) {
                                $this->addError($field, "The {$field} may not be greater than {$parameter} characters.");
                            }
                        }
                        break;

                    case 'in':
                        $allowed = explode(',', $parameter);
                        if (!empty($value) && !in_array((string)$value, $allowed, true)) {
                            $this->addError($field, "The selected {$field} is invalid.");
                        }
                        break;
                }
            }
        }

        return empty($this->errors);
    }

    private function addError(string $field, string $message): void {
        if (!isset($this->errors[$field])) {
            $this->errors[$field] = [];
        }
        $this->errors[$field][] = $message;
    }

    public function getErrors(): array {
        return $this->errors;
    }
}
