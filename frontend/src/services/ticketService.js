// frontend/src/services/ticketService.js
import api from './api';

export const ticketService = {
  getTickets: async (params = {}) => {
    const response = await api.get('/api/tickets', { params });
    return response.data;
  },

  getTicketById: async (id) => {
    const response = await api.get(`/api/tickets/${id}`);
    return response.data;
  },

  createTicket: async (ticketData) => {
    const response = await api.post('/api/tickets', ticketData);
    return response.data;
  },

  updateTicket: async (id, ticketData) => {
    const response = await api.put(`/api/tickets/${id}`, ticketData);
    return response.data;
  },

  deleteTicket: async (id) => {
    const response = await api.delete(`/api/tickets/${id}`);
    return response.data;
  },

  getComments: async (ticketId) => {
    const response = await api.get(`/api/tickets/${ticketId}/comments`);
    return response.data;
  },

  addComment: async (ticketId, comment, isInternal = false) => {
    const response = await api.post(`/api/tickets/${ticketId}/comments`, {
      comment,
      is_internal: isInternal
    });
    return response.data;
  },

  updateStatus: async (ticketId, status) => {
    const response = await api.put(`/api/tickets/${ticketId}/status`, { status });
    return response.data;
  },

  assignTechnician: async (ticketId, technicianId) => {
    const response = await api.put(`/api/tickets/${ticketId}/assign`, {
      assigned_to_user_id: technicianId
    });
    return response.data;
  },

  // GET /api/tickets/categories  (returns categories + priorities + statuses)
  getCategories: async () => {
    const response = await api.get('/api/tickets/categories');
    return response.data;
  },

  // GET /api/tickets/meta — full metadata (categories, priorities, statuses)
  getMeta: async () => {
    try {
      const response = await api.get('/api/tickets/meta');
      return response.data;
    } catch {
      // Fallback to /categories endpoint
      const response = await api.get('/api/tickets/categories');
      return response.data;
    }
  }
};
