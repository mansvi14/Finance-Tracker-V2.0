import axios from 'axios';
import { logoutUser } from '../utils/auth';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Create Axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for auth tokens
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
      logoutUser();
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: async (email, password) => {
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
  },
  signup: async (email, password) => {
    const response = await apiClient.post('/auth/signup', { email, password });
    return response.data;
  },
  getMe: async (signal) => {
    const response = await apiClient.get('/auth/me', { signal });
    return response.data;
  },
  logout: () => {
    localStorage.removeItem('access_token');
  },
};

// Purchase Order APIs
export const poAPI = {
  upload: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  getAll: async () => {
    const response = await apiClient.get('/po/');
    return response.data;
  },
  getById: async (poId) => {
    const response = await apiClient.get(`/po/${poId}`);
    return response.data;
  },
  update: async (poId, data) => {
    const response = await apiClient.put(`/po/${poId}`, data);
    return response.data;
  },
  recalculate: async (poId, lineItems) => {
    const response = await apiClient.post(`/recalculate`, {
      po_id: poId,
      line_items: lineItems,
    });
    return response.data;
  },
  delete: async (poId) => {
    const response = await apiClient.delete(`/po/${poId}`);
    return response.data;
  },
};

// Delivery Note APIs
export const dnAPI = {
  getAll: async () => {
    const response = await apiClient.get('/dn/');
    return response.data;
  },
  getById: async (dnId) => {
    const response = await apiClient.get(`/dn/${dnId}`);
    return response.data;
  },
  create: async (poId) => {
    const response = await apiClient.post(`/dn/from-po/${poId}`);
    return response.data;
  },
  update: async (dnId, data) => {
    const response = await apiClient.put(`/dn/${dnId}`, data);
    return response.data;
  },
  save: async (dnId, data) => {
    // Alias for update - saves the delivery note
    const response = await apiClient.put(`/dn/${dnId}`, data);
    return response.data;
  },
  delete: async (dnId) => {
    const response = await apiClient.delete(`/dn/${dnId}`);
    return response.data;
  },
  exportPDF: async (dnId) => {
    const response = await apiClient.post(`/export-pdf`, { dn_id: dnId }, {
      responseType: 'blob',
    });
    return response.data;
  },
};

// Dashboard APIs
export const dashboardAPI = {
  getStats: async () => {
    const response = await apiClient.get('/dashboard/stats');
    return response.data;
  },
  getRecentPOs: async () => {
    const response = await apiClient.get('/dashboard/recent-pos');
    return response.data;
  },
  getRecentDNs: async () => {
    const response = await apiClient.get('/dashboard/recent-dns');
    return response.data;
  },
};

// E-Way Bill APIs
export const ewayBillAPI = {
  getAll: async () => {
    const response = await apiClient.get('/eway-bill/all');
    return response.data;
  },
  getByDN: async (dnId) => {
    const response = await apiClient.get(`/eway-bill/by-dn/${dnId}`);
    return response.data;
  },
  generate: async (dnId, data) => {
    const response = await apiClient.post(`/eway-bill/generate/${dnId}`, data);
    return response.data;
  },
  delete: async (ewayBillId) => {
    const response = await apiClient.delete(`/ewaybill/${ewayBillId}`);
    return response.data;
  },
};

// Tax Invoice APIs
export const invoiceAPI = {
  getAll: async () => {
    const response = await apiClient.get('/invoice/');
    return response.data;
  },
  getById: async (invoiceId) => {
    const response = await apiClient.get(`/invoice/${invoiceId}`);
    return response.data;
  },
  getPDF: async (invoiceId) => {
    const response = await apiClient.get(`/invoice/${invoiceId}/pdf`, { responseType: 'blob' });
    return response.data;
  },
  getByDN: async (dnId) => {
    const response = await apiClient.get(`/invoice/by-dn/${dnId}`);
    return response.data;
  },
  createFromDN: async (data) => {
    const response = await apiClient.post('/invoice/from-dn', data);
    return response.data;
  },
  update: async (invoiceId, data) => {
    const response = await apiClient.put(`/invoice/${invoiceId}`, data);
    return response.data;
  },
  delete: async (invoiceId) => {
    const response = await apiClient.delete(`/invoice/${invoiceId}`);
    return response.data;
  },
  getNextNumber: async (prefix = 'RDS-26') => {
    const response = await apiClient.get(`/invoice/utils/next-number?prefix=${prefix}`);
    return response.data;
  },
  validate: async (invoiceNumber, dnId) => {
    const response = await apiClient.post('/invoice/validate', { invoice_number: invoiceNumber, dn_id: dnId });
    return response.data;
  },
};

export default apiClient;

