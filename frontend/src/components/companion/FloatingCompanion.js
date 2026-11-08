/**
 * FloatingCompanion — the living companion overlay. Always visible, never
 * pinned to a fixed spot: it drifts gently around the screen's open edges
 * on its own, reacts to everyday activity (typing — goes "curious" and
 * leans in for a closer look, mouse movement, switching studios), and
 * leans toward the single most relevant action on screen now and then — a
 * first, light-touch step toward real guidance.
 *
 * Mounted on a global parent layer (see CompanionLayer) so it never
 * remounts/resets on route changes. Tapping it opens the full-screen
 * Presence Layer. Dragging/clicking it directly warps its surface
 * (handled inside CompanionScene's mesh pointer handlers) — unaffected by
 * roaming position, since that's local to the 3D canvas.
 *
 * Three intensity modes (see PrefsContext `companionIntensity`):
 *   fully  — full roam range, full reaction strength
 *   medium — same behaviors, smaller range + gentler reactions
 *   off    — a static corner symbol; no roaming/ambient reactions, but
 *            tapping it still opens the full Presence Layer
 */
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useMood } from '@/contexts/MoodContext';
import { usePrefs } from '@/contexts/PrefsContext';
import { getMoodColorHex } from '@/lib/moodEngine';
import { useDeviceTier } from '@/hooks/useDeviceTier';

// 3D engine loads only after first paint — keeps the initial page light.
const CompanionCanvas = lazy(() => import('@/components/companion/CompanionScene'));
const TIP_KEY = 'bm_companion_tip_seen';
import { useCompanionAlert } from '@/hooks/useCompanionAlert';
import { useHoldToTalk } from '@/hooks/useHoldToTalk';

const SIZE = 150; // tap/hold target
const VISUAL = 'clamp(220px, 60vw, 440px)'; // particle cloud — smaller on phones, dissolves past its edges
const IS_PHONE = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches;
const REST = { x: 0.5, y: 0.42 }; // resting: faded, dim, centred in the background — never parked in a corner
const REST_AFTER_MS = 7000;
const INTERACTIVE = 'button, a, input, textarea, select, label, summary, [role="button"], [role="tab"], [role="link"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [contenteditable="true"]';

// Open-area waypoints while active — mid/upper side margins, away from the
// bottom composer/send area so it never sits on controls.
const POINTS_FULL = [
  { x: 0.90, y: 0.18 }, { x: 0.92, y: 0.42 }, { x: 0.10, y: 0.22 },
  { x: 0.08, y: 0.46 }, { x: 0.72, y: 0.24 }, { x: 0.30, y: 0.26 },
];
const POINTS_MEDIUM = [
  { x: 0.91, y: 0.22 }, { x: 0.92, y: 0.44 }, { x: 0.09, y: 0.30 },
];
const POINTS_UPPER = [{ x: 0.88, y: 0.2 }, { x: 0.12, y: 0.2 }, { x: 0.5, y: 0.2 }];

// Is any clickable control (outside the companion) under these points?
function overlapsControls(node, rect) {
  const pts = [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]];
  for (const [fx, fy] of pts) {
    const x = rect.left + rect.width * fx, y = rect.top + rect.height * fy;
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) continue;
    const under = document.elementsFromPoint(x, y).find((el) => !node.contains(el));
    if (under && under.closest(INTERACTIVE)) return true;
  }
  return false;
}

const GUIDANCE_SELECTORS = [
  '[data-testid="presence-omni-send-button"]',
  '[data-testid$="-send-button"]',
  '.bm-gold-shimmer-bg',
  'button[type="submit"]:not(:disabled)',
];

function findGuidanceTarget() {
  if (typeof document === 'undefined') return null;
  for (const sel of GUIDANCE_SELECTORS) {
    let el;
    try { el = document.querySelector(sel); } catch { continue; }
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
    const x = Math.min(0.94, Math.max(0.08, (rect.right + 70) / window.innerWidth));
    const y = Math.min(0.88, Math.max(0.12, (rect.top - 30) / window.innerHeight));
    return { x, y };
  }
  return null;
}

const POINTS_MOBILE = [{ x: 0.8, y: 0.18 }, { x: 0.78, y: 0.34 }, { x: 0.82, y: 0.5 }];

function pickPoint(intensity) {
  const points = window.innerWidth < 768 ? POINTS_MOBILE : intensity === 'medium' ? POINTS_MEDIUM : POINTS_FULL;
  const guidanceChance = intensity === 'medium' ? 0.15 : 0.32;
  if (Math.random() < guidanceChance) {
    const g = findGuidanceTarget();
    if (g) return g;
  }
  return points[Math.floor(Math.random() * points.length)];
}

