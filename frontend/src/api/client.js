import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
client.interceptors.request.use(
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

// Response interceptor to handle errors
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => client.post('/auth/register', data),
  login: (data) => {
    const formData = new URLSearchParams();
    formData.append('username', data.email);
    formData.append('password', data.password);
    return client.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
  getMe: () => client.get('/auth/me'),
};

// Products API
export const productsAPI = {
  list: (params) => client.get('/products', { params }),
  get: (id) => client.get(`/products/${id}`),
};

// Categories API
export const categoriesAPI = {
  list: () => client.get('/categories'),
};

// Cart API
export const cartAPI = {
  get: () => client.get('/cart'),
  addItem: (data) => client.post('/cart/items', data),
  updateItem: (productId, data) => client.put(`/cart/items/${productId}`, data),
  removeItem: (productId) => client.delete(`/cart/items/${productId}`),
  clear: () => client.delete('/cart'),
};

// Orders API
export const ordersAPI = {
  list: (params) => client.get('/orders', { params }),
  get: (id) => client.get(`/orders/${id}`),
  create: (data) => client.post('/orders', data),
  cancel: (id) => client.patch(`/orders/${id}/cancel`),
};

export default client;

