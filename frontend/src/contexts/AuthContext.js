import { createContext, useContext, useEffect, useState } from 'react';
import { AuthAPI } from '@/lib/api';

const AuthContext = createContext(null);

/**
 * Auth strategy after Phase 18.1:
 *   - The auth token is stored ONLY in an httpOnly cookie (set by the backend).
 *   - We keep a non-sensitive copy of the user profile (id, email, name) in
 *     localStorage under `bm_user` purely as a UX hint so the sidebar doesn't
 *     flash empty during the initial /auth/me round-trip.
 *   - On mount we always call /auth/me, which transparently uses the cookie.
 *   - On 401, AuthAPI.me throws → we clear cached user and the response
 *     interceptor in api.js redirects to /auth.
 *
 * Legacy: if the user has a stale `bm_token` from a pre-migration session, the
 * api.js request interceptor will replay it as a Bearer header once; the next
 * successful login replaces it with a cookie and we drop the legacy token.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bm_user') || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  // Always validate the session on mount via the cookie (or legacy bearer).
  useEffect(() => {
    AuthAPI.me()
      .then((r) => {
        setUser(r.data);
        try { localStorage.setItem('bm_user', JSON.stringify(r.data)); } catch {} // eslint-disable-line no-empty
        // Migration: drop any old localStorage token now that the cookie works.
        try { localStorage.removeItem('bm_token'); } catch {} // eslint-disable-line no-empty
      })
      .catch(() => {
        // Not signed in (or session expired). Clear any stale cache.
        try { localStorage.removeItem('bm_user'); } catch {} // eslint-disable-line no-empty
        try { localStorage.removeItem('bm_token'); } catch {} // eslint-disable-line no-empty
        setUser(null);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await AuthAPI.login(email, password);
      // Cookie is already set server-side via Set-Cookie. We only cache the
      // public profile fields client-side (no token!).
      try { localStorage.setItem('bm_user', JSON.stringify(data.user)); } catch {} // eslint-disable-line no-empty
      try { localStorage.removeItem('bm_token'); } catch {} // eslint-disable-line no-empty
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const signup = async (email, password, name) => {
    setLoading(true);
    try {
      const { data } = await AuthAPI.signup(email, password, name);
      try { localStorage.setItem('bm_user', JSON.stringify(data.user)); } catch {} // eslint-disable-line no-empty
      try { localStorage.removeItem('bm_token'); } catch {} // eslint-disable-line no-empty
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const logout = async () => {
    try { await AuthAPI.logout(); } catch {} // eslint-disable-line no-empty
    try { localStorage.removeItem('bm_user'); } catch {} // eslint-disable-line no-empty
    try { localStorage.removeItem('bm_token'); } catch {} // eslint-disable-line no-empty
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
