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

// Redirect to /login on 401 (but not for login/register requests)
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (
      err.response?.status === 401 &&
      typeof window !== 'undefined' &&
      !err.config?.url?.includes('/auth/login') &&
      !err.config?.url?.includes('/auth/register')
    ) {
      localStorage.removeItem('cc_token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────
export const fetchDepartments = ()     => API.get('/auth/departments');
export const registerUser  = (data) => API.post('/auth/register', data);
export const loginUser     = (data) => API.post('/auth/login', data);
export const fetchMe       = ()     => API.get('/auth/me');
export const updateProfile = (data) => API.put('/auth/profile', data);
export const searchUsers   = (q)    => API.get('/auth/users', { params: { search: q } });

// ── Dashboard ─────────────────────────────────────────────────
export const fetchDashboard = () => API.get('/dashboard');

// ── Notes ─────────────────────────────────────────────────────
export const fetchNotes  = (params) => API.get('/notes', { params });
export const uploadNote  = (formData) =>
  API.post('/notes', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const deleteNote  = (id) => API.delete(`/notes/${id}`);
export const updateNote  = (id, data) => API.put(`/notes/${id}`, data);
export const fetchSyllabusSubjects = () => API.get('/notes/subjects');

// ── Tasks ─────────────────────────────────────────────────────
export const fetchTasks  = (params) => API.get('/tasks', { params });
export const createTask  = (data)   => API.post('/tasks', data);
export const updateTask  = (id, data) => API.put(`/tasks/${id}`, data);
export const deleteTask  = (id)     => API.delete(`/tasks/${id}`);

// ── Collaboration ─────────────────────────────────────────────
export const fetchGroups  = ()           => API.get('/collaboration/groups');
export const createGroup  = (data)       => API.post('/collaboration/groups', data);
export const deleteGroup  = (gid)        => API.delete(`/collaboration/groups/${gid}`);
export const joinGroup    = (data)       => API.post('/collaboration/groups/join', data);
export const leaveGroup   = (gid)        => API.post(`/collaboration/groups/${gid}/leave`);
export const addMember    = (gid, data)  => API.post(`/collaboration/groups/${gid}/members`, data);
export const sendMessage  = (gid, data)  => API.post(`/collaboration/groups/${gid}/messages`, data);
export const shareNote    = (gid, data)  => API.post(`/collaboration/groups/${gid}/notes`, data);
export const unshareNote  = (gid, nid)   => API.delete(`/collaboration/groups/${gid}/notes/${nid}`);

// ── AI Chatbot ────────────────────────────────────────────────
export const aiHealth      = ()           => API.get('/ai/health');
export const aiChat        = (data)       => API.post('/ai/chat', data);
export const aiSummarize   = (data)       => API.post('/ai/summarize', data);
export const aiQuiz        = (data)       => API.post('/ai/quiz', data);
export const fetchAIChats  = ()           => API.get('/ai/chats');
export const fetchAIChatById = (id)       => API.get(`/ai/chats/${id}`);
export const deleteAIChat  = (id)         => API.delete(`/ai/chats/${id}`);

// ── Resource Library ──────────────────────────────────────────
export const fetchResources       = (params) => API.get('/resources', { params });
export const searchOpenLibrary    = (params) => API.get('/resources/search/openlibrary', { params });
export const fetchResourceById = (id)    => API.get(`/resources/${id}`);
export const createResource   = (data)   => API.post('/resources', data);
export const reviewResource   = (id, data) => API.post(`/resources/${id}/review`, data);
export const deleteResource   = (id)     => API.delete(`/resources/${id}`);
export const seedFCRIT        = ()       => API.post('/resources/seed/fcrit');

// ── Skill Paths ───────────────────────────────────────────────
export const fetchSkillPaths  = (params) => API.get('/skills/paths', { params });
export const fetchSkillPath   = (id)     => API.get(`/skills/paths/${id}`);
export const fetchSkillProgress = ()     => API.get('/skills/progress');
export const fetchSkillStats  = ()       => API.get('/skills/stats');
export const enrollSkillPath  = (id)     => API.post(`/skills/enroll/${id}`);
export const completeMilestone = (pathId, milestoneId) => API.put(`/skills/progress/${pathId}/complete/${milestoneId}`);
export const assessSkill      = (data)   => API.post('/skills/assess', data);
export const seedSkillPaths   = (force)   => API.post('/skills/seed', { force: !!force });

// ── Study Timer ───────────────────────────────────────────────
export const logStudySession  = (data)   => API.post('/study/session', data);
export const fetchStudySessions = (params) => API.get('/study/sessions', { params });
export const fetchStudyStats  = ()       => API.get('/study/stats');

// ── Events ────────────────────────────────────────────────────
export const fetchEvents      = (params) => API.get('/events', { params });
export const fetchEventById   = (id)     => API.get(`/events/${id}`);
export const createEvent      = (data)   => API.post('/events', data);
export const rsvpEvent        = (id)     => API.post(`/events/${id}/rsvp`);
export const deleteEvent      = (id)     => API.delete(`/events/${id}`);

export default API;
