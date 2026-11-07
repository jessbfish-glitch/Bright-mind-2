import { createContext, useContext, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { moodStore, MOOD_META } from '@/lib/moodEngine';
import { usePrefs } from '@/contexts/PrefsContext';

const MoodContext = createContext(null);

export const MoodProvider = ({ children }) => {
  const [mood, setMood] = useState(() => moodStore.getState().mood);
  const [intensity, setIntensity] = useState(() => moodStore.getState().intensity);
  const [reducedMotion, setReducedMotionState] = useState(() => {
    const saved = localStorage.getItem('bm_mood_reduced_motion');
    if (saved != null) return saved === '1';
    return typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  });
  // PrefsProvider always wraps MoodProvider in App.js. The hook must be called
  // unconditionally (rules-of-hooks) — a try/catch around it fails the CI build.
  const { theme } = usePrefs();

  useEffect(() => {
    moodStore.setReducedMotion(reducedMotion);
    localStorage.setItem('bm_mood_reduced_motion', reducedMotion ? '1' : '0');
    document.documentElement.classList.toggle('bm-reduced-motion', reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    moodStore.init();
    const unsub = moodStore.subscribe((s) => {
      setMood(s.mood);
      setIntensity(s.intensity);
    });
    return unsub;
  }, []);

  // Re-paint whenever light/dark mode flips — the underlying HSL ramps
  // differ per mode, so the same mood/intensity needs re-blending.
  useEffect(() => {
    moodStore.repaint();
  }, [theme]);

  const meta = MOOD_META[mood] || MOOD_META.neutral;

  return (
    <MoodContext.Provider value={{
      mood, intensity, meta,
      reducedMotion, setReducedMotion: setReducedMotionState,
      reportMood: moodStore.reportMood,
    }}>
      <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </MoodContext.Provider>
  );
};

export const useMood = () => {
  const ctx = useContext(MoodContext);
  if (!ctx) throw new Error('useMood must be used within MoodProvider');
  return ctx;
};
