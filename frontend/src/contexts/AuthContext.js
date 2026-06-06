import { createContext, useContext, useEffect, useState } from 'react';
import { AuthAPI } from '@/lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bm_user') || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('bm_token');
    if (token && !user) {
      AuthAPI.me().then((r) => {
        setUser(r.data);
        localStorage.setItem('bm_user', JSON.stringify(r.data));
      }).catch(() => {
        localStorage.removeItem('bm_token');
      });
    }
  }, []); // eslint-disable-line

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await AuthAPI.login(email, password);
      localStorage.setItem('bm_token', data.token);
      localStorage.setItem('bm_user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const signup = async (email, password, name) => {
    setLoading(true);
    try {
      const { data } = await AuthAPI.signup(email, password, name);
      localStorage.setItem('bm_token', data.token);
      localStorage.setItem('bm_user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const logout = () => {
    localStorage.removeItem('bm_token');
    localStorage.removeItem('bm_user');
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
