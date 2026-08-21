// frontend/src/services/mockData.js
// Pre-seeded offline fallback dataset matching database/itsm.sql

export const MOCK_DB = {
  dashboard: {
    metrics: {
      open_tickets: 4,
      critical_tickets: 1,
      in_progress_tickets: 2,
      resolved_today: 1,
      total_assets: 8,
      online_network_devices: 3,
      active_technicians: 4
    },
    charts: {
      tickets_by_status: [
        { label: 'Open', value: 2, color: '#0d6efd' },
        { label: 'In Progress', value: 2, color: '#ffc107' },
        { label: 'Resolved', value: 1, color: '#198754' },
        { label: 'Closed', value: 1, color: '#212529' }
      ],
      tickets_by_priority: [
        { label: 'Low', value: 1, color: '#6c757d' },
        { label: 'Medium', value: 2, color: '#0dcaf0' },
        { label: 'High', value: 2, color: '#fd7e14' },
        { label: 'Critical', value: 1, color: '#dc3545' }
      ],
      tickets_over_time: [
        { label: 'Aug 10', value: 1 },
        { label: 'Aug 11', value: 3 },
        { label: 'Aug 12', value: 2 },
        { label: 'Aug 13', value: 5 },
        { label: 'Aug 14', value: 4 },
        { label: 'Aug 15', value: 6 },
        { label: 'Aug 16', value: 4 }
      ],
      assets_by_category: [
        { label: 'Laptops & Workstations', value: 3 },
        { label: 'Monitors & Displays', value: 1 },
        { label: 'Enterprise Servers', value: 1 },
        { label: 'Network Hardware', value: 2 },
        { label: 'Printers & Scanners', value: 1 }
      ]
    },
    recent_tickets: [
      {
        id: 1,
        ticket_number: 'TCK-20260814-001',
        title: 'Unable to connect to Corporate VPN from home',
        category_name: 'Network & Wi-Fi',
        priority_name: 'High',
        priority_color: '#fd7e14',
        status_name: 'In Progress',
        status_color: '#ffc107',
        creator_first_name: 'Alice',
        creator_last_name: 'Smith',
        creator_username: 'emp_alice',
        assignee_first_name: 'John',
        assignee_last_name: 'Doe',
        created_at: '2026-08-14 08:30:00'
      },
      {
        id: 2,
        ticket_number: 'TCK-20260814-002',
        title: 'Outlook calendar sync issue on Dell Laptop',
        category_name: 'Email & Communication',
        priority_name: 'Medium',
        priority_color: '#0dcaf0',
        status_name: 'Open',
        status_color: '#0d6efd',
        creator_first_name: 'Bob',
        creator_last_name: 'Jones',
        creator_username: 'emp_bob',
        assignee_first_name: null,
        created_at: '2026-08-14 09:15:00'
      },
      {
        id: 3,
        ticket_number: 'TCK-20260814-003',
        title: 'Emergency: Floor 2 Printer jamming continuously',
        category_name: 'Printers & Scanners',
        priority_name: 'Medium',
        priority_color: '#0dcaf0',
        status_name: 'Resolved',
        status_color: '#198754',
        creator_first_name: 'Alice',
        creator_last_name: 'Smith',
        creator_username: 'emp_alice',
        assignee_first_name: 'Sarah',
        assignee_last_name: 'Connor',
        created_at: '2026-08-13 14:00:00'
      }
    ]
  },

  reports: {
    range: 'monthly',
    summary: { avg_resolution_hours: 4.5 },
    charts: {
      tickets_by_status: [
        { label: 'Open', value: 2, color: '#0d6efd' },
        { label: 'In Progress', value: 2, color: '#ffc107' },
        { label: 'Resolved', value: 4, color: '#198754' },
        { label: 'Closed', value: 3, color: '#212529' }
      ],
      tickets_by_priority: [
        { label: 'Low', value: 2, color: '#6c757d' },
        { label: 'Medium', value: 5, color: '#0dcaf0' },
        { label: 'High', value: 3, color: '#fd7e14' },
        { label: 'Critical', value: 1, color: '#dc3545' }
      ],
      tickets_by_technician: [
        { label: 'John Doe', value: 6 },
        { label: 'Sarah Connor', value: 4 },
        { label: 'Marcus Vance', value: 2 }
      ],
      tickets_by_department: [
        { label: 'Finance & Accounting', value: 5 },
        { label: 'Sales & Marketing', value: 4 },
        { label: 'Human Resources', value: 2 },
        { label: 'Operations & Logistics', value: 3 }
      ],
      assets_by_category: [
        { label: 'Laptops & Workstations', value: 3 },
        { label: 'Monitors & Displays', value: 1 },
        { label: 'Enterprise Servers', value: 1 },
        { label: 'Network Hardware', value: 2 },
        { label: 'Printers & Scanners', value: 1 }
      ],
      network_devices_by_status: [
        { label: 'online', value: 3 },
        { label: 'maintenance', value: 1 },
        { label: 'offline', value: 0 }
      ]
    }
  },

  tickets: [
    {
      id: 1,
      ticket_number: 'TCK-20260814-001',
      title: 'Unable to connect to Corporate VPN from home',
      description: 'When trying to initiate GlobalProtect VPN from home, I get error code 433 (Authentication timeout). I verified my credentials and Wi-Fi connection.',
      category_id: 3,
      category_name: 'Network & Wi-Fi',
      priority_id: 3,
      priority_name: 'High',
      priority_color: '#fd7e14',
      status_id: 2,
      status_name: 'In Progress',
      status_color: '#ffc107',
      created_by_user_id: 5,
      requester: { id: 5, username: 'emp_alice', first_name: 'Alice', last_name: 'Smith', department_name: 'Finance & Accounting' },
      assigned_to_user_id: 3,
      technician: { id: 3, username: 'tech_john', first_name: 'John', last_name: 'Doe' },
      asset: { id: 2, name: 'Dell Latitude 5540', asset_tag: 'AST-2026-002' },
      due_date: '2026-08-15 12:00:00',
      created_at: '2026-08-14 08:30:00',
      updated_at: '2026-08-14 09:10:00',
      comments: [
        { id: 1, user_id: 3, first_name: 'John', last_name: 'Doe', role_name: 'TECHNICIAN', comment: 'Hello Alice, I am investigating this. Checked the firewall RADIUS server logs and noticed your MFA token expired.', is_internal: 0, created_at: '2026-08-14 08:45:00' },
        { id: 2, user_id: 3, first_name: 'John', last_name: 'Doe', role_name: 'TECHNICIAN', comment: 'INTERNAL NOTE: Re-synced Duo MFA key for user alice.smith@company.com.', is_internal: 1, created_at: '2026-08-14 08:50:00' },
        { id: 3, user_id: 5, first_name: 'Alice', last_name: 'Smith', role_name: 'EMPLOYEE', comment: 'Thank you John! I received the new Duo push and was able to log in successfully.', is_internal: 0, created_at: '2026-08-14 09:10:00' }
      ]
    },
    {
      id: 2,
      ticket_number: 'TCK-20260814-002',
      title: 'Outlook calendar sync issue on Dell Laptop',
      description: 'My Outlook calendar is not syncing updates sent by HR. New meeting invites show up on webmail but not on desktop Outlook.',
      category_id: 5,
      category_name: 'Email & Communication',
      priority_id: 2,
      priority_name: 'Medium',
      priority_color: '#0dcaf0',
      status_id: 1,
      status_name: 'Open',
      status_color: '#0d6efd',
      created_by_user_id: 6,
      requester: { id: 6, username: 'emp_bob', first_name: 'Bob', last_name: 'Jones', department_name: 'Sales & Marketing' },
      assigned_to_user_id: null,
      technician: null,
      asset: { id: 3, name: 'Lenovo ThinkPad X1 Carbon', asset_tag: 'AST-2026-003' },
      due_date: '2026-08-16 09:15:00',
      created_at: '2026-08-14 09:15:00',
      updated_at: '2026-08-14 09:15:00',
      comments: []
    },
    {
      id: 3,
      ticket_number: 'TCK-20260814-003',
      title: 'Emergency: Floor 2 Printer jamming continuously',
      description: 'HP LaserJet on Floor 2 keeps displaying Paper Jam error in Tray 2 even after clearing paper tray.',
      category_id: 6,
      category_name: 'Printers & Scanners',
      priority_id: 2,
      priority_name: 'Medium',
      priority_color: '#0dcaf0',
      status_id: 4,
      status_name: 'Resolved',
      status_color: '#198754',
      created_by_user_id: 5,
      requester: { id: 5, username: 'emp_alice', first_name: 'Alice', last_name: 'Smith', department_name: 'Finance & Accounting' },
      assigned_to_user_id: 4,
      technician: { id: 4, username: 'tech_sarah', first_name: 'Sarah', last_name: 'Connor' },
      asset: { id: 7, name: 'HP LaserJet Enterprise M507', asset_tag: 'AST-2026-007' },
      due_date: '2026-08-14 14:00:00',
      created_at: '2026-08-13 14:00:00',
      updated_at: '2026-08-13 16:30:00',
      comments: [
        { id: 4, user_id: 4, first_name: 'Sarah', last_name: 'Connor', role_name: 'TECHNICIAN', comment: 'Replaced pickup roller assembly on HP LaserJet M507. Tested 50 pages print job without jams.', is_internal: 0, created_at: '2026-08-13 16:30:00' }
      ]
    },
    {
      id: 4,
      ticket_number: 'TCK-20260814-004',
      title: 'Request for Adobe Creative Cloud License',
      description: 'Need license activation for Photoshop and Illustrator for upcoming marketing campaign graphics.',
      category_id: 2,
      category_name: 'Software & Application',
      priority_id: 1,
      priority_name: 'Low',
      priority_color: '#6c757d',
      status_id: 1,
      status_name: 'Open',
      status_color: '#0d6efd',
      created_by_user_id: 6,
      requester: { id: 6, username: 'emp_bob', first_name: 'Bob', last_name: 'Jones', department_name: 'Sales & Marketing' },
      assigned_to_user_id: null,
      technician: null,
      asset: null,
      due_date: '2026-08-19 11:00:00',
      created_at: '2026-08-14 11:00:00',
      updated_at: '2026-08-14 11:00:00',
      comments: []
    }
  ],

  assets: [
    {
      id: 1,
      asset_tag: 'AST-2026-001',
      name: 'MacBook Pro 16" M3 Max',
      category_id: 1,
      category_name: 'Laptops & Workstations',
      manufacturer: 'Apple',
      model_number: 'A2991',
      serial_number: 'C02GX001M3M',
      status: 'assigned',
      location: 'Building A - Floor 4',
      purchase_cost: '3499.00',
      purchase_date: '2025-01-15',
      warranty_expiration: '2028-01-15',
      assigned_to_name: 'System Administrator',
      assigned_to_employee_id: 1,
      created_at: '2025-01-15'
    },
    {
      id: 2,
      asset_tag: 'AST-2026-002',
      name: 'Dell Latitude 5540',
      category_id: 1,
      category_name: 'Laptops & Workstations',
      manufacturer: 'Dell',
      model_number: 'Lat-5540',
      serial_number: 'DL-5540-8891',
      status: 'assigned',
      location: 'Building B - Floor 1',
      purchase_cost: '1299.00',
      purchase_date: '2025-02-10',
      warranty_expiration: '2028-02-10',
      assigned_to_name: 'Alice Smith',
      assigned_to_employee_id: 5,
      created_at: '2025-02-10'
    },
    {
      id: 3,
      asset_tag: 'AST-2026-003',
      name: 'Lenovo ThinkPad X1 Carbon',
      category_id: 1,
      category_name: 'Laptops & Workstations',
      manufacturer: 'Lenovo',
      model_number: 'X1-Gen11',
      serial_number: 'TP-X1-9942',
      status: 'assigned',
      location: 'Building B - Floor 3',
      purchase_cost: '1650.00',
      purchase_date: '2025-03-01',
      warranty_expiration: '2028-03-01',
      assigned_to_name: 'Bob Jones',
      assigned_to_employee_id: 6,
      created_at: '2025-03-01'
    },
    {
      id: 4,
      asset_tag: 'AST-2026-004',
      name: 'Dell UltraSharp 27" 4K Monitor',
      category_id: 2,
      category_name: 'Monitors & Displays',
      manufacturer: 'Dell',
      model_number: 'U2723QE',
      serial_number: 'CN-0U2723-112',
      status: 'assigned',
      location: 'Building B - Floor 1',
      purchase_cost: '549.00',
      purchase_date: '2025-02-10',
      warranty_expiration: '2028-02-10',
      assigned_to_name: 'Alice Smith',
      assigned_to_employee_id: 5,
      created_at: '2025-02-10'
    },
    {
      id: 5,
      asset_tag: 'AST-2026-005',
      name: 'Cisco Catalyst 9300 Switch',
      category_id: 4,
      category_name: 'Network Hardware',
      manufacturer: 'Cisco',
      model_number: 'C9300-48P',
      serial_number: 'FCW2401L001',
      status: 'assigned',
      location: 'Server Room A - Rack 01',
      purchase_cost: '4800.00',
      purchase_date: '2024-11-20',
      warranty_expiration: '2029-11-20',
      assigned_to_name: 'IT Department',
      created_at: '2024-11-20'
    },
    {
      id: 8,
      asset_tag: 'AST-2026-008',
      name: 'Dell PowerEdge R760 Server',
      category_id: 3,
      category_name: 'Enterprise Servers',
      manufacturer: 'Dell',
      model_number: 'R760-2U',
      serial_number: 'SVC-TAG-R760',
      status: 'available',
      location: 'Server Room A - Rack 02',
      purchase_cost: '8900.00',
      purchase_date: '2025-01-05',
      warranty_expiration: '2030-01-05',
      assigned_to_name: 'In Stock (Available)',
      created_at: '2025-01-05'
    }
  ],

  networkDevices: [
    {
      id: 1,
      device_name: 'SW-CORE-01',
      hostname: 'SW-CORE-01',
      device_type: 'switch',
      ip_address: '192.168.1.2',
      mac_address: '00:1A:2B:3C:4D:5E',
      subnet_mask: '255.255.255.0',
      gateway: '192.168.1.1',
      location: 'Server Room A - Rack 01',
      status: 'online',
      firmware_version: 'Cisco IOS-XE 17.9.4',
      last_ping_at: '2026-08-20 23:45:00'
    },
    {
      id: 2,
      device_name: 'FW-EDGE-01',
      hostname: 'FW-EDGE-01',
      device_type: 'firewall',
      ip_address: '192.168.1.1',
      mac_address: '00:1A:2B:99:88:77',
      subnet_mask: '255.255.255.0',
      gateway: '10.0.0.1',
      location: 'Server Room A - Rack 01',
      status: 'online',
      firmware_version: 'FortiOS 7.4.2',
      last_ping_at: '2026-08-20 23:50:00'
    },
    {
      id: 3,
      device_name: 'AP-FLOOR2-EAST',
      hostname: 'AP-FLOOR2-EAST',
      device_type: 'access_point',
      ip_address: '192.168.1.50',
      mac_address: '00:1A:2B:11:22:33',
      subnet_mask: '255.255.255.0',
      gateway: '192.168.1.1',
      location: 'Building A - Floor 2 East Ceiling',
      status: 'online',
      firmware_version: 'UniFi AP v6.5.55',
      last_ping_at: '2026-08-20 23:30:00'
    },
    {
      id: 4,
      device_name: 'SRV-HYPERVISOR-01',
      hostname: 'SRV-HYPERVISOR-01',
      device_type: 'server',
      ip_address: '192.168.1.100',
      mac_address: '00:1A:2B:AA:BB:CC',
      subnet_mask: '255.255.255.0',
      gateway: '192.168.1.1',
      location: 'Server Room A - Rack 02',
      status: 'maintenance',
      firmware_version: 'VMware ESXi 8.0u2',
      last_ping_at: '2026-08-20 21:00:00'
    }
  ],

  notifications: [
    {
      id: 1,
      user_id: 5,
      title: 'Ticket Update: TCK-20260814-001',
      message: 'Technician John Doe commented on your ticket "Unable to connect to Corporate VPN".',
      type: 'ticket_update',
      reference_link: '/tickets/1',
      is_read: 0,
      created_at: '2026-08-14 09:10:00'
    },
    {
      id: 2,
      user_id: 6,
      title: 'Asset Assigned: Lenovo ThinkPad X1 Carbon',
      message: 'Asset AST-2026-003 has been officially assigned to your profile.',
      type: 'asset_assignment',
      reference_link: '/assets/3',
      is_read: 0,
      created_at: '2026-08-14 08:00:00'
    },
    {
      id: 3,
      user_id: 5,
      title: 'Ticket Resolved: TCK-20260814-003',
      message: 'Ticket "Emergency: Floor 2 Printer jamming continuously" has been marked as Resolved.',
      type: 'ticket_update',
      reference_link: '/tickets/3',
      is_read: 1,
      created_at: '2026-08-13 16:30:00'
    }
  ]
};
