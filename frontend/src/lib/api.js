import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API_BASE, timeout: 120000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem('bm_token');
      localStorage.removeItem('bm_user');
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth';
      }
    }
    return Promise.reject(err);
  }
);

export const AuthAPI = {
  signup: (email, password, name) => api.post('/auth/signup', { email, password, name }),
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
};

export const ConvAPI = {
  list: () => api.get('/conversations'),
  create: (title) => api.post('/conversations', { title }),
  rename: (id, title) => api.patch(`/conversations/${id}`, { title }),
  setTags: (id, tags) => api.patch(`/conversations/${id}`, { tags }),
  remove: (id) => api.delete(`/conversations/${id}`),
  messages: (id) => api.get(`/conversations/${id}/messages`),
  chat: (id, text, model) => api.post(`/conversations/${id}/chat`, { text, model }),
  vision: (id, file, text, model) => {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    return api.post(`/conversations/${id}/vision`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  pdf: (id, file, text, model) => {
    const fd = new FormData();
    fd.append('pdf', file);
    fd.append('text', text || '');
    fd.append('model', model || 'gemini-2.5-pro');
    return api.post(`/conversations/${id}/pdf`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  imageGen: (id, prompt, provider) => api.post(`/conversations/${id}/image`, { prompt, provider }),
  analyze: (id, payload) => api.post(`/conversations/${id}/analyze`, payload),
  exportUrl: (id) => `${API_BASE}/conversations/${id}/export.md`,
  exportAnalysisUrl: (id) => `${API_BASE}/conversations/${id}/analysis.md`,
  share: (id) => api.post(`/conversations/${id}/share`),
  unshare: (id) => api.delete(`/conversations/${id}/share`),
};

export const SharedAPI = {
  // Public endpoint — no auth header needed; we use a fresh axios instance.
  get: (token) => axios.get(`${API_BASE}/shared/${token}`, { timeout: 30000 }),
};

export const TemplatesAPI = {
  list: () => api.get('/analyze-templates'),
  create: (payload) => api.post('/analyze-templates', payload),
  remove: (id) => api.delete(`/analyze-templates/${id}`),
};

export const AudioAPI = {
  transcribe: (file, language = 'auto', onProgress) => {
    const fd = new FormData();
    fd.append('audio', file);
    fd.append('language', language || 'auto');
    return api.post('/transcribe', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
      onUploadProgress: onProgress,
    });
  },
};
