# Enterprise IT Service Management System (ITSM)

[![React](https://img.shields.io/badge/Frontend-React%2019%20%7C%20Vite-blue.svg)](https://react.dev/)
[![PHP](https://img.shields.io/badge/Backend-PHP%208%2B%20Pure%20MVC-777BB4.svg)](https://www.php.net/)
[![Database](https://img.shields.io/badge/Database-MySQL%208%20InnoDB%203NF-00758F.svg)](https://www.mysql.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A production-grade, full-stack **IT Service Management System (ITSM)** and **IT Service Desk Platform** designed for enterprise IT operations. Built with a modern **React SPA** frontend and a secure, decoupled **PHP 8 REST API** backend following clean **MVC architecture**, **PDO prepared statements**, and a normalized **3NF MySQL** database.

This project is tailored as a portfolio project suitable for applications in **Fachinformatiker Systemintegration**, **Fachinformatiker Anwendungsentwicklung**, **IT Support / Service Desk Engineering**, and **Junior Full Stack Development**.

---

## 🌟 Key Features & Modules

### 1. 🔑 Role-Based Access Control (RBAC) & Security
- **4 Granular Roles**: `ADMIN`, `IT_MANAGER`, `TECHNICIAN`, `EMPLOYEE`.
- **Stateless HMAC-SHA256 JWT Authentication**: Secure bearer tokens with token expiration and refresh verification.
- **Bcrypt Password Security**: Passwords hashed securely using native PHP `password_hash()` and verified with `password_verify()`.
- **SQL Injection & XSS Protection**: 100% PDO prepared statements with strict input validation across all controllers and models.
- **Sensitive Data Shielding**: Automatic omission of password hashes and internal credentials from API payloads.

### 2. 🎫 IT Support Incident Management (Service Desk)
- **Ticket Lifecycle**: Full state machine supporting `Open`, `In Progress`, `On Hold`, `Resolved`, `Closed`, and `Cancelled`.
- **SLA Management**: Automated resolution timers based on priority (`Low` - 120h, `Medium` - 48h, `High` - 12h, `Critical` - 4h urgent SLA).
- **Work Logs & Internal IT Notes**: Confidential note flagging (`is_internal = 1`) visible only to technicians and managers.
- **Technician Assignment**: Assign and reassign tickets to on-duty engineers with real-time notification alerts.
- **Audit History Trail**: Every action logged into `activity_logs` for compliance auditing.

### 3. 💻 IT Asset Management (ITAM)
- **Hardware Inventory Catalog**: Track `Laptops`, `Desktops`, `Monitors`, `Printers`, `Enterprise Servers`, `Routers`, `Switches`, and `Mobile Devices`.
- **Lifecycle Tracking**: `AVAILABLE` (In Stock), `ASSIGNED` (Checked Out), `MAINTENANCE` (Under Repair), `RETIRED`, and `LOST`.
- **Check-Out & Check-In Workflow**: Assign hardware to employees with condition tracking and comprehensive assignment history.
- **Financial & Warranty Tracking**: Purchase costs, purchase dates, warranty expiration alerts, model numbers, and serial numbers.

### 4. 🌐 Network Infrastructure & Topology Monitoring
- **Managed Device Types**: `Switch`, `Router`, `Firewall`, `Access Point`, `Server`, `PC`, `Gateway`.
- **Status Monitoring**: `ONLINE`, `OFFLINE`, and `MAINTENANCE`.
- **Live Ping Diagnostics**: Interactive latency ping check simulator updating `last_ping_at` timestamps.
- **IP & MAC Management**: Unique IP and MAC address indexing with physical office/rack location tracking.

### 5. 📚 Self-Service Knowledge Base (KB)
- **Troubleshooting Catalog**: Articles covering *Windows Troubleshooting*, *Wi-Fi Troubleshooting*, *Printer Configuration*, *GlobalProtect VPN Setup*, *Outlook 365 Setup*, and *Password Resets*.
- **Category Filtering & Search**: Instant real-time search with view count tracking and category badges.
- **Authoring Tools**: Privileged users (`ADMIN`, `IT_MANAGER`, `TECHNICIAN`) can publish, edit, and delete knowledge articles.

### 6. 🔔 Real-Time Event Notifications
- **Navbar Bell Dropdown**: Interactive badge showing live unread count and previewing recent alerts.
- **Dedicated Notifications Page**: Centralized view for managing all user alerts.
- **Automated Event Triggers**: Notifications created upon new ticket submission, technician assignment, status change, and IT asset allocation.
- **Actions**: Mark individual notifications as read or mark all as read.

### 7. 📊 Executive Reports & Service Desk Analytics
- **Date Range Filters**: `Daily`, `Weekly`, `Monthly`, and `Custom Date Range` (`start_date` to `end_date`).
- **Interactive Chart.js Visualizations**:
  - **Tickets by Status** (Doughnut Chart)
  - **Tickets by Priority** (Bar Chart)
  - **Tickets by Technician Workload** (Horizontal Bar Chart)
  - **Tickets by Corporate Department** (Bar Chart)
  - **Assets by Category** (Doughnut Chart)
  - **Network Devices by Availability Status** (Pie Chart)

---

## 🛠️ Technology Stack & Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   React 19 SPA Frontend                   │
│   (React Router 7, Axios, Bootstrap 5.3, Chart.js 4)     │
└────────────────────────────┬─────────────────────────────┘
                             │  HTTP / JSON REST API
                             ▼
┌──────────────────────────────────────────────────────────┐
│                    PHP 8+ Backend API                    │
│   (Pure MVC, Custom Router, HMAC-SHA256 JWT, PDO Layer)  │
└────────────────────────────┬─────────────────────────────┘
                             │  SQL / Prepared Statements
                             ▼
┌──────────────────────────────────────────────────────────┐
│                 MySQL 8.0 / MariaDB Database              │
│       (3NF Normalized, InnoDB Engine, Foreign Keys)      │
└──────────────────────────────────────────────────────────┘
```

### Frontend (SPA)
- **Core**: React 19, React DOM
- **Routing**: React Router DOM v7
- **HTTP Client**: Axios with request/response interceptors & token injection
- **UI Framework**: Bootstrap 5.3, Bootstrap Icons
- **Data Visualization**: Chart.js 4, React-ChartJS-2
- **State Management**: React Context API (`AuthContext`) & Custom Hooks

### Backend (REST API)
- **Language**: PHP 8.1+ (Native PHP MVC, zero heavy dependencies)
- **Architecture**: Model-View-Controller (MVC)
- **Database Abstraction**: PDO (PHP Data Objects) with Prepared Statements
- **Authentication**: Stateless HMAC-SHA256 JWT Security Layer
- **Error Handling**: Centralized exception handler and standardized JSON response payloads

### Database
- **Engine**: MySQL 8.0 / MariaDB
- **Storage Engine**: InnoDB (Strict Foreign Keys & ACID Compliance)
- **Charset / Collation**: `utf8mb4_unicode_ci`
- **Normalization**: 3rd Normal Form (3NF) — 20 relational tables

---

## 🔑 Test Accounts & Demo Credentials

All test accounts are pre-seeded in `database/itsm.sql`.

| Role | Username | Password | Permission Scope |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin` | `Password123!` | Full System Administration, IAM Management, Ticket Deletion |
| **IT_MANAGER** | `it_manager` | `Password123!` | Tickets, Technicians, Assets, Reports, Infrastructure, KB |
| **TECHNICIAN** | `tech_john` | `Password123!` | Assigned Tickets, Internal Notes, ITAM Check-out, Ping Checks |
| **TECHNICIAN** | `tech_sarah` | `Password123!` | Assigned Tickets, Internal Notes, ITAM Check-out, Ping Checks |
| **EMPLOYEE** | `emp_alice` | `Password123!` | Submit Tickets, View Own Incidents, Comment, Access KB |
| **EMPLOYEE** | `emp_bob` | `Password123!` | Submit Tickets, View Own Incidents, Comment, Access KB |

---

## 🚀 Installation & Setup Guide

### Prerequisites
- **XAMPP** (or LAMP/WAMP) with **PHP 8.1+** and **MySQL 8.0+ / MariaDB**.
- **Node.js** (v18.0+) and **npm**.
- **Git**.

---

### Step 1: Clone Repository
```bash
git clone https://github.com/your-username/IT-Service-Management-System.git
cd IT-Service-Management-System
```

---

### Step 2: Database Setup (MySQL)
1. Start **Apache** and **MySQL** in your XAMPP Control Panel.
2. Open phpMyAdmin (`http://localhost/phpmyadmin`) or use the MySQL CLI:
   ```bash
   mysql -u root -p
   ```
3. Create the database:
   ```sql
   CREATE DATABASE `itsm_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
4. Import the schema and seed data from `database/itsm.sql`:
   ```bash
   mysql -u root -p itsm_db < database/itsm.sql
   ```

---

### Step 3: Backend Configuration (PHP REST API)
1. Ensure the project is located within your Apache web root:
   - For XAMPP Windows: `C:/xampp/htdocs/projects/ITSM/`
2. Configure `.env` in the `backend/` directory (or use default configuration):
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_NAME=itsm_db
   DB_USER=root
   DB_PASS=
   JWT_SECRET=itsm_super_secure_enterprise_jwt_secret_key_2026!
   ```
3. Verify Apache `mod_rewrite` is enabled in `httpd.conf`.
4. Test the health check endpoint in your browser or Postman:
   `http://localhost/projects/ITSMS/backend/index.php/api/health`
   - **Response**:
     ```json
     {
       "success": true,
       "message": "ITSM Service Desk REST API is healthy and operational",
       "data": {
         "status": "UP",
         "database": "CONNECTED",
         "php_version": "8.x.x"
       }
     }
     ```

---

### Step 4: Frontend Setup (React SPA)
1. Open a terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   npm install
   ```
2. (Optional) Create `frontend/.env` to customize the backend URL:
   ```env
   VITE_API_URL=http://localhost/projects/ITSMS/backend/index.php
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.
5. Log in with `admin` / `Password123!`.

---

## 📡 REST API Endpoint Documentation

| Method | Endpoint | Description | Auth Required | Allowed Roles |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | System health check & DB status | No | Public |
| `POST` | `/api/auth/login` | Authenticate user & issue JWT | No | Public |
| `POST` | `/api/auth/register` | Register new user account | No | Public |
| `POST` | `/api/auth/logout` | Invalidate user session | Yes | All |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Yes | All |
| `GET` | `/api/dashboard` | Dashboard KPI metrics & chart data | Yes | All (Role-scoped) |
| `GET` | `/api/tickets` | Paginated ticket list with filters | Yes | All (Role-scoped) |
| `GET` | `/api/tickets/{id}` | Full ticket details, comments, history | Yes | All (Role-scoped) |
| `POST` | `/api/tickets` | Create new support ticket | Yes | All |
| `PUT` | `/api/tickets/{id}` | Update ticket details | Yes | Requester / Tech / Admin |
| `DELETE` | `/api/tickets/{id}` | Delete / cancel ticket | Yes | Requester (Open) / Admin / Manager |
| `GET` | `/api/tickets/{id}/comments` | Get ticket conversation history | Yes | All (Internal hidden for Employee) |
| `POST` | `/api/tickets/{id}/comments` | Post ticket reply / internal note | Yes | Requester / Tech / Admin |
| `PUT` | `/api/tickets/{id}/status` | Update ticket status | Yes | Tech / Manager / Admin |
| `PUT` | `/api/tickets/{id}/assign` | Assign technician to ticket | Yes | Manager / Admin |
| `GET` | `/api/tickets/meta` | Ticket categories, priorities, statuses | Yes | All |
| `GET` | `/api/assets` | Paginated IT asset inventory | Yes | Tech / Manager / Admin |
| `GET` | `/api/assets/{id}` | Asset specifications & assignment info | Yes | Tech / Manager / Admin |
| `POST` | `/api/assets` | Register new hardware asset | Yes | Tech / Manager / Admin |
| `PUT` | `/api/assets/{id}` | Update asset specifications / status | Yes | Tech / Manager / Admin |
| `DELETE` | `/api/assets/{id}` | Delete asset record | Yes | Manager / Admin |
| `POST` | `/api/assets/{id}/assign` | Check out asset to employee | Yes | Tech / Manager / Admin |
| `POST` | `/api/assets/{id}/return` | Check in asset from employee | Yes | Tech / Manager / Admin |
| `GET` | `/api/assets/{id}/history` | Assignment audit log for asset | Yes | Tech / Manager / Admin |
| `GET` | `/api/network-devices` | Network hardware devices list | Yes | Tech / Manager / Admin |
| `GET` | `/api/network-devices/{id}` | Network device specifications | Yes | Tech / Manager / Admin |
| `POST` | `/api/network-devices` | Register network device | Yes | Tech / Manager / Admin |
| `PUT` | `/api/network-devices/{id}` | Update device configuration | Yes | Tech / Manager / Admin |
| `DELETE` | `/api/network-devices/{id}` | Remove network device | Yes | Manager / Admin |
| `POST` | `/api/network-devices/{id}/ping` | Execute live ping latency check | Yes | Tech / Manager / Admin |
| `GET` | `/api/kb` | Knowledge Base articles list | Yes | All |
| `GET` | `/api/kb/{id}` | Article content & view counter | Yes | All |
| `POST` | `/api/kb` | Publish new knowledge article | Yes | Tech / Manager / Admin |
| `PUT` | `/api/kb/{id}` | Edit knowledge article | Yes | Tech / Manager / Admin |
| `DELETE` | `/api/kb/{id}` | Delete knowledge article | Yes | Manager / Admin |
| `GET` | `/api/notifications` | User notifications list & unread count | Yes | All |
| `PUT` | `/api/notifications/{id}/read` | Mark notification as read | Yes | All |
| `PUT` | `/api/notifications/read-all` | Mark all user notifications as read | Yes | All |
| `GET` | `/api/reports` | Executive SLA & workload analytics | Yes | Tech / Manager / Admin |
| `GET` | `/api/users` | Employee directory & IAM list | Yes | Manager / Admin |
| `GET` | `/api/users/technicians` | On-duty IT technicians list | Yes | Manager / Admin |

---

## 📁 Project Directory Structure

```
IT Service Management System – Full Stack Project/
├── backend/
│   ├── config/
│   │   ├── config.php              # Environment configuration loader
│   │   └── database.php            # Singleton PDO Connection Handler
│   ├── controllers/
│   │   ├── AssetController.php     # ITAM inventory & assignment operations
│   │   ├── AuthController.php      # User login, registration, profile & JWT
│   │   ├── BaseController.php      # Base controller with validation & JSON helpers
│   │   ├── DashboardController.php # KPI statistics & aggregate charts
│   │   ├── HealthController.php    # API health check diagnostics
│   │   ├── KbController.php        # Knowledge Base operations
│   │   ├── NetworkDeviceController.php # Network hardware & ping simulator
│   │   ├── NotificationController.php  # User notification events
│   │   ├── ReportController.php    # Executive SLA & workload analytics
│   │   ├── SoftwareController.php  # Software license management
│   │   ├── TicketController.php    # Incident Ticket CRUD, comments & SLA
│   │   └── UserController.php      # IAM & employee directory
│   ├── helpers/
│   │   ├── Cors.php                # Cross-Origin Resource Sharing handler
│   │   ├── Jwt.php                 # HMAC-SHA256 JWT encoding & decoding
│   │   ├── Response.php           # Standardized JSON response helper
│   │   └── Validator.php          # Server-side input validation engine
│   ├── middleware/
│   │   ├── AuthMiddleware.php      # JWT Bearer token authentication guard
│   │   ├── ErrorHandler.php        # Global exception & error handler
│   │   └── RoleMiddleware.php      # Role-Based Access Control (RBAC) guard
│   ├── models/
│   │   ├── ActivityLog.php        # Audit trail activity logger
│   │   ├── AssetModel.php         # IT Asset inventory database queries
│   │   ├── BaseModel.php          # Generic PDO CRUD base class
│   │   ├── KnowledgeBase.php      # KB articles & categories queries
│   │   ├── NetworkDeviceModel.php # Network infrastructure queries
│   │   ├── Notification.php       # Notification queries
│   │   ├── Software.php           # Software licenses queries
│   │   ├── TicketModel.php        # Ticket query builder & pagination
│   │   └── UserModel.php          # User account queries
│   ├── routes/
│   │   ├── api.php                # Central API route definitions
│   │   └── Router.php             # Regular expression route dispatcher
│   ├── uploads/                   # Secure attachment storage
│   ├── .env.example               # Backend environment template
│   ├── .htaccess                  # Apache URL rewrite rules
│   └── index.php                  # Central API Gateway Entry Point
├── database/
│   └── itsm.sql                   # 3NF MySQL schema with pre-seeded demo data
├── frontend/
│   ├── src/
│   │   ├── components/            # Navbar, Sidebar, Footer, ProtectedRoute
│   │   ├── context/               # AuthContext provider
│   │   ├── hooks/                 # Custom useAuth hook
│   │   ├── layouts/               # AuthLayout & DashboardLayout
│   │   ├── pages/                 # Dashboard, Tickets, Assets, Network, KB, Reports, Profile, Notifications
│   │   ├── routes/                # AppRoutes & route definitions
│   │   ├── services/              # Axios service layer (api, auth, ticket, asset, network)
│   │   ├── App.jsx                # Root application component
│   │   ├── index.css              # Global custom CSS & dark-mode styling
│   │   └── main.jsx               # React DOM entry point
│   ├── .env.example               # Frontend environment template
│   ├── package.json               # Frontend dependencies & build scripts
│   └── vite.config.js             # Vite build configuration
├── .env.example                   # Root environment configuration template
├── .gitignore                     # Git exclusion rules
└── README.md                      # Project documentation
```

---

## 📷 Screenshots

> Place application screenshots in an `assets/` or `docs/screenshots/` folder.

| Dashboard Overview | Ticket Details & SLA Timer |
| :---: | :---: |
| *(Dashboard KPI metrics, status charts, priority distribution)* | *(Incident resolution timeline, internal notes, comment stream)* |

| IT Asset Management | Executive Reports & Analytics |
| :---: | :---: |
| *(Hardware inventory, asset lifecycle, check-out assignment modal)* | *(Technician workload, SLA compliance, departmental volume)* |

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