function pickAwayFrom(clientX, clientY, intensity) {
  const points = intensity === 'medium' ? POINTS_MEDIUM : POINTS_FULL;
  const cx = clientX / window.innerWidth, cy = clientY / window.innerHeight;
  let best = points[0], bestDist = -1;
  for (const p of points) {
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d > bestDist) { bestDist = d; best = p; }
  }
  return best;
}

export function FloatingCompanion({ onOpen, hidden, studioColorHex, pathname, voice }) {
  const { mood, reducedMotion } = useMood();
  const { companionIntensity } = usePrefs();
  const alert = useCompanionAlert();
  const moodColorHex = getMoodColorHex(mood);
  const hold = useHoldToTalk(voice);
  const { lowPower } = useDeviceTier();
  const [showTip, setShowTip] = useState(() => !localStorage.getItem(TIP_KEY));
  useEffect(() => {
    if (!showTip) return undefined;
    const id = setTimeout(() => { setShowTip(false); localStorage.setItem(TIP_KEY, '1'); }, 9000);
    return () => clearTimeout(id);
  }, [showTip]);
  const dismissTip = () => { setShowTip(false); localStorage.setItem(TIP_KEY, '1'); };
  const engaged = hold.holding || voice.companionState !== 'idle';
  const engagedRef = useRef(false);
  engagedRef.current = engaged;
  useEffect(() => {
    if (!voice.pttReplyText || voice.companionState !== 'idle') return undefined;
    const id = setTimeout(voice.clearPttReply, 20000);
    return () => clearTimeout(id);
  }, [voice.pttReplyText, voice.companionState, voice.clearPttReply]);

  const [target, setTarget] = useState(REST);
  const [isTyping, setIsTyping] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [pokeKey, setPokeKey] = useState(0);
  const [resting, setResting] = useState(true);
  const [tapEnabled, setTapEnabled] = useState(true);
  const [scrolling, setScrolling] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const scrollTimer = useRef(null);

  // While anyone scrolls/swipes, the companion sinks behind the page layers and ignores touches.
  useEffect(() => {
    const onScroll = () => {
      setScrolling(true);
      clearTimeout(scrollTimer.current);
      scrollTimer.current = setTimeout(() => setScrolling(false), 1200);
    };
    const opts = { passive: true, capture: true };
    window.addEventListener('scroll', onScroll, opts);
    window.addEventListener('wheel', onScroll, opts);
    window.addEventListener('touchmove', onScroll, opts);
    return () => {
      clearTimeout(scrollTimer.current);
      window.removeEventListener('scroll', onScroll, opts);
      window.removeEventListener('wheel', onScroll, opts);
      window.removeEventListener('touchmove', onScroll, opts);
    };
  }, []);
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const typingTimer = useRef(null);
  const restTimer = useRef(null);
  const lastNudgeTs = useRef(0);
  const mountedPath = useRef(pathname);

  const roamingOn = companionIntensity !== 'off' && !reducedMotion;
  const active = engaged || isTyping || !!alert || pulse || !!voice.pttReplyText || showTip;

  // Wakes on activity; drifts back to a dim centre rest after a quiet spell.
  useEffect(() => {
    clearTimeout(restTimer.current);
    if (active) {
      setResting(false);
      setTarget((t) => (t === REST && roamingOn ? pickPoint(companionIntensity) : t));
      return undefined;
    }
    restTimer.current = setTimeout(() => { setResting(true); setTarget(REST); }, REST_AFTER_MS);
    return () => clearTimeout(restTimer.current);
  }, [active]);

  // Only accept taps where no app control sits underneath — never block buttons.
  useEffect(() => {
    const id = setInterval(() => {
      const node = wrapRef.current, btn = btnRef.current;
      if (!node || !btn) return;
      setModalOpen(!!document.querySelector('[role="dialog"]:not([data-testid="presence-layer"]), [role="alertdialog"], [data-testid="studio-quick-menu-overlay"]'));
      setTapEnabled(!overlapsControls(node, btn.getBoundingClientRect()));
    }, 700);
    return () => clearInterval(id);
  }, []);

  // A swipe that starts on the companion scrolls whatever is underneath it.
  const swipe = useRef(null);
  const findScroller = (x, y) => {
    const node = wrapRef.current;
    const under = document.elementsFromPoint(x, y).find((el) => !node?.contains(el));
    for (let el = under; el && el !== document.body; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)) return el;
    }
    return document.scrollingElement;
  };
  const onTouchStart = (e) => {
    const t = e.touches[0];
    swipe.current = { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, el: findScroller(t.clientX, t.clientY), moved: false };
  };
  const onTouchMove = (e) => {
    const s = swipe.current, t = e.touches[0];
    if (!s || hold.holding) return;
    if (!s.moved && Math.hypot(t.clientX - s.sx, t.clientY - s.sy) > 8) {
      s.moved = true;
      hold.handlers.onPointerCancel();
    }
    if (s.moved && s.el) s.el.scrollBy(s.x - t.clientX, s.y - t.clientY);
    s.x = t.clientX; s.y = t.clientY;
  };
  useEffect(() => {
    if (!roamingOn || resting) return undefined;
    const interval = companionIntensity === 'medium' ? 9000 : 6200;
    const id = setInterval(() => {
      if (isTyping || engagedRef.current) return;
      setTarget(pickPoint(companionIntensity));
    }, interval);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companionIntensity, roamingOn, isTyping, resting]);

  // Reacts to switching studios — a small drift + pulse so it feels tuned
  // in to navigation, not only to typed/spoken conversation.
  useEffect(() => {
    if (mountedPath.current === pathname) return;
    mountedPath.current = pathname;
    if (!roamingOn) return;
    setTarget(pickPoint(companionIntensity));
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Reacts to typing — keeps itself small, calm, and out of the way while
  // the user is actively typing into any field.
  useEffect(() => {
    if (!roamingOn) return undefined;
    const onKeydown = () => {
      const el = document.activeElement;
      const typingField = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (!typingField) return;
      setIsTyping(true);
      setTarget(POINTS_UPPER[Math.floor(Math.random() * POINTS_UPPER.length)]);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setIsTyping(false), 1800);
    };
    window.addEventListener('keydown', onKeydown);
    return () => { window.removeEventListener('keydown', onKeydown); clearTimeout(typingTimer.current); };
  }, [roamingOn]);

  // Reacts to mouse movement — notices when the cursor gets close and
  // drifts a little, so it reads as tuned-in rather than decorative.
  useEffect(() => {
    if (!roamingOn) return undefined;
    const onMove = (e) => {
      if (isTyping || engagedRef.current) return;
      const node = wrapRef.current;
      if (!node || node.dataset.resting === 'true') return;
      const now = performance.now();
      if (now - lastNudgeTs.current < 1400) return;
      const rect = node.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const threshold = companionIntensity === 'medium' ? 90 : 160;
      if (dist < threshold) {
        lastNudgeTs.current = now;
        setTarget(pickAwayFrom(e.clientX, e.clientY, companionIntensity));
      }
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [companionIntensity, roamingOn, isTyping]);

  if (hidden) return null;

  // Off mode — a quiet, static corner symbol. No roaming/ambient
  // reactions, but tapping it still opens the full Presence Layer.
  if (companionIntensity === 'off') {
    return (
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open your BrightMind companion"
        data-testid="floating-companion-button"
        className="fixed z-[120] h-14 w-14 rounded-full border border-[rgba(20,26,42,0.10)] bg-white/70 backdrop-blur-[14px] shadow-[0_10px_30px_rgba(20,26,42,0.16)] flex items-center justify-center hover:bg-white/90 hover:scale-[1.05] active:scale-[0.95] transition-transform duration-200"
        style={{
          right: 'max(16px, env(safe-area-inset-right))',
          bottom: 'max(16px, env(safe-area-inset-bottom))',
        }}
      >
        <Sparkles className="h-5 w-5" style={{ color: studioColorHex || moodColorHex }} />
      </button>
    );
  }

  const glowHex = alert ? '#D97706' : (studioColorHex || moodColorHex);
  const scale = resting ? 1.15 : isTyping ? 0.88 : (pulse || hold.holding ? 1.1 : 1);
  const state = voice.companionState !== 'idle'
    ? voice.companionState
    : (isTyping ? 'curious' : (alert ? 'concerned' : 'idle'));
  const caption = (hold.holding || (voice.companionState === 'user_speaking' && !voice.voiceActive)) ? 'Listening\u2026 let go to send'
    : voice.companionState === 'ai_thinking' ? 'Thinking\u2026'
    : voice.companionState === 'ai_responding' ? 'Speaking\u2026' : '';

  return (
    <div
      ref={wrapRef}
      data-resting={resting ? 'true' : 'false'}
      data-testid="floating-companion"
      data-scrolling={scrolling ? 'true' : 'false'}
      className="fixed pointer-events-none"
      style={{
        zIndex: (scrolling || modalOpen) && !hold.holding ? -1 : 120,
        left: `${target.x * 100}vw`,
        top: `${target.y * 100}vh`,
        width: SIZE, height: SIZE,
        transform: `translate(-50%, -50%) scale(${scrolling ? scale * 0.9 : scale})`,
        opacity: (scrolling || modalOpen) && !hold.holding ? 0.18 : resting ? 0.14 : (isTyping ? 0.85 : 1),
        transition: reducedMotion
          ? 'opacity 0.3s ease'
          : 'left 3.4s cubic-bezier(0.22,0.61,0.36,1), top 3.4s cubic-bezier(0.22,0.61,0.36,1), transform 0.6s cubic-bezier(0.34,1.56,0.64,1), opacity 1.6s ease',
      }}
    >
      {/* Luminous "energy cloud" halo — soft blurred glow breathing behind
          the entity; ambient scene light, not the creature's own material. */}
      <Suspense fallback={null}>
      <CompanionCanvas
        idle={resting}
        lowPower={lowPower || IS_PHONE}
        state={state}
        volume={voice.volume}
        moodColorHex={moodColorHex}
        studioColorHex={studioColorHex || moodColorHex}
        reducedMotion={reducedMotion}
        interactive={false}
        pokeKey={pokeKey}
        size={VISUAL}
        style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}
        testId="floating-companion-canvas"
      />
      </Suspense>
      <button
        type="button"
        onClick={hold.wrapClick(onOpen)}
        {...hold.handlers}
        onPointerDown={(e) => { setPokeKey((n) => n + 1); hold.handlers.onPointerDown(e); }}
        aria-label="Open your BrightMind companion, or press and hold to talk"
        title="Tap to open · hold to talk"
        data-testid="floating-companion-button"
        className={`relative bm-magnetic ${(tapEnabled && !scrolling) || hold.holding ? 'pointer-events-auto' : 'pointer-events-none'} rounded-full bg-transparent cursor-grab active:cursor-grabbing select-none`}
        ref={btnRef}
        data-tap-enabled={tapEnabled && !scrolling ? 'true' : 'false'}
        style={{ width: SIZE, height: SIZE, WebkitTouchCallout: 'none', touchAction: 'none' }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
      />
      {showTip && !modalOpen && !caption && !voice.pttReplyText && (
        <div
          role="note"
          className={`pointer-events-auto absolute ${target.y > 0.5 ? 'bottom-full mb-2' : 'top-full mt-2'} rounded-2xl p-3 pr-7 text-xs leading-relaxed text-white/90 bg-black/75 backdrop-blur-md border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.4)]`}
          style={(() => {
            const vw = window.innerWidth, w = Math.min(240, vw - 24), cx = target.x * vw;
            const left = Math.min(Math.max(cx - w / 2, 12), vw - w - 12);
            return { width: w, left: left - (cx - SIZE / 2) };
          })()}
          data-testid="floating-companion-tip"
        >
          <button type="button" onClick={dismissTip} aria-label="Dismiss tip" className="absolute top-1.5 right-2 text-white/50 hover:text-white text-sm" data-testid="floating-companion-tip-close">&times;</button>
          <strong className="block text-white mb-0.5">Hi, I'm your companion</strong>
          Tap me to open. Press and hold to talk{typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches ? ', or hold Alt (Option on Mac)' : ''}.
        </div>
      )}
      {!caption && voice.pttReplyText && (
        <div
          className={`pointer-events-auto absolute ${target.x > 0.7 ? 'right-0' : target.x < 0.3 ? 'left-0' : 'left-1/2 -translate-x-1/2'} ${target.y > 0.5 ? 'bottom-full mb-2' : 'top-full mt-2'} w-[260px] max-w-[80vw] max-h-40 overflow-y-auto rounded-2xl p-3 pr-7 text-xs leading-relaxed text-white/90 bg-black/70 backdrop-blur-md border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.4)] whitespace-pre-wrap`}
          data-testid="floating-companion-ptt-reply"
        >
          <button
            type="button"
            onClick={voice.clearPttReply}
            aria-label="Dismiss reply"
            className="absolute top-1.5 right-2 text-white/50 hover:text-white text-sm"
            data-testid="floating-companion-ptt-reply-close"
          >
            &times;
          </button>
          {voice.pttReplyText}
        </div>
      )}
      {caption && (
        <div
          className="absolute left-1/2 -translate-x-1/2 -bottom-3 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium text-white/90 bg-black/60 backdrop-blur-md border border-white/10"
          data-testid="floating-companion-ptt-caption"
        >
          {caption}
        </div>
      )}
    </div>
  );
}

export default FloatingCompanion;
