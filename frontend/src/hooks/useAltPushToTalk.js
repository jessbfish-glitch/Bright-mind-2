import { useEffect, useRef } from 'react';

// Desktop push-to-talk: hold Alt (Option on Mac) alone to talk, release to send.
// Pressing any other key while Alt is down (Alt+Tab, shortcuts) cancels it.
export function useAltPushToTalk(voice, enabled = true) {
  const v = useRef(voice);
  v.current = voice;

  useEffect(() => {
    if (!enabled) return undefined;
    let timer = null;
    let talking = false;
    const cancel = () => { clearTimeout(timer); timer = null; };
    const onDown = (e) => {
      if (e.key !== 'Alt') { cancel(); return; }
      if (e.repeat || talking || timer) return;
      if (v.current.voiceActive || v.current.busy) return;
      timer = setTimeout(() => {
        timer = null;
        talking = true;
        navigator.vibrate?.(25);
        v.current.pttStart();
      }, 250);
    };
    const onUp = (e) => {
      if (e.key !== 'Alt') return;
      cancel();
      if (talking) {
        e.preventDefault();
        talking = false;
        v.current.pttEnd();
      }
    };
    const onBlur = () => { cancel(); if (talking) { talking = false; v.current.pttEnd(); } };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      cancel();
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [enabled]);
}

export default useAltPushToTalk;
