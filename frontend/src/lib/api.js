import axios from 'axios';
import { toast } from 'sonner';
import { moodStore } from '@/lib/moodEngine';

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

// withCredentials sends/receives the httpOnly bm_session cookie on every request.
// This is the ONLY auth mechanism for new sessions.  We no longer read or
// write a token in localStorage.
export const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000,
  withCredentials: true,
});

let _allowanceToastShownAt = 0;

// "Living AI Hub" Mood Engine — every studio endpoint that returns a
// freshly-saved assistant message funnels through _save_message on the
// backend, which attaches `mood` + `mood_intensity`. Catching it here in
// one place means every studio automatically feeds the mood engine
// without each page having to remember to report it.
api.interceptors.response.use(
  (r) => {
    try {
      const assistant = r?.data?.assistant;
      if (assistant && assistant.mood) {
        moodStore.reportMood(assistant.mood, assistant.mood_intensity);
      }
    } catch (e) { /* never let mood tracking break a real response */ }
    return r;
  },
  (err) => Promise.reject(err)
);

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      // Cookie is invalid or absent; clear any cached display profile and
      // bounce to /auth (unless we're already there).
      try { localStorage.removeItem('bm_user'); } catch (e) { console.warn('Could not clear cached user:', e); }
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.href = '/auth';
      }
    }
    if (err?.response?.status === 429) {
      // Usage Safety Net: friendly, app-wide toast instead of a generic
      // error — throttle to once per 10s so a burst of blocked requests
      // doesn't spam multiple toasts at once.
      const now = Date.now();
      if (now - _allowanceToastShownAt > 10000) {
        _allowanceToastShownAt = now;
        toast.error("You've reached today's free AI allowance", {
          description: err?.response?.data?.detail || 'It resets at midnight UTC, or upgrade for unlimited access.',
          duration: 8000,
        });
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
  changePassword: (current_password, new_password) =>
    api.post('/auth/change-password', { current_password, new_password }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, new_password) => api.post('/auth/reset-password', { token, new_password }),
  updateProfile: (location) => api.patch('/auth/profile', { location }),
  saveStudioModel: (studio, model) => api.put('/auth/studio-model', { studio, model }),
  saveStudioOrder: (order) => api.put('/auth/studio-order', { order }),
};

export const PictureBookAPI = {
  listForConv: (conversationId) => api.get('/picture-books', { params: { conversation_id: conversationId } }),
  create: (conversationId, provider = 'gemini') =>
    api.post('/picture-books', { conversation_id: conversationId, provider }),
  append: (conversationId, bookId, provider = 'gemini') =>
    api.post('/picture-books', { conversation_id: conversationId, append: true, book_id: bookId, provider }),
  get: (bookId) => api.get(`/picture-books/${bookId}`),
  remove: (bookId) => api.delete(`/picture-books/${bookId}`),
};

export const BookBuilderAPI = {
  sources: () => api.get('/book-projects/sources'),
  list: () => api.get('/book-projects'),
  create: (title) => api.post('/book-projects', { title }),
  get: (id) => api.get(`/book-projects/${id}`),
  update: (id, body) => api.patch(`/book-projects/${id}`, body),
  draftBlurb: (title, pages) => api.post('/book-blurb', { title, pages }, { timeout: 60000 }),
  remove: (id) => api.delete(`/book-projects/${id}`),
  addSection: (id, body) => api.post(`/book-projects/${id}/sections`, body),
  updateSection: (id, sectionId, body) => api.patch(`/book-projects/${id}/sections/${sectionId}`, body),
  removeSection: (id, sectionId) => api.delete(`/book-projects/${id}/sections/${sectionId}`),
  reorderSections: (id, order) => api.post(`/book-projects/${id}/sections/reorder`, { order }),
  illustrateSection: (id, sectionId, provider = 'gemini') =>
    api.post(`/book-projects/${id}/sections/${sectionId}/illustrate`, { provider }),
  suggestOrder: (id) => api.post(`/book-projects/${id}/suggest-order`, {}),
  writeTransitions: (id) => api.post(`/book-projects/${id}/write-transitions`, {}),
  generateBook: (id, provider = 'gemini') => api.post(`/book-projects/${id}/generate-book`, { provider }, { timeout: 120000 }),
  uploadPhotos: (id, files) => {
    const form = new FormData();
    Array.from(files).forEach((f) => form.append('files', f));
    return api.post(`/book-projects/${id}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  removePhoto: (id, photoId) => api.delete(`/book-projects/${id}/photos/${photoId}`),
};

export const ContactsAPI = {
  list: () => api.get('/contacts'),
  create: (name, relationship_type, notes, phone) =>
    api.post('/contacts', { name, relationship_type, notes, phone }),
  get: (id) => api.get(`/contacts/${id}`),
  update: (id, body) => api.patch(`/contacts/${id}`, body),
  remove: (id) => api.delete(`/contacts/${id}`),
  suggest: (conversationId) => api.post('/contacts/suggest', { conversation_id: conversationId }),
  regenerateBreakdown: (id) => api.post(`/contacts/${id}/breakdown`),
};

export const ConvAPI = {
  list: () => api.get('/conversations'),
  create: (title, mode, extra) => api.post('/conversations', { title, mode, ...(extra || {}) }),
  rename: (id, title) => api.patch(`/conversations/${id}`, { title }),
  setTags: (id, tags) => api.patch(`/conversations/${id}`, { tags }),
  update: (id, body) => api.patch(`/conversations/${id}`, body),
  togglePin: (id, pinned) => api.patch(`/conversations/${id}`, { pinned }),
  remove: (id) => api.delete(`/conversations/${id}`),
  messages: (id) => api.get(`/conversations/${id}/messages`),
  chat: (id, text, model, files) => {
    // If images are attached, route through the vision endpoint (which
    // is multipart-capable). Plain text continues to use JSON /chat.
    const imgs = Array.isArray(files) ? files.filter(Boolean) : [];
    if (imgs.length > 0) {
      const fd = new FormData();
      fd.append('text', text || '');
      fd.append('model', model || 'gpt-5.1');
      for (const f of imgs) fd.append('images', f);
      return api.post(`/conversations/${id}/vision`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 180000,
      });
    }
    return api.post(`/conversations/${id}/chat`, { text, model });
  },
  vision: (id, filesOrFile, text, model) => {
    // Accept either a single File (legacy) or an array of up to 20 Files.
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    const list = Array.isArray(filesOrFile) ? filesOrFile.filter(Boolean) : (filesOrFile ? [filesOrFile] : []);
    for (const f of list) fd.append('images', f);
    return api.post(`/conversations/${id}/vision`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    });
  },
  // `files` can be a single File (legacy) or an array of up to 50 mixed
  // PDF/DOCX/TXT/image files. `onUploadProgress` drives the frontend
  // progress bar for bigger batches (see Composer.js).
  pdf: (id, files, text, model, onUploadProgress) => {
    const fd = new FormData();
    const list = Array.isArray(files) ? files.filter(Boolean) : (files ? [files] : []);
    for (const f of list) {
      const isImage = f.type && f.type.startsWith('image/');
      fd.append(isImage ? 'images' : 'documents', f);
    }
    fd.append('text', text || '');
    fd.append('model', model || 'gemini-2.5-pro');
    return api.post(`/conversations/${id}/pdf`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
      onUploadProgress,
    });
  },
  imageGen: (id, prompt, provider) => api.post(`/conversations/${id}/image`, { prompt, provider }),
  analyze: (id, { text, model, participants, relationship, userRole, extraContext, feelings, heard, images }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (participants && Array.isArray(participants) && participants.length > 0) {
      fd.append('participants_json', JSON.stringify(participants));
    }
    if (relationship) fd.append('relationship', relationship);
    if (userRole) fd.append('user_role', userRole);
    if (extraContext) fd.append('extra_context', extraContext);
    if (feelings) fd.append('feelings', feelings);
    if (heard) fd.append('heard', heard);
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
  journal: (id, { text, file, files, pdf, model }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    const imgs = Array.isArray(files) ? files.filter(Boolean) : (file ? [file] : []);
    for (const f of imgs) fd.append('images', f);
    if (pdf) fd.append('pdf', pdf);
    return api.post(`/conversations/${id}/journal`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
  },
  story: (id, { text, file, files, genre, model, sceneCastIds }) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('genre', genre || 'fiction');
    fd.append('model', model || 'gpt-5.1');
    if (Array.isArray(sceneCastIds) && sceneCastIds.length > 0) {
      fd.append('scene_cast', sceneCastIds.join(','));
    }
    const imgs = Array.isArray(files) ? files.filter(Boolean) : (file ? [file] : []);
    for (const f of imgs) fd.append('images', f);
    return api.post(`/conversations/${id}/story`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
  },
  ad: (id, { text, file, files, model, brand, product, audience, format_hint, tone } = {}) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (brand)       fd.append('brand', brand);
    if (product)     fd.append('product', product);
    if (audience)    fd.append('audience', audience);
    if (format_hint) fd.append('format_hint', format_hint);
    if (tone)        fd.append('tone', tone);
    const imgs = Array.isArray(files) ? files.filter(Boolean) : (file ? [file] : []);
    for (const f of imgs) fd.append('images', f);
    return api.post(`/conversations/${id}/ad`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
  },
  musicVideo: (id, { text, file, files, model, song_title, artist, genre, bpm, lyrics, mood } = {}) => {
    const fd = new FormData();
    fd.append('text', text || '');
    fd.append('model', model || 'gpt-5.1');
    if (song_title) fd.append('song_title', song_title);
    if (artist)     fd.append('artist', artist);
    if (genre)      fd.append('genre', genre);
    if (bpm)        fd.append('bpm', bpm);
    if (lyrics)     fd.append('lyrics', lyrics);
    if (mood)       fd.append('mood', mood);
    const imgs = Array.isArray(files) ? files.filter(Boolean) : (file ? [file] : []);
    for (const f of imgs) fd.append('images', f);
    return api.post(`/conversations/${id}/music_video`, fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 180000 });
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

export const SnapshotAPI = {
  // One-shot shareable link for standalone studio content (Star Chart,
  // Spirit Quiz, Self Improvement reports) that isn't backed by a saved
  // conversation. Creating one immediately mints a public link.
  create: (title, content, source) => api.post('/snapshots', { title, content, source }),
  revoke: (id) => api.delete(`/snapshots/${id}`),
  getPublic: (token) => axios.get(`${API_BASE}/snapshots/public/${token}`, { timeout: 30000 }),
};

export const LiveAnalysisAPI = {
  // Rolling-transcript-in, "what was said / pattern / suggestion" out.
  turn: (transcript) => api.post('/analysis/live-turn', { transcript }, { timeout: 60000 }),
};

export const TarotAPI = {
  learn: () => axios.get(`${API_BASE}/tarot/learn`, { timeout: 20000 }),
  draw: (spreadId, allowReversed = true) =>
    api.post('/tarot/draw', { spread_id: spreadId, allow_reversed: allowReversed }),
  drawCustom: (count, positions, allowReversed = true) =>
    api.post('/tarot/draw_custom', {
      count,
      positions,
      allow_reversed: allowReversed,
    }),
  read: (convId, body) => api.post(`/conversations/${convId}/tarot`, body, { timeout: 180000 }),
};

export const MemoryAPI = {
  list: () => api.get('/memory'),
  add: (category, content) => api.post('/memory', { category, content }),
  update: (id, content) => api.patch(`/memory/${id}`, { content }),
  remove: (id) => api.delete(`/memory/${id}`),
  clearAll: () => api.delete('/memory'),
};

export const CheckinsAPI = {
  list: () => api.get('/checkins'),
  add: (content) => api.post('/checkins', { content }),
  setStatus: (id, status) => api.patch(`/checkins/${id}`, { status }),
  remove: (id) => api.delete(`/checkins/${id}`),
};

// Patterns are the AI's own honest, observed read on recurring behavior —
// deliberately READ-ONLY here. No setStatus/remove: letting a user edit or
// delete a pattern would let them curate their own narrative back to the
// AI, defeating the point of having it. See memory_service.py for why.
export const PatternsAPI = {
  list: () => api.get('/patterns'),
};

export const GoalsAPI = {
  list: () => api.get('/goals'),
  add: (title, description) => api.post('/goals', { title, description }),
  setStatus: (id, status) => api.patch(`/goals/${id}`, { status }),
  addProgress: (id, note) => api.post(`/goals/${id}/progress`, { note }),
  addObstacle: (id, obstacle) => api.post(`/goals/${id}/obstacle`, { obstacle }),
  remove: (id) => api.delete(`/goals/${id}`),
};

export const FaceAnalysisAPI = {
  catalogue: () => axios.get(`${API_BASE}/face-analysis/catalogue`, { timeout: 20000 }),
  // images: {front, smile?, left?, right?, down?} — base64 data URLs, sent only once, never stored.
  deepInterpret: (images) => api.post('/face-analysis/deep-interpret', { images }, { timeout: 180000 }),
  get: () => api.get('/face-analysis/profile'),
  remove: () => api.delete('/face-analysis/profile'),
  removePhoto: () => api.delete('/face-analysis/photo'),
  makeupGuide: () => api.post('/face-analysis/makeup-guide', {}, { timeout: 60000 }),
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

// ----- Subject Chat ("ask about this") — context-aware chat bar embedded on
// subject-specific pages (a Person's profile, a Self-Improvement report) -----
export const SubjectChatAPI = {
  send: (body) => api.post('/subject-chat', body, { timeout: 180000 }),
};

export const TemplatesAPI = {
  list: () => api.get('/analyze-templates'),
  create: (payload) => api.post('/analyze-templates', payload),
  remove: (id) => api.delete(`/analyze-templates/${id}`),
};

export const AudioAPI = {
  // saveMemo=false is used for short live-dictation chunks (composer mic
  // button) so the "saved voice memos" list isn't spammed with fragments —
  // the transcribed words already land straight in the composer text.
  transcribe: (file, language = 'auto', onProgress, saveMemo = true) => {
    const fd = new FormData();
    fd.append('audio', file);
    fd.append('language', language || 'auto');
    fd.append('save_memo', saveMemo ? 'true' : 'false');
    return api.post('/transcribe', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 300000,
      onUploadProgress: onProgress,
    });
  },
};

// Voice Mode (3D Companion Presence Layer) — real AI voice-out via OpenAI
// TTS (tts-1). Pairs with AudioAPI.transcribe above for voice-in.
export const VoiceAPI = {
  speak: (text, voice) =>
    api.post('/voice/speak', { text, voice }, { responseType: 'blob', timeout: 60000 }),
};

// ----- Saved Voice Memos (auto-backup of every dictation transcript) -----
export const VoiceMemosAPI = {
  list: () => api.get('/voice-memos'),
  remove: (id) => api.delete(`/voice-memos/${id}`),
};

// ----- Public settings (no auth) -----
export const SettingsAPI = {
  get: () => axios.get(`${API_BASE}/settings`, { timeout: 15000 }),
};

// ----- Subscriptions (Stripe) -----
export const SubscriptionAPI = {
  me:        () => api.get('/subscription/me'),
  checkout:  (origin_url) => api.post('/payments/checkout', { origin_url, lookup_key: 'bm_pro_monthly' }),
  status:    (session_id) => api.get(`/payments/status/${session_id}`),
  portal:    (return_url) => api.post('/subscription/portal', { return_url }),
  cancel:    () => api.post('/subscription/cancel'),
  resume:    () => api.post('/subscription/resume'),
  referral:  () => api.get('/referral/me'),
};

// ----- Pets (Animal Kingdom: Save My Pets + vaccinations) -----
export const PetsAPI = {
  list:   ()        => api.get('/pets'),
  create: (body)    => api.post('/pets', body),
  update: (id, body) => api.put(`/pets/${id}`, body),
  remove: (id)      => api.delete(`/pets/${id}`),
  reminders: (days = 30) => api.get('/pets/reminders', { params: { days } }),
};

// ----- Skin profile (Skin Studio persistence) -----
export const SkinAPI = {
  get:    () => api.get('/skin/profile'),
  put:    (body) => api.put('/skin/profile', body),
  remove: () => api.delete('/skin/profile'),
  products: {
    list:   () => api.get('/skin/products'),
    add:    (body) => api.post('/skin/products', body),
    remove: (id) => api.delete(`/skin/products/${id}`),
  },
  routine: {
    get: () => api.get('/skin/routine'),
    put: (body) => api.put('/skin/routine', body),
  },
  dayPlan: {
    get: () => api.get('/skin/day-plan'),
    build: (force = false) => api.post('/skin/day-plan', { force }, { timeout: 60000 }),
  },
};

// ----- Saved custom tarot spreads (cloud-synced) -----
export const SpreadsAPI = {
  list:   () => api.get('/tarot/spreads'),
  save:   (body) => api.post('/tarot/spreads', body),
  remove: (id) => api.delete(`/tarot/spreads/${id}`),
};

// ----- Admin (cookie-only auth via withCredentials) -----
const adminApi = axios.create({ baseURL: API_BASE, timeout: 30000, withCredentials: true });

export const AdminAPI = {
  login: (username, password) => adminApi.post('/admin/login', { username, password }),
  logout: () => adminApi.post('/admin/logout'),
  me: () => adminApi.get('/admin/me'),
  getSettings: () => adminApi.get('/admin/settings'),
  saveSettings: (payload) => adminApi.put('/admin/settings', payload),
  changePassword: (current_password, new_password, new_username) =>
    adminApi.post('/admin/change-password', { current_password, new_password, new_username: new_username || null }),
  // Billing / earnings
  earnings: () => adminApi.get('/admin/billing/earnings'),
  promoCodes: () => adminApi.get('/admin/billing/promo-codes'),
  createPromoCode: (body) => adminApi.post('/admin/billing/promo-codes', body),
  togglePromoCode: (id, active) => adminApi.post(`/admin/billing/promo-codes/${id}/toggle`, { active }),
  // User lookup + password reset (no old password required — admin sets it directly, or triggers the email flow)
  lookupUser: (email) => adminApi.get('/admin/users/lookup', { params: { email } }),
  resetUserPassword: (userId, new_password) => adminApi.post(`/admin/users/${userId}/reset-password`, { new_password }),
  sendUserResetEmail: (userId) => adminApi.post(`/admin/users/${userId}/send-reset-email`),
};

// ----- Self Improvement Studio -----
export const SelfImprovementAPI = {
  status:        () => api.get('/selfimprovement/status'),
  overview:      (force = false) => api.post('/selfimprovement/overview', { force }),
  redFlags:      (force = false) => api.post('/selfimprovement/redflags', { force }),
  daily:         () => api.get('/selfimprovement/daily'),
  dailyRefresh:  () => api.post('/selfimprovement/daily'),
  better:        (role, force = false) => api.post('/selfimprovement/better', { role, force }),
  betterHistory: () => api.get('/selfimprovement/better/history'),
  career:        (force = false) => api.post('/selfimprovement/career', { force }),
  careerItems:   () => api.get('/selfimprovement/career/items'),
  careerItemUpdate: (itemId, done) => api.patch(`/selfimprovement/career/items/${itemId}`, { done }),
  timeline:      () => api.get('/selfimprovement/timeline'),
  noSugarcoat:   (force = false) => api.post('/selfimprovement/no-sugarcoat', { force }),
  saveActionPlan:   (content, title, source, due_date) => api.post('/selfimprovement/action-plans', { content, title, source, due_date }),
  listActionPlans:  () => api.get('/selfimprovement/action-plans'),
  updateActionPlan: (id, body) => api.patch(`/selfimprovement/action-plans/${id}`, body),
  deleteActionPlan: (id) => api.delete(`/selfimprovement/action-plans/${id}`),
};

// ----- Getting to Know You — compile docs/photos/notes about a person -----
export const GTKYAPI = {
  list:   () => api.get('/gtky/profiles'),
  create: (subject_name, relationship) => api.post('/gtky/profiles', { subject_name, relationship }),
  get:    (id) => api.get(`/gtky/profiles/${id}`),
  update: (id, body) => api.patch(`/gtky/profiles/${id}`, body),
  remove: (id) => api.delete(`/gtky/profiles/${id}`),
  addEntry: (id, formData) => api.post(`/gtky/profiles/${id}/entries`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000,
  }),
  removeEntry: (id, entryId) => api.delete(`/gtky/profiles/${id}/entries/${entryId}`),
  synthesize:  (id) => api.post(`/gtky/profiles/${id}/synthesize`, {}, { timeout: 120000 }),
};

// ----- Credits (lightweight currency for one-off premium tools) -----
export const CreditsAPI = {
  me: () => api.get('/credits/me'),
  spend: (amount, reason) => api.post('/credits/spend', { amount, reason }),
};

export const UsageAPI = {
  today: () => api.get('/usage/today'),
};

export const HistoryQueryAPI = {
  ask: (query, { scope = 'all', person = null, theme = null, presentation = null } = {}) =>
    api.post('/memory/query', { query, scope, person, theme, presentation }),
};

// ----- Reminders & Schedule Studio -----
export const ScheduleAPI = {
  list:   () => api.get('/schedule/items'),
  create: (payload) => api.post('/schedule/items', payload),
  update: (id, payload) => api.patch(`/schedule/items/${id}`, payload),
  remove: (id) => api.delete(`/schedule/items/${id}`),
  skipOccurrence: (id, occurrence_date) => api.post(`/schedule/items/${id}/skip`, { occurrence_date }),
  setTimezone: (timezone) => api.post('/schedule/timezone', { timezone }),
  vapidPublicKey: () => api.get('/push/vapid-public-key'),
  pushSubscribe: (payload) => api.post('/push/subscribe', payload),
  pushUnsubscribe: (payload) => api.post('/push/unsubscribe', payload),
  pushTest: () => api.post('/push/test'),
};

export const WorkshopAPI = {
  parts: (payload) => api.post('/workshop/parts', payload, { timeout: 60000 }),
  job: (jobId) => api.get(`/workshop/jobs/${jobId}`),
  get: (id) => api.get(`/workshop/builds/${id}`),
  list: () => api.get('/workshop/builds'),
  updatePart: (id, partId, payload) => api.patch(`/workshop/builds/${id}/parts/${partId}`, payload, { timeout: 60000 }),
  fix: (id) => api.post(`/workshop/builds/${id}/fix`),
  preview: (id, payload) => api.post(`/workshop/builds/${id}/preview`, payload),
  apply: (id, payload) => api.post(`/workshop/builds/${id}/apply`, payload),
  setWalls: (id, walls) => api.put(`/workshop/builds/${id}/walls`, { walls }),
  lumber: () => api.get('/workshop/lumber'),
  saveLumber: (items) => api.put('/workshop/lumber', { items }),
  share: (id) => api.post(`/workshop/builds/${id}/share`),
  unshare: (id) => api.delete(`/workshop/builds/${id}/share`),
  shared: (token) => api.get(`/workshop/shared/${token}`),
};

// Starts a Workshop request; if it became a background job, polls until the build is ready.
export async function runWorkshopJob(request, onStage) {
  const { data } = await request;
  if (!data?.job_id) return data;
  for (;;) {
    await new Promise((r) => setTimeout(r, 2500));
    const { data: job } = await WorkshopAPI.job(data.job_id);
    if (job.status === 'done') return job.build;
    if (job.status === 'error') throw new Error(job.error || 'Something went wrong. Please try again.');
    onStage?.(job.stage);
  }
}
