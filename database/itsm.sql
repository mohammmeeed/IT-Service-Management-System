-- ==========================================
-- IT Service Management System (ITSM) Database
-- MySQL 8.0 / phpMyAdmin Compatible
-- Engine: InnoDB | Character Set: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ==========================================

CREATE DATABASE IF NOT EXISTS `itsm_db` 
  DEFAULT CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE `itsm_db`;

-- Disable FK checks temporarily for safe dropping if re-running
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `activity_logs`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `kb_articles`;
DROP TABLE IF EXISTS `kb_categories`;
DROP TABLE IF EXISTS `software_installations`;
DROP TABLE IF EXISTS `software`;
DROP TABLE IF EXISTS `ticket_attachments`;
DROP TABLE IF EXISTS `ticket_comments`;
DROP TABLE IF EXISTS `tickets`;
DROP TABLE IF EXISTS `network_devices`;
DROP TABLE IF EXISTS `asset_assignments`;
DROP TABLE IF EXISTS `assets`;
DROP TABLE IF EXISTS `asset_categories`;
DROP TABLE IF EXISTS `ticket_statuses`;
DROP TABLE IF EXISTS `ticket_priorities`;
DROP TABLE IF EXISTS `ticket_categories`;
DROP TABLE IF EXISTS `employees`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `roles`;
DROP TABLE IF EXISTS `departments`;

SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================
-- 1. DEPARTMENTS TABLE
-- ==========================================
CREATE TABLE `departments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `code` VARCHAR(20) NULL UNIQUE,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 2. ROLES TABLE
-- ==========================================
CREATE TABLE `roles` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `description` VARCHAR(255) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 3. USERS TABLE
-- ==========================================
CREATE TABLE `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `role_id` INT UNSIGNED NOT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `status` ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active',
  `last_login_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_users_role` (`role_id`),
  INDEX `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 4. EMPLOYEES TABLE
-- ==========================================
CREATE TABLE `employees` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NULL UNIQUE,
  `department_id` INT UNSIGNED NOT NULL,
  `employee_code` VARCHAR(30) NOT NULL UNIQUE,
  `first_name` VARCHAR(50) NOT NULL,
  `last_name` VARCHAR(50) NOT NULL,
  `phone` VARCHAR(20) NULL,
  `job_title` VARCHAR(100) NULL,
  `office_location` VARCHAR(100) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_employees_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_employees_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_employees_department` (`department_id`),
  INDEX `idx_employees_name` (`last_name`, `first_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 5. TICKET CATEGORIES TABLE
-- ==========================================
CREATE TABLE `ticket_categories` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 6. TICKET PRIORITIES TABLE
-- ==========================================
CREATE TABLE `ticket_priorities` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `level` TINYINT UNSIGNED NOT NULL UNIQUE,
  `sla_response_hours` INT UNSIGNED NOT NULL DEFAULT 24,
  `sla_resolve_hours` INT UNSIGNED NOT NULL DEFAULT 72,
  `color_code` VARCHAR(10) NOT NULL DEFAULT '#6c757d',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 7. TICKET STATUSES TABLE
-- ==========================================
CREATE TABLE `ticket_statuses` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(50) NOT NULL UNIQUE,
  `is_closed` TINYINT(1) NOT NULL DEFAULT 0,
  `color_code` VARCHAR(10) NOT NULL DEFAULT '#0d6efd',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 8. ASSET CATEGORIES TABLE
-- ==========================================
CREATE TABLE `asset_categories` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 9. IT ASSETS TABLE
-- ==========================================
CREATE TABLE `assets` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `asset_tag` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `serial_number` VARCHAR(100) NULL UNIQUE,
  `model_number` VARCHAR(100) NULL,
  `manufacturer` VARCHAR(100) NULL,
  `purchase_date` DATE NULL,
  `purchase_cost` DECIMAL(10, 2) NULL,
  `warranty_expiration` DATE NULL,
  `status` ENUM('available', 'assigned', 'under_repair', 'retired', 'disposed') NOT NULL DEFAULT 'available',
  `location` VARCHAR(150) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_assets_category` FOREIGN KEY (`category_id`) REFERENCES `asset_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_assets_category` (`category_id`),
  INDEX `idx_assets_status` (`status`),
  INDEX `idx_assets_tag` (`asset_tag`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 10. ASSET ASSIGNMENTS TABLE
-- ==========================================
CREATE TABLE `asset_assignments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `asset_id` INT UNSIGNED NOT NULL,
  `assigned_to_employee_id` INT UNSIGNED NULL,
  `assigned_to_department_id` INT UNSIGNED NULL,
  `assigned_by_user_id` INT UNSIGNED NOT NULL,
  `assigned_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `returned_date` TIMESTAMP NULL DEFAULT NULL,
  `condition_on_assign` VARCHAR(100) DEFAULT 'Good',
  `condition_on_return` VARCHAR(100) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_assignments_asset` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_assignments_employee` FOREIGN KEY (`assigned_to_employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_assignments_department` FOREIGN KEY (`assigned_to_department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_assignments_assigned_by` FOREIGN KEY (`assigned_by_user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_assignments_asset` (`asset_id`),
  INDEX `idx_assignments_employee` (`assigned_to_employee_id`),
  INDEX `idx_assignments_active` (`asset_id`, `returned_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 11. NETWORK DEVICES TABLE
-- ==========================================
CREATE TABLE `network_devices` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `asset_id` INT UNSIGNED NULL UNIQUE,
  `device_name` VARCHAR(100) NOT NULL,
  `device_type` ENUM('router', 'switch', 'firewall', 'access_point', 'server', 'gateway', 'other') NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL UNIQUE,
  `mac_address` VARCHAR(17) NULL UNIQUE,
  `subnet_mask` VARCHAR(45) NULL,
  `gateway` VARCHAR(45) NULL,
  `location` VARCHAR(100) NULL,
  `status` ENUM('online', 'offline', 'maintenance', 'degraded') NOT NULL DEFAULT 'online',
  `firmware_version` VARCHAR(50) NULL,
  `last_ping_at` TIMESTAMP NULL DEFAULT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_network_asset` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX `idx_network_ip` (`ip_address`),
  INDEX `idx_network_type_status` (`device_type`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 12. IT SUPPORT TICKETS TABLE
-- ==========================================
CREATE TABLE `tickets` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `ticket_number` VARCHAR(30) NOT NULL UNIQUE,
  `title` VARCHAR(200) NOT NULL,
  `description` LONGTEXT NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `priority_id` INT UNSIGNED NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `created_by_user_id` INT UNSIGNED NOT NULL,
  `assigned_to_user_id` INT UNSIGNED NULL,
  `asset_id` INT UNSIGNED NULL,
  `due_date` TIMESTAMP NULL DEFAULT NULL,
  `resolved_at` TIMESTAMP NULL DEFAULT NULL,
  `closed_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tickets_category` FOREIGN KEY (`category_id`) REFERENCES `ticket_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_priority` FOREIGN KEY (`priority_id`) REFERENCES `ticket_priorities` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_status` FOREIGN KEY (`status_id`) REFERENCES `ticket_statuses` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_created_by` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_assigned_to` FOREIGN KEY (`assigned_to_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_tickets_asset` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX `idx_tickets_number` (`ticket_number`),
  INDEX `idx_tickets_status` (`status_id`),
  INDEX `idx_tickets_priority` (`priority_id`),
  INDEX `idx_tickets_category` (`category_id`),
  INDEX `idx_tickets_assigned` (`assigned_to_user_id`),
  INDEX `idx_tickets_creator` (`created_by_user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 13. TICKET COMMENTS TABLE
-- ==========================================
CREATE TABLE `ticket_comments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `ticket_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `comment` TEXT NOT NULL,
  `is_internal` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_comments_ticket` FOREIGN KEY (`ticket_id`) REFERENCES `tickets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_comments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_comments_ticket` (`ticket_id`),
  INDEX `idx_comments_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 14. TICKET ATTACHMENTS TABLE
-- ==========================================
CREATE TABLE `ticket_attachments` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `ticket_id` INT UNSIGNED NOT NULL,
  `comment_id` INT UNSIGNED NULL,
  `uploaded_by_user_id` INT UNSIGNED NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(500) NOT NULL,
  `file_type` VARCHAR(100) NOT NULL,
  `file_size_bytes` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_attachments_ticket` FOREIGN KEY (`ticket_id`) REFERENCES `tickets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_attachments_comment` FOREIGN KEY (`comment_id`) REFERENCES `ticket_comments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_attachments_uploader` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_attachments_ticket` (`ticket_id`),
  INDEX `idx_attachments_comment` (`comment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 15. SOFTWARE LICENSES TABLE
-- ==========================================
CREATE TABLE `software` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `vendor` VARCHAR(100) NULL,
  `license_key` VARCHAR(255) NULL,
  `license_type` ENUM('perpetual', 'subscription', 'freeware', 'open_source') NOT NULL DEFAULT 'subscription',
  `total_licenses` INT UNSIGNED NOT NULL DEFAULT 1,
  `available_licenses` INT UNSIGNED NOT NULL DEFAULT 1,
  `purchase_date` DATE NULL,
  `expiration_date` DATE NULL,
  `cost` DECIMAL(10, 2) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_software_name` (`name`),
  INDEX `idx_software_vendor` (`vendor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 16. SOFTWARE INSTALLATIONS TABLE
-- ==========================================
CREATE TABLE `software_installations` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `software_id` INT UNSIGNED NOT NULL,
  `asset_id` INT UNSIGNED NULL,
  `employee_id` INT UNSIGNED NULL,
  `installed_date` DATE NULL,
  `license_status` ENUM('active', 'revoked', 'expired') NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sw_install_software` FOREIGN KEY (`software_id`) REFERENCES `software` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sw_install_asset` FOREIGN KEY (`asset_id`) REFERENCES `assets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sw_install_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_sw_install_software` (`software_id`),
  INDEX `idx_sw_install_asset` (`asset_id`),
  INDEX `idx_sw_install_employee` (`employee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 17. KNOWLEDGE BASE CATEGORIES TABLE
-- ==========================================
CREATE TABLE `kb_categories` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 18. KNOWLEDGE BASE ARTICLES TABLE
-- ==========================================
CREATE TABLE `kb_articles` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `category_id` INT UNSIGNED NOT NULL,
  `author_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `is_published` TINYINT(1) NOT NULL DEFAULT 1,
  `views_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_kb_articles_category` FOREIGN KEY (`category_id`) REFERENCES `kb_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_kb_articles_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX `idx_kb_articles_category` (`category_id`),
  INDEX `idx_kb_articles_published` (`is_published`),
  INDEX `idx_kb_articles_author` (`author_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 19. NOTIFICATIONS TABLE
-- ==========================================
CREATE TABLE `notifications` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('ticket_update', 'asset_assignment', 'system_alert', 'kb_update') NOT NULL DEFAULT 'ticket_update',
  `reference_link` VARCHAR(255) NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `read_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_notifications_user` (`user_id`),
  INDEX `idx_notifications_unread` (`user_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================
-- 20. ACTIVITY LOGS TABLE
-- ==========================================
CREATE TABLE `activity_logs` (
  `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(50) NULL,
  `entity_id` INT UNSIGNED NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `details` JSON NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_activity_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX `idx_activity_user` (`user_id`),
  INDEX `idx_activity_action` (`action`),
  INDEX `idx_activity_entity` (`entity_type`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ==========================================
-- SEED DATA (REALISTIC DEMO DATA)
-- Default Password for all demo accounts: Password123!
-- Hashed using PHP password_hash('Password123!', PASSWORD_BCRYPT)
-- Hash: $2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- ==========================================

-- 1. DEPARTMENTS
INSERT INTO `departments` (`id`, `name`, `code`, `description`) VALUES
(1, 'Executive Board', 'EXEC', 'C-Level management and board of directors'),
(2, 'Information Technology', 'IT', 'IT Support, Systems Infrastructure, and Security'),
(3, 'Human Resources', 'HR', 'Employee Relations, Talent Acquisition, and People Ops'),
(4, 'Finance & Accounting', 'FIN', 'Financial Planning, Accounting, and Payroll'),
(5, 'Sales & Marketing', 'SALES', 'Business Development, Marketing, and Sales Operations'),
(6, 'Operations & Logistics', 'OPS', 'Supply Chain, Facilities, and Daily Operations');

-- 2. ROLES
INSERT INTO `roles` (`id`, `name`, `description`) VALUES
(1, 'ADMIN', 'Full system administration access across all modules'),
(2, 'IT_MANAGER', 'IT Operations lead: ticket management, asset assignment, reports'),
(3, 'TECHNICIAN', 'IT Support Engineer: resolves tickets, manages asset status'),
(4, 'EMPLOYEE', 'Standard End-User: submits tickets, views KB, receives asset assignments');

-- 3. USERS
-- Password for all accounts: Password123!
INSERT INTO `users` (`id`, `role_id`, `username`, `email`, `password_hash`, `status`) VALUES
(1, 1, 'admin', 'admin@company.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'active'),
(2, 2, 'it_manager', 'manager@company.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'active'),
(3, 3, 'tech_john', 'john.tech@company.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'active'),
(4, 3, 'tech_sarah', 'sarah.tech@company.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'active'),
(5, 4, 'emp_alice', 'alice.smith@company.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'active'),
(6, 4, 'emp_bob', 'bob.jones@company.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'active');

-- 4. EMPLOYEES
INSERT INTO `employees` (`id`, `user_id`, `department_id`, `employee_code`, `first_name`, `last_name`, `phone`, `job_title`, `office_location`) VALUES
(1, 1, 2, 'EMP-001', 'System', 'Administrator', '+1-555-0101', 'Chief Technology Officer', 'Building A - Floor 4'),
(2, 2, 2, 'EMP-002', 'Marcus', 'Vance', '+1-555-0102', 'IT Service Desk Manager', 'Building A - Floor 2'),
(3, 3, 2, 'EMP-003', 'John', 'Doe', '+1-555-0103', 'Senior Systems Technician', 'Building A - Floor 2'),
(4, 4, 2, 'EMP-004', 'Sarah', 'Connor', '+1-555-0104', 'Network & Security Engineer', 'Building A - Floor 2'),
(5, 5, 4, 'EMP-005', 'Alice', 'Smith', '+1-555-0105', 'Senior Financial Analyst', 'Building B - Floor 1'),
(6, 6, 5, 'EMP-006', 'Bob', 'Jones', '+1-555-0106', 'Account Executive', 'Building B - Floor 3');

-- 5. TICKET CATEGORIES
INSERT INTO `ticket_categories` (`id`, `name`, `description`) VALUES
(1, 'Hardware Issue', 'Laptops, Desktops, Monitors, Peripherals, and Cables'),
(2, 'Software & Application', 'OS errors, Application crashes, License activations'),
(3, 'Network & Wi-Fi', 'VPN connection, Internet downtime, Switch/Router issues'),
(4, 'Account & Access', 'Password reset, MFA enrollment, Permission requests'),
(5, 'Email & Communication', 'Outlook, Exchange, Teams, VoIP Phone setup'),
(6, 'Printers & Scanners', 'Network printers, Toner replacement, Scanner setup');

-- 6. TICKET PRIORITIES
INSERT INTO `ticket_priorities` (`id`, `name`, `level`, `sla_response_hours`, `sla_resolve_hours`, `color_code`) VALUES
(1, 'Low', 1, 48, 120, '#6c757d'),
(2, 'Medium', 2, 24, 48, '#0dcaf0'),
(3, 'High', 3, 4, 12, '#fd7e14'),
(4, 'Critical', 4, 1, 4, '#dc3545');

-- 7. TICKET STATUSES
INSERT INTO `ticket_statuses` (`id`, `name`, `is_closed`, `color_code`) VALUES
(1, 'Open', 0, '#0d6efd'),
(2, 'In Progress', 0, '#ffc107'),
(3, 'On Hold (Vendor/User)', 0, '#6f42c1'),
(4, 'Resolved', 1, '#198754'),
(5, 'Closed', 1, '#212529'),
(6, 'Cancelled', 1, '#dc3545');

-- 8. ASSET CATEGORIES
INSERT INTO `asset_categories` (`id`, `name`, `description`) VALUES
(1, 'Laptops & Workstations', 'Portable corporate computers for employees'),
(2, 'Monitors & Displays', 'Desktop screens and external displays'),
(3, 'Enterprise Servers', 'Rackmount servers, Hypervisors, Storage Arrays'),
(4, 'Network Hardware', 'Routers, Managed Switches, Firewalls, Access Points'),
(5, 'Printers & Scanners', 'Multi-function network printers'),
(6, 'Mobile & Tablets', 'Corporate smartphones and handheld testing devices');

-- 9. ASSETS
INSERT INTO `assets` (`id`, `asset_tag`, `name`, `category_id`, `serial_number`, `model_number`, `manufacturer`, `purchase_date`, `purchase_cost`, `warranty_expiration`, `status`, `location`) VALUES
(1, 'AST-2026-001', 'MacBook Pro 16" M3 Max', 1, 'C02GX001M3M', 'A2991', 'Apple', '2025-01-15', 3499.00, '2028-01-15', 'assigned', 'Building A - Floor 4'),
(2, 'AST-2026-002', 'Dell Latitude 5540', 1, 'DL-5540-8891', 'Lat-5540', 'Dell', '2025-02-10', 1299.00, '2028-02-10', 'assigned', 'Building B - Floor 1'),
(3, 'AST-2026-003', 'Lenovo ThinkPad X1 Carbon', 1, 'TP-X1-9942', 'X1-Gen11', 'Lenovo', '2025-03-01', 1650.00, '2028-03-01', 'assigned', 'Building B - Floor 3'),
(4, 'AST-2026-004', 'Dell UltraSharp 27" 4K Monitor', 2, 'CN-0U2723-112', 'U2723QE', 'Dell', '2025-02-10', 549.00, '2028-02-10', 'assigned', 'Building B - Floor 1'),
(5, 'AST-2026-005', 'Cisco Catalyst 9300 Switch', 4, 'FCW2401L001', 'C9300-48P', 'Cisco', '2024-11-20', 4800.00, '2029-11-20', 'assigned', 'Server Room A'),
(6, 'AST-2026-006', 'Fortinet FortiGate 100F Firewall', 4, 'FG100F-88721', 'FG-100F', 'Fortinet', '2024-11-20', 3200.00, '2027-11-20', 'assigned', 'Server Room A'),
(7, 'AST-2026-007', 'HP LaserJet Enterprise M507', 5, 'JPBCK00981', 'M507x', 'HP', '2024-06-15', 799.00, '2027-06-15', 'assigned', 'Building B - Floor 2 Print Station'),
(8, 'AST-2026-008', 'Dell PowerEdge R760 Server', 3, 'SVC-TAG-R760', 'R760-2U', 'Dell', '2025-01-05', 8900.00, '2030-01-05', 'available', 'Server Room A');

-- 10. ASSET ASSIGNMENTS
INSERT INTO `asset_assignments` (`id`, `asset_id`, `assigned_to_employee_id`, `assigned_to_department_id`, `assigned_by_user_id`, `assigned_date`, `condition_on_assign`) VALUES
(1, 1, 1, NULL, 2, '2025-01-16 09:00:00', 'Brand New in Box'),
(2, 2, 5, NULL, 2, '2025-02-11 10:30:00', 'Brand New in Box'),
(3, 4, 5, NULL, 2, '2025-02-11 10:35:00', 'Brand New in Box'),
(4, 3, 6, NULL, 3, '2025-03-02 14:00:00', 'Brand New in Box'),
(5, 5, NULL, 2, 1, '2024-11-21 08:00:00', 'Rack Mounted'),
(6, 6, NULL, 2, 1, '2024-11-21 08:30:00', 'Rack Mounted'),
(7, 7, NULL, 6, 2, '2024-06-16 11:00:00', 'Good');

-- 11. NETWORK DEVICES
INSERT INTO `network_devices` (`id`, `asset_id`, `device_name`, `device_type`, `ip_address`, `mac_address`, `subnet_mask`, `gateway`, `location`, `status`, `firmware_version`) VALUES
(1, 5, 'SW-CORE-01', 'switch', '192.168.1.2', '00:1A:2B:3C:4D:5E', '255.255.255.0', '192.168.1.1', 'Server Room A - Rack 01', 'online', 'Cisco IOS-XE 17.9.4'),
(2, 6, 'FW-EDGE-01', 'firewall', '192.168.1.1', '00:1A:2B:99:88:77', '255.255.255.0', '10.0.0.1', 'Server Room A - Rack 01', 'online', 'FortiOS 7.4.2'),
(3, NULL, 'AP-FLOOR2-EAST', 'access_point', '192.168.1.50', '00:1A:2B:11:22:33', '255.255.255.0', '192.168.1.1', 'Building A - Floor 2 East Ceiling', 'online', 'v6.5.55'),
(4, 8, 'SRV-HYPERVISOR-01', 'server', '192.168.1.100', '00:1A:2B:AA:BB:CC', '255.255.255.0', '192.168.1.1', 'Server Room A - Rack 02', 'maintenance', 'VMware ESXi 8.0u2');

-- 12. IT SUPPORT TICKETS
INSERT INTO `tickets` (`id`, `ticket_number`, `title`, `description`, `category_id`, `priority_id`, `status_id`, `created_by_user_id`, `assigned_to_user_id`, `asset_id`, `due_date`, `created_at`) VALUES
(1, 'TCK-20260814-001', 'Unable to connect to Corporate VPN from home', 'Hi IT Team,\n\nWhen trying to initiate GlobalProtect VPN from home, I get error code 433 (Authentication timeout). I verified my credentials and Wi-Fi connection.', 3, 3, 2, 5, 3, 2, DATE_ADD(NOW(), INTERVAL 12 HOUR), '2026-08-14 08:30:00'),

(2, 'TCK-20260814-002', 'Outlook calendar sync issue on Dell Laptop', 'My Outlook calendar is not syncing updates sent by HR. New meeting invites show up on webmail but not on desktop Outlook.', 5, 2, 1, 6, NULL, 3, DATE_ADD(NOW(), INTERVAL 48 HOUR), '2026-08-14 09:15:00'),

(3, 'TCK-20260814-003', 'Emergency: Floor 2 Printer jamming continuously', 'HP LaserJet on Floor 2 keeps displaying Paper Jam error in Tray 2 even after clearing paper tray.', 6, 2, 4, 5, 4, 7, DATE_ADD(NOW(), INTERVAL 24 HOUR), '2026-08-13 14:00:00'),

(4, 'TCK-20260814-004', 'Request for Adobe Creative Cloud License', 'Need license activation for Photoshop and Illustrator for upcoming marketing campaign graphics.', 2, 1, 1, 6, NULL, NULL, DATE_ADD(NOW(), INTERVAL 120 HOUR), '2026-08-14 11:00:00');

-- 13. TICKET COMMENTS
INSERT INTO `ticket_comments` (`id`, `ticket_id`, `user_id`, `comment`, `is_internal`, `created_at`) VALUES
(1, 1, 3, 'Hello Alice, I am investigating this. Checked the firewall RADIUS server logs and noticed your MFA token expired.', 0, '2026-08-14 08:45:00'),
(2, 1, 3, 'INTERNAL NOTE: Re-synced Duo MFA key for user alice.smith@company.com.', 1, '2026-08-14 08:50:00'),
(3, 1, 5, 'Thank you John! I received the new Duo push and was able to log in successfully.', 0, '2026-08-14 09:10:00'),
(4, 3, 4, 'Replaced pickup roller assembly on HP LaserJet M507. Tested 50 pages print job without jams.', 0, '2026-08-13 16:30:00');

-- 14. TICKET ATTACHMENTS
INSERT INTO `ticket_attachments` (`id`, `ticket_id`, `comment_id`, `uploaded_by_user_id`, `file_name`, `file_path`, `file_type`, `file_size_bytes`) VALUES
(1, 1, NULL, 5, 'vpn_error_screenshot.png', '/uploads/tickets/2026/08/vpn_error_screenshot.png', 'image/png', 245800),
(2, 3, 4, 4, 'maintenance_report_ast007.pdf', '/uploads/tickets/2026/08/maintenance_report_ast007.pdf', 'application/pdf', 1048576);

-- 15. SOFTWARE LICENSES
INSERT INTO `software` (`id`, `name`, `vendor`, `license_key`, `license_type`, `total_licenses`, `available_licenses`, `purchase_date`, `expiration_date`, `cost`) VALUES
(1, 'Microsoft 365 Enterprise E5', 'Microsoft', 'MS-E5-SUBS-99218', 'subscription', 250, 190, '2025-01-01', '2026-01-01', 105000.00),
(2, 'Adobe Creative Cloud All Apps', 'Adobe', 'ADBE-CC-KEY-44912', 'subscription', 25, 5, '2025-02-15', '2026-02-15', 22500.00),
(3, 'Windows 11 Pro OEM', 'Microsoft', 'WIN11-OEM-MULT-0012', 'perpetual', 100, 45, '2024-05-10', NULL, 15000.00),
(4, 'VMware vSphere 8 Enterprise Plus', 'Broadcom/VMware', 'VMW-VSP-8820-XXXX', 'perpetual', 8, 2, '2024-10-01', '2027-10-01', 32000.00);

-- 16. SOFTWARE INSTALLATIONS
INSERT INTO `software_installations` (`id`, `software_id`, `asset_id`, `employee_id`, `installed_date`, `license_status`) VALUES
(1, 1, 1, 1, '2025-01-16', 'active'),
(2, 1, 2, 5, '2025-02-11', 'active'),
(3, 1, 3, 6, '2025-03-02', 'active'),
(4, 2, 1, 1, '2025-01-20', 'active'),
(5, 4, 8, NULL, '2025-01-06', 'active');

-- 17. KNOWLEDGE BASE CATEGORIES
INSERT INTO `kb_categories` (`id`, `name`, `description`) VALUES
(1, 'Network & Remote Work', 'VPN, Wi-Fi configuration, Remote Desktop setup'),
(2, 'Security & Authentication', 'Password policies, MFA Duo setup, Phishing awareness'),
(3, 'Software Guides', 'Microsoft 365, Outlook rules, Teams setup'),
(4, 'Hardware & Accessories', 'Docking station troubleshooting, Dual monitor setup');

-- 18. KNOWLEDGE BASE ARTICLES
INSERT INTO `kb_articles` (`id`, `category_id`, `author_id`, `title`, `content`, `is_published`, `views_count`) VALUES
(1, 1, 4, 'How to Connect to Corporate VPN via GlobalProtect', '### Step 1: Launch GlobalProtect\nOpen GlobalProtect client from your taskbar or application menu.\n\n### Step 2: Enter Portal URL\nEnter `vpn.company.com` into the portal URL input.\n\n### Step 3: Authenticate with MFA\nEnter your corporate email and password, then approve the Duo Push notification on your smartphone.\n\n### Troubleshooting\nIf you see Error 433, verify that your phone date/time settings are set to Automatic.', 1, 142),

(2, 2, 2, 'Corporate Password Policy & Self-Service Reset Guide', '### Password Requirements\n- Minimum 12 characters\n- Contains uppercase, lowercase, numbers, and special characters (!@#$%)\n- Cannot reuse previous 5 passwords\n- Expires every 90 days.\n\n### Self-Service Reset\nVisit `https://reset.company.com` to reset your password without contacting IT.', 1, 289),

(3, 4, 3, 'Setting Up Dual Monitors with USB-C Docking Station', '### Instructions\n1. Connect the USB-C dock to your laptop charging port.\n2. Plug DisplayPort/HDMI cables into Monitor 1 and Monitor 2.\n3. On Windows press `Win + P` and select **Extend** mode.', 1, 95);

-- 19. NOTIFICATIONS
INSERT INTO `notifications` (`id`, `user_id`, `title`, `message`, `type`, `reference_link`, `is_read`, `read_at`) VALUES
(1, 5, 'Ticket Update: TCK-20260814-001', 'Technician John Doe commented on your ticket "Unable to connect to Corporate VPN".', 'ticket_update', '/tickets/1', 1, '2026-08-14 09:11:00'),
(2, 6, 'Asset Assigned: Lenovo ThinkPad X1', 'Asset AST-2026-003 has been officially assigned to your profile.', 'asset_assignment', '/assets/3', 0, NULL),
(3, 5, 'Ticket Resolved: TCK-20260814-003', 'Ticket "Emergency: Floor 2 Printer jamming continuously" has been marked as Resolved.', 'ticket_update', '/tickets/3', 0, NULL);

-- 20. ACTIVITY LOGS
INSERT INTO `activity_logs` (`id`, `user_id`, `action`, `entity_type`, `entity_id`, `ip_address`, `user_agent`, `details`) VALUES
(1, 1, 'USER_LOGIN', 'users', 1, '192.168.1.45', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0.0.0', '{"login_method": "password"}'),
(2, 5, 'TICKET_CREATE', 'tickets', 1, '192.168.1.110', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0.0.0', '{"ticket_number": "TCK-20260814-001", "priority": "High"}'),
(3, 3, 'TICKET_ASSIGN', 'tickets', 1, '192.168.1.55', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0.0.0', '{"assigned_to_user_id": 3}'),
(4, 4, 'TICKET_RESOLVE', 'tickets', 3, '192.168.1.56', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0.0.0', '{"status_id": 4}');
