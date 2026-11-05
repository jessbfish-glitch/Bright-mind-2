import { createContext, useContext, useEffect, useState } from 'react';

const PrefsContext = createContext(null);

export const PrefsProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem('bm_theme') || 'light');
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem('bm_focus') === '1');
  const [dyslexia, setDyslexia] = useState(() => localStorage.getItem('bm_dyslexia') === '1');
  const [fontSize, setFontSize] = useState(() => parseInt(localStorage.getItem('bm_fontsize') || '16', 10));
  // Companion intensity — how much the living companion roams/reacts.
  // 'fully' (default): roams + reacts to everything. 'medium': same but
  // quieter. 'off': a static corner symbol, no roaming/ambient reactions —
  // tapping it still opens the full Presence Layer in every mode.
  const [companionIntensity, setCompanionIntensity] = useState(() => {
    const saved = localStorage.getItem('bm_companion_intensity');
    return ['fully', 'medium', 'off'].includes(saved) ? saved : 'fully';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('bm_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('font-dyslexia', dyslexia);
    localStorage.setItem('bm_dyslexia', dyslexia ? '1' : '0');
  }, [dyslexia]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}px`;
    localStorage.setItem('bm_fontsize', String(fontSize));
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem('bm_focus', focusMode ? '1' : '0');
  }, [focusMode]);

  useEffect(() => {
    localStorage.setItem('bm_companion_intensity', companionIntensity);
  }, [companionIntensity]);

  return (
    <PrefsContext.Provider value={{
      theme, setTheme,
      focusMode, setFocusMode,
      dyslexia, setDyslexia,
      fontSize, setFontSize,
      companionIntensity, setCompanionIntensity,
    }}>
      {children}
    </PrefsContext.Provider>
  );
};

export const usePrefs = () => {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used within PrefsProvider');
  return ctx;
};
