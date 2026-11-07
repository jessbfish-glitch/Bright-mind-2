import { useRef, useState } from 'react';

// Press-and-hold to talk; a quick tap still behaves as a normal click.
export function useHoldToTalk(voice, { delay = 320 } = {}) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(null);
  const held = useRef(false);
  const suppressClick = useRef(false);

  const begin = () => {
    if (voice.voiceActive || voice.busy) return;
    held.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      held.current = true;
      setHolding(true);
      navigator.vibrate?.(25);
      voice.pttStart();
    }, delay);
  };
  const end = () => {
    clearTimeout(timer.current);
    if (held.current) {
      held.current = false;
      suppressClick.current = true;
      setHolding(false);
      navigator.vibrate?.([15, 40, 15]);
      voice.pttEnd();
    }
  };
  const wrapClick = (fn) => (e) => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    fn?.(e);
  };

  return {
    holding,
    wrapClick,
    handlers: {
      onPointerDown: begin,
      onPointerUp: end,
      onPointerLeave: end,
      onPointerCancel: end,
      onContextMenu: (e) => e.preventDefault(),
    },
  };
}

export default useHoldToTalk;
