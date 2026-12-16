import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : 'https://noteninja-backend.onrender.com/api'),
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add a request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;

export function readUser() {
  try {
    return JSON.parse(localStorage.getItem('user')) || {};
  } catch {
    return {};
  }
}

api.interceptors.response.use(response => {
  const { method, url } = response.config;
  if (['post', 'delete'].includes(method) && /^\/(files|engineering-notes)\//.test(url)) {
    window.dispatchEvent(new Event('storage-change'));
  }
  return response;
}, error => {
  const token = localStorage.getItem('token');
  if (error.response?.status === 401 && token &&
      error.config?.headers?.Authorization === `Bearer ${token}` &&
      !error.config.url.startsWith('/auth/')) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.replace('/login');
  }
  return Promise.reject(error);
});
