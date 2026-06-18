import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

// withCredentials sends/receives the httpOnly auth cookie on every request.
export const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000,
  withCredentials: true,
});

// Backward-compat: if a legacy bm_token exists in localStorage (from a session
// created before the cookie migration), fall back to Bearer auth and quietly
// clear it after the first successful request.  New sessions only use cookies.
api.interceptors.request.use((config) => {
  const legacyToken = localStorage.getItem('bm_token');
  if (legacyToken) config.headers.Authorization = `Bearer ${legacyToken}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      // Clear any legacy token + cached user; cookie is already invalidated
      // server-side (or never existed).  Don't redirect from /auth itself.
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
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const ConvAPI = {
  list: () => api.get('/conversations'),
  create: (title, mode) => api.post('/conversations', { title, mode }),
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
  analyze: (id, { text, model, participants, relationship, userRole, extraContext, images }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (participants && Array.isArray(participants) && participants.length > 0) {
      fd.append('participants_json', JSON.stringify(participants));
    }
    if (relationship) fd.append('relationship', relationship);
    if (userRole) fd.append('user_role', userRole);
    if (extraContext) fd.append('extra_context', extraContext);
    if (Array.isArray(images)) {
      for (const f of images) {
        if (f) fd.append('images', f);
      }
    }
    return api.post(`/conversations/${id}/analyze`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    });
  },
  analyzeFollowup: (id, { text, model, images }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (Array.isArray(images)) {
      for (const f of images) {
        if (f) fd.append('images', f);
      }
    }
    return api.post(`/conversations/${id}/analyze_followup`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    });
  },
  journal: (id, { text, file, pdf, model }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (file) fd.append('image', file);
    if (pdf) fd.append('pdf', pdf);
    return api.post(`/conversations/${id}/journal`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  story: (id, { text, file, genre, model, sceneCastIds }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('genre', genre || 'fiction');
    fd.append('model', model || 'gpt-5.1');
    if (Array.isArray(sceneCastIds) && sceneCastIds.length > 0) {
      fd.append('scene_cast', sceneCastIds.join(','));
    }
    if (file) fd.append('image', file);
    return api.post(`/conversations/${id}/story`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  ad: (id, { text, file, model, brand, product, audience, format_hint, tone } = {}) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (brand)       fd.append('brand', brand);
    if (product)     fd.append('product', product);
    if (audience)    fd.append('audience', audience);
    if (format_hint) fd.append('format_hint', format_hint);
    if (tone)        fd.append('tone', tone);
    if (file) fd.append('image', file);
    return api.post(`/conversations/${id}/ad`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  musicVideo: (id, { text, file, model, song_title, artist, genre, bpm, lyrics, mood } = {}) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (song_title) fd.append('song_title', song_title);
    if (artist)     fd.append('artist', artist);
    if (genre)      fd.append('genre', genre);
    if (bpm)        fd.append('bpm', bpm);
    if (lyrics)     fd.append('lyrics', lyrics);
    if (mood)       fd.append('mood', mood);
    if (file) fd.append('image', file);
    return api.post(`/conversations/${id}/music_video`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  exportUrl: (id) => `${API_BASE}/conversations/${id}/export.md`,
  exportAnalysisUrl: (id) => `${API_BASE}/conversations/${id}/analysis.md`,
  share: (id) => api.post(`/conversations/${id}/share`),
  unshare: (id) => api.delete(`/conversations/${id}/share`),
  replace: (id, find, replace, case_sensitive = true) =>
    api.post(`/conversations/${id}/replace`, { find, replace, case_sensitive }),
};

export const MessagesAPI = {
  edit: (messageId, text) => api.patch(`/messages/${messageId}`, { text }),
};

export const CastAPI = {
  list:   (convId) => api.get(`/conversations/${convId}/characters`),
  create: (convId, body) => api.post(`/conversations/${convId}/characters`, body),
  update: (charId, body) => api.patch(`/characters/${charId}`, body),
  remove: (charId) => api.delete(`/characters/${charId}`),
  extract: (convId) => api.post(`/conversations/${convId}/extract_cast`, {}, { timeout: 120000 }),
  timeline: (convId) => api.get(`/conversations/${convId}/timeline`),
};

export const RelationsAPI = {
  list:   (convId) => api.get(`/conversations/${convId}/relationships`),
  create: (convId, body) => api.post(`/conversations/${convId}/relationships`, body),
  update: (relId, body) => api.patch(`/relationships/${relId}`, body),
  remove: (relId) => api.delete(`/relationships/${relId}`),
};

export const PromptsAPI = {
  random: (kind) => api.get(`/prompts/${kind}`),
  library: () => api.get('/prompts/library/all'),
};

export const SharedAPI = {
  // Public endpoint — no auth header needed; we use a fresh axios instance.
  get: (token) => axios.get(`${API_BASE}/shared/${token}`, { timeout: 30000 }),
};

export const TarotAPI = {
  learn: () => axios.get(`${API_BASE}/tarot/learn`, { timeout: 20000 }),
  draw: (spreadId, allowReversed = true) =>
    api.post('/tarot/draw', { spread_id: spreadId, allow_reversed: allowReversed }),
  read: (convId, body) => api.post(`/conversations/${convId}/tarot`, body, { timeout: 180000 }),
};

export const SongwritingAPI = {
  options: () => axios.get(`${API_BASE}/songwriting/options`, { timeout: 20000 }),
  write: (convId, body) => api.post(`/conversations/${convId}/songwriting`, body, { timeout: 180000 }),
};

export const AstroAPI = {
  quizGet: () => axios.get(`${API_BASE}/astro/quiz`, { timeout: 15000 }),
  quizSubmit: (answers) => api.post('/astro/quiz', { answers }, { timeout: 30000 }),
  chart: (body) => api.post('/astro/chart', body, { timeout: 60000 }),
  geocode: (city) => api.post('/astro/geocode', { city }, { timeout: 15000 }),
  profile: () => api.get('/astro/profile', { timeout: 15000 }),
  interpretChart: () => api.post('/astro/chart/interpret', {}, { timeout: 180000 }),
  interpretProfile: () => api.post('/astro/quiz/interpret', {}, { timeout: 180000 }),
};

export const StudioAPI = {
  refine: (body) => api.post('/studio/refine', body, { timeout: 180000 }),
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

// ----- Public settings (no auth) -----
export const SettingsAPI = {
  get: () => axios.get(`${API_BASE}/settings`, { timeout: 15000 }),
};

// ----- Admin (cookie-auth via withCredentials; legacy bearer for prior sessions) -----
const adminApi = axios.create({ baseURL: API_BASE, timeout: 30000, withCredentials: true });
adminApi.interceptors.request.use((config) => {
  // Legacy: if a pre-cookie admin token still lives in localStorage, replay it
  // once as a Bearer header. New sessions only use the bm_admin_session cookie.
  const legacy = localStorage.getItem('bm_admin_token');
  if (legacy) config.headers.Authorization = `Bearer ${legacy}`;
  return config;
});

export const AdminAPI = {
  login: (username, password) => adminApi.post('/admin/login', { username, password }),
  logout: () => adminApi.post('/admin/logout'),
  me: () => adminApi.get('/admin/me'),
  getSettings: () => adminApi.get('/admin/settings'),
  saveSettings: (payload) => adminApi.put('/admin/settings', payload),
};
