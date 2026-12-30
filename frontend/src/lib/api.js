import axios from 'axios';
import { demoAdapter } from './demoApi';

const API_BASE = process.env.REACT_APP_BACKEND_URL;
export const isDemoMode = !API_BASE || API_BASE === 'demo';

const api = axios.create({
  baseURL: isDemoMode ? '/api' : `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
  ...(isDemoMode ? { adapter: demoAdapter } : {}),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gympro_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (!isDemoMode && error.response?.status === 401) {
      localStorage.removeItem('gympro_token');
      localStorage.removeItem('gympro_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
