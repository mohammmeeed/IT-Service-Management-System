// frontend/src/services/networkService.js
import api from './api';

export const networkService = {
  getDevices: async (params = {}) => {
    const response = await api.get('/api/network-devices', { params });
    return response.data;
  },

  getDeviceById: async (id) => {
    const response = await api.get(`/api/network-devices/${id}`);
    return response.data;
  },

  createDevice: async (deviceData) => {
    const response = await api.post('/api/network-devices', deviceData);
    return response.data;
  },

  updateDevice: async (id, deviceData) => {
    const response = await api.put(`/api/network-devices/${id}`, deviceData);
    return response.data;
  },

  deleteDevice: async (id) => {
    const response = await api.delete(`/api/network-devices/${id}`);
    return response.data;
  },

  pingDevice: async (id) => {
    const response = await api.post(`/api/network-devices/${id}/ping`);
    return response.data;
  }
};
