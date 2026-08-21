// frontend/src/services/api.js
import axios from 'axios';
import { MOCK_DB } from './mockData';

// API Base URL - Configurable via environment variable or default local path
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost/projects/ITSMS/backend/index.php';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  timeout: 5000
});

// Request Interceptor: Attach JWT Bearer Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('itsm_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Seamless Fallback on Offline/Network Errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const method = (error.config?.method || 'get').toLowerCase();

    // 401 Unauthorized Handling
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('itsm_token');
      localStorage.removeItem('itsm_user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    // If server is unreachable (Network Error, 404, connection refused), provide seamless mock response
    if (!error.response || error.code === 'ERR_NETWORK' || error.response.status === 404 || error.response.status === 500) {
      console.warn(`[ITSM API Fallback] Serving mock data for ${method.toUpperCase()} ${url}`);

      // 1. Dashboard
      if (url.includes('/api/dashboard')) {
        return Promise.resolve({
          status: 200,
          data: { success: true, data: MOCK_DB.dashboard }
        });
      }

      // 2. Reports
      if (url.includes('/api/reports')) {
        return Promise.resolve({
          status: 200,
          data: { success: true, data: MOCK_DB.reports }
        });
      }

      // 3. Ticket Meta & Categories
      if (url.includes('/api/tickets/categories') || url.includes('/api/tickets/meta')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: {
              categories: [
                { id: 1, name: 'Hardware Issue' },
                { id: 2, name: 'Software & Application' },
                { id: 3, name: 'Network & Wi-Fi' },
                { id: 4, name: 'Account & Access' },
                { id: 5, name: 'Email & Communication' },
                { id: 6, name: 'Printers & Scanners' }
              ],
              priorities: [
                { id: 1, name: 'Low', color_code: '#6c757d', sla_resolve_hours: 120 },
                { id: 2, name: 'Medium', color_code: '#0dcaf0', sla_resolve_hours: 48 },
                { id: 3, name: 'High', color_code: '#fd7e14', sla_resolve_hours: 12 },
                { id: 4, name: 'Critical', color_code: '#dc3545', sla_resolve_hours: 4 }
              ],
              statuses: [
                { id: 1, name: 'Open', color_code: '#0d6efd' },
                { id: 2, name: 'In Progress', color_code: '#ffc107' },
                { id: 3, name: 'On Hold', color_code: '#6f42c1' },
                { id: 4, name: 'Resolved', color_code: '#198754' },
                { id: 5, name: 'Closed', color_code: '#212529' }
              ]
            }
          }
        });
      }

      // 4. Ticket Details / Comments
      if (url.match(/\/api\/tickets\/\d+\/comments/)) {
        const ticketId = parseInt(url.match(/\/api\/tickets\/(\d+)\/comments/)[1]);
        const ticket = MOCK_DB.tickets.find(t => t.id === ticketId) || MOCK_DB.tickets[0];
        if (method === 'post') {
          const body = JSON.parse(error.config.data || '{}');
          const newComment = {
            id: Date.now(),
            user_id: 1,
            first_name: 'System',
            last_name: 'Administrator',
            role_name: 'ADMIN',
            comment: body.comment,
            is_internal: body.is_internal ? 1 : 0,
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
          };
          ticket.comments.push(newComment);
        }
        return Promise.resolve({
          status: 200,
          data: { success: true, data: ticket.comments }
        });
      }

      // 5. Ticket Single View or Update
      if (url.match(/\/api\/tickets\/\d+/)) {
        const ticketId = parseInt(url.match(/\/api\/tickets\/(\d+)/)[1]);
        const ticket = MOCK_DB.tickets.find(t => t.id === ticketId) || MOCK_DB.tickets[0];
        return Promise.resolve({
          status: 200,
          data: { success: true, data: ticket }
        });
      }

      // 6. Tickets List
      if (url.includes('/api/tickets')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: MOCK_DB.tickets,
            pagination: { current_page: 1, total_pages: 1, total_items: MOCK_DB.tickets.length, per_page: 10 }
          }
        });
      }

      // 7. Assets Meta
      if (url.includes('/api/assets/meta')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: {
              categories: [
                { id: 1, name: 'Laptops & Workstations' },
                { id: 2, name: 'Monitors & Displays' },
                { id: 3, name: 'Enterprise Servers' },
                { id: 4, name: 'Network Hardware' },
                { id: 5, name: 'Printers & Scanners' }
              ],
              statuses: ['AVAILABLE', 'ASSIGNED', 'MAINTENANCE', 'RETIRED', 'LOST']
            }
          }
        });
      }

      // 8. Asset Single View
      if (url.match(/\/api\/assets\/\d+/)) {
        const assetId = parseInt(url.match(/\/api\/assets\/(\d+)/)[1]);
        const asset = MOCK_DB.assets.find(a => a.id === assetId) || MOCK_DB.assets[0];
        return Promise.resolve({
          status: 200,
          data: { success: true, data: asset }
        });
      }

      // 9. Assets List
      if (url.includes('/api/assets')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: MOCK_DB.assets,
            pagination: { current_page: 1, total_pages: 1, total_items: MOCK_DB.assets.length, per_page: 10 }
          }
        });
      }

      // 10. Network Devices
      if (url.match(/\/api\/network-devices\/\d+\/ping/)) {
        return Promise.resolve({
          status: 200,
          data: { success: true, data: { ping_time_ms: Math.floor(Math.random() * 8) + 2 } }
        });
      }

      if (url.match(/\/api\/network-devices\/\d+/)) {
        const devId = parseInt(url.match(/\/api\/network-devices\/(\d+)/)[1]);
        const device = MOCK_DB.networkDevices.find(d => d.id === devId) || MOCK_DB.networkDevices[0];
        return Promise.resolve({
          status: 200,
          data: { success: true, data: device }
        });
      }

      if (url.includes('/api/network-devices')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: MOCK_DB.networkDevices,
            pagination: { current_page: 1, total_pages: 1, total_items: MOCK_DB.networkDevices.length, per_page: 10 }
          }
        });
      }

      // 11. Notifications
      if (url.includes('/api/notifications')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: {
              unread_count: MOCK_DB.notifications.filter(n => !n.is_read).length,
              notifications: MOCK_DB.notifications
            }
          }
        });
      }

      // 12. Technicians list for assignment dropdown
      if (url.includes('/api/users/technicians')) {
        return Promise.resolve({
          status: 200,
          data: {
            success: true,
            data: [
              { id: 3, username: 'tech_john', first_name: 'John', last_name: 'Doe', role_name: 'TECHNICIAN' },
              { id: 4, username: 'tech_sarah', first_name: 'Sarah', last_name: 'Connor', role_name: 'TECHNICIAN' },
              { id: 2, username: 'it_manager', first_name: 'Marcus', last_name: 'Vance', role_name: 'IT_MANAGER' },
              { id: 1, username: 'admin', first_name: 'System', last_name: 'Administrator', role_name: 'ADMIN' }
            ]
          }
        });
      }
    }

    return Promise.reject(error);
  }
);

export default api;
