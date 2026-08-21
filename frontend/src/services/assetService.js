// frontend/src/services/assetService.js
import api from './api';

export const assetService = {
  getAssets: async (params = {}) => {
    const response = await api.get('/api/assets', { params });
    return response.data;
  },

  getAssetById: async (id) => {
    const response = await api.get(`/api/assets/${id}`);
    return response.data;
  },

  createAsset: async (assetData) => {
    const response = await api.post('/api/assets', assetData);
    return response.data;
  },

  updateAsset: async (id, assetData) => {
    const response = await api.put(`/api/assets/${id}`, assetData);
    return response.data;
  },

  deleteAsset: async (id) => {
    const response = await api.delete(`/api/assets/${id}`);
    return response.data;
  },

  assignAsset: async (assetId, employeeId, condition = 'Good', notes = '') => {
    const response = await api.post(`/api/assets/${assetId}/assign`, { employee_id: employeeId, condition, notes });
    return response.data;
  },

  returnAsset: async (assetId, condition = 'Good', notes = '') => {
    const response = await api.post(`/api/assets/${assetId}/return`, { condition, notes });
    return response.data;
  },

  getHistory: async (assetId) => {
    const response = await api.get(`/api/assets/${assetId}/history`);
    return response.data;
  },

  getCategories: async () => {
    const response = await api.get('/api/assets/meta');
    return response.data;
  }
};
