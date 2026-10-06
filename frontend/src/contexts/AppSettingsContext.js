import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SettingsAPI } from '@/lib/api';

const DEFAULTS = {
  app_name: 'BrightMind',
  tagline: 'Uniquely You',
  default_mode: 'chat',
  features: {
    image_gen: true,
    audio: true,
    share_links: true,
    vision: true,
    pdf: true,
    analyze: true,
    journal: true,
    story: true,
  },
  accent_overrides: {},
  admin_notice: '',
  frozen_studios: {},
};

const Ctx = createContext({ settings: DEFAULTS, refresh: async () => {}, loading: false });

export function AppSettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await SettingsAPI.get();
      setSettings({
        ...DEFAULTS,
        ...data,
        features: { ...DEFAULTS.features, ...(data?.features || {}) },
        frozen_studios: { ...DEFAULTS.frozen_studios, ...(data?.frozen_studios || {}) },
      });
    } catch (err) {
      // Keep defaults on failure — the app still works.  Log in dev so we
      // don't silently mask a broken /settings endpoint.
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[app-settings] /settings fetch failed; using defaults:', err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Apply accent overrides as CSS variables at runtime.
  useEffect(() => {
    const overrides = settings?.accent_overrides || {};
    const root = document.documentElement;
    const keys = ['pop-lime', 'pop-red', 'pop-teal'];
    keys.forEach((k) => {
      if (overrides[k]) {
        root.style.setProperty(`--${k}`, overrides[k]);
      } else {
        root.style.removeProperty(`--${k}`);
      }
    });
  }, [settings]);

  const value = useMemo(() => ({ settings, refresh, loading }), [settings, refresh, loading]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppSettings() {
  return useContext(Ctx);
}
