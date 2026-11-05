/**
 * useCompanionAlert — the companion's fifth visible state, "something
 * worth pausing on". Trigger: the already-existing Mood Engine signal
 * (see lib/moodEngine.js), which classifies every assistant reply as
 * mood+intensity. When a reply lands in the 'tense' lane at real
 * intensity, we treat that as the simple, already-available signal the
 * product brief asks for — no new analysis system. The visual state is
 * transient: it holds for a few seconds, giving the companion a calmer,
 * warmer, more deliberate presence, then settles back to normal.
 */
import { useEffect, useRef, useState } from 'react';
import { moodStore } from '@/lib/moodEngine';

const ALERT_INTENSITY = 0.72;
const ALERT_HOLD_MS = 7000;

export function useCompanionAlert() {
  const [alert, setAlert] = useState(false);
  const timeoutRef = useRef(null);
  const lastMoodRef = useRef(moodStore.getState().mood);

  useEffect(() => {
    const unsub = moodStore.subscribe((s) => {
      const justTurnedTense = s.mood === 'tense' && s.intensity >= ALERT_INTENSITY && lastMoodRef.current !== 'tense';
      lastMoodRef.current = s.mood;
      if (justTurnedTense) {
        setAlert(true);
        clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setAlert(false), ALERT_HOLD_MS);
      }
    });
    return () => { unsub(); clearTimeout(timeoutRef.current); };
  }, []);

  return alert;
}

export default useCompanionAlert;
