import axios from 'axios';

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

// Attach JWT token from localStorage on every request
API.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cc_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to /login on 401
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('cc_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const registerUser  = (data) => API.post('/auth/register', data);
export const loginUser     = (data) => API.post('/auth/login', data);
export const fetchMe       = ()     => API.get('/auth/me');

// ── Dashboard ─────────────────────────────────────────────────
export const fetchDashboard = () => API.get('/dashboard');

// ── Notes ─────────────────────────────────────────────────────
export const fetchNotes  = (params) => API.get('/notes', { params });
export const uploadNote  = (formData) =>
  API.post('/notes', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteNote  = (id) => API.delete(`/notes/${id}`);
export const updateNote  = (id, data) => API.put(`/notes/${id}`, data);

// ── Tasks ─────────────────────────────────────────────────────
export const fetchTasks  = (params) => API.get('/tasks', { params });
export const createTask  = (data)   => API.post('/tasks', data);
export const updateTask  = (id, data) => API.put(`/tasks/${id}`, data);
export const deleteTask  = (id)     => API.delete(`/tasks/${id}`);

// ── Collaboration ─────────────────────────────────────────────
export const fetchGroups  = ()           => API.get('/collaboration/groups');
export const createGroup  = (data)       => API.post('/collaboration/groups', data);
export const addMember    = (gid, data)  => API.post(`/collaboration/groups/${gid}/members`, data);
export const sendMessage  = (gid, data)  => API.post(`/collaboration/groups/${gid}/messages`, data);
export const shareNote    = (gid, data)  => API.post(`/collaboration/groups/${gid}/notes`, data);

export default API;
