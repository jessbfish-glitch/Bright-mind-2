import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SettingsAPI } from '@/lib/api';

const DEFAULTS = {
  app_name: 'BrightMind',
  tagline: 'Luxury AI',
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
};

const Ctx = createContext({ settings: DEFAULTS, refresh: async () => {}, loading: false });

export function AppSettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { data } = await SettingsAPI.get();
      setSettings({ ...DEFAULTS, ...data, features: { ...DEFAULTS.features, ...(data?.features || {}) } });
    } catch {
      // Keep defaults on failure — app still works.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  // Apply accent overrides as CSS variables at runtime.
  useEffect(() => {
    const overrides = settings?.accent_overrides || {};
    const root = document.documentElement;
    const keys = ['pop-pink', 'pop-red', 'pop-violet', 'pop-lime', 'pop-cyan'];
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
