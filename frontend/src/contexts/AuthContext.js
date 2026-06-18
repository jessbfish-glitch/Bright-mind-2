import { createContext, useContext, useEffect, useState } from 'react';
import { AuthAPI } from '@/lib/api';

const AuthContext = createContext(null);

// Tiny logger used only for non-critical client-side errors that we
// deliberately swallow (storage write failures, JSON parse races, etc.).
// Centralizing it makes intent explicit and gives us one place to plug
// telemetry/Sentry later.
function logSwallowed(where, err) {
  if (err && process.env.NODE_ENV !== 'production') {
    console.warn(`[auth] non-fatal: ${where}`, err);
  }
}

function safeReadUser() {
  try {
    return JSON.parse(localStorage.getItem('bm_user') || 'null');
  } catch (err) {
    logSwallowed('parse bm_user', err);
    return null;
  }
}

function safeSet(key, value) {
  try { localStorage.setItem(key, value); }
  catch (err) { logSwallowed(`setItem ${key}`, err); }
}

function safeRemove(key) {
  try { localStorage.removeItem(key); }
  catch (err) { logSwallowed(`removeItem ${key}`, err); }
}

/**
 * Auth strategy after Phase 18.1:
 *   - Token lives ONLY in an httpOnly cookie set by the backend.
 *   - We keep a non-sensitive copy of the user profile (id, email, name) in
 *     localStorage under `bm_user` purely as a UX hint so the sidebar doesn't
 *     flash empty during the initial /auth/me round-trip.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => safeReadUser());
  const [loading, setLoading] = useState(false);

  // Always validate the session on mount via the cookie.
  useEffect(() => {
    AuthAPI.me()
      .then((r) => {
        setUser(r.data);
        safeSet('bm_user', JSON.stringify(r.data));
        // Migration: drop any old localStorage token now that the cookie works.
        safeRemove('bm_token');
      })
      .catch((err) => {
        // 401 is expected for guests; treat anything else as a real client log
        if (err?.response?.status && err.response.status !== 401) {
          logSwallowed('/auth/me check', err);
        }
        safeRemove('bm_user');
        safeRemove('bm_token');
        setUser(null);
      });
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await AuthAPI.login(email, password);
      safeSet('bm_user', JSON.stringify(data.user));
      safeRemove('bm_token');
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const signup = async (email, password, name) => {
    setLoading(true);
    try {
      const { data } = await AuthAPI.signup(email, password, name);
      safeSet('bm_user', JSON.stringify(data.user));
      safeRemove('bm_token');
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const logout = async () => {
    try { await AuthAPI.logout(); }
    catch (err) { logSwallowed('/auth/logout', err); }
    safeRemove('bm_user');
    safeRemove('bm_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
