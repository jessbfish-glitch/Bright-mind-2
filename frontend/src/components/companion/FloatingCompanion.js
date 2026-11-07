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
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useMood } from '@/contexts/MoodContext';
import { usePrefs } from '@/contexts/PrefsContext';
import { getMoodColorHex } from '@/lib/moodEngine';
import { CompanionCanvas } from '@/components/companion/CompanionScene';
import { useCompanionAlert } from '@/hooks/useCompanionAlert';
import { useHoldToTalk } from '@/hooks/useHoldToTalk';

const SIZE = 150; // tap/hold target
const VISUAL = 'min(440px, 92vw)'; // particle cloud, dissolves past its edges
const CORNER = { x: 0.93, y: 0.88 }; // "stay out of the way" parking spot while typing / Off mode

// Open-area waypoints, biased to screen edges/margins so the companion
// never sits on top of the main reading/working column.
const POINTS_FULL = [
  { x: 0.90, y: 0.16 }, { x: 0.93, y: 0.48 }, { x: 0.88, y: 0.80 },
  { x: 0.11, y: 0.20 }, { x: 0.09, y: 0.76 }, { x: 0.50, y: 0.90 },
  { x: 0.93, y: 0.68 },
];
const POINTS_MEDIUM = [
  { x: 0.91, y: 0.20 }, { x: 0.92, y: 0.52 }, { x: 0.89, y: 0.80 },
];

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

function pickPoint(intensity) {
  const points = intensity === 'medium' ? POINTS_MEDIUM : POINTS_FULL;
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
  const engaged = hold.holding || voice.companionState !== 'idle';
  const engagedRef = useRef(false);
  engagedRef.current = engaged;
  useEffect(() => {
    if (!voice.pttReplyText || voice.companionState !== 'idle') return undefined;
    const id = setTimeout(voice.clearPttReply, 20000);
    return () => clearTimeout(id);
  }, [voice.pttReplyText, voice.companionState, voice.clearPttReply]);

  const [target, setTarget] = useState(() => pickPoint('fully'));
  const [isTyping, setIsTyping] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [pokeKey, setPokeKey] = useState(0);
  const wrapRef = useRef(null);
  const typingTimer = useRef(null);
  const lastNudgeTs = useRef(0);
  const mountedPath = useRef(pathname);

  const roamingOn = companionIntensity !== 'off' && !reducedMotion;

  // Periodic re-target — the companion drifts and resettles on its own.
  useEffect(() => {
    if (!roamingOn) return undefined;
    const interval = companionIntensity === 'medium' ? 9000 : 6200;
    const id = setInterval(() => {
      if (isTyping || engagedRef.current) return;
      setTarget(pickPoint(companionIntensity));
    }, interval);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companionIntensity, roamingOn, isTyping]);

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
      setTarget(CORNER);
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
      const now = performance.now();
      if (now - lastNudgeTs.current < 1400) return;
      const node = wrapRef.current;
      if (!node) return;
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
  const scale = isTyping ? 0.88 : (pulse || hold.holding ? 1.1 : 1);
  const state = voice.companionState !== 'idle'
    ? voice.companionState
    : (isTyping ? 'curious' : (alert ? 'concerned' : 'idle'));
  const caption = hold.holding ? 'Listening\u2026 let go to send'
    : voice.companionState === 'ai_thinking' ? 'Thinking\u2026'
    : voice.companionState === 'ai_responding' ? 'Speaking\u2026' : '';

  return (
    <div
      ref={wrapRef}
      className="fixed z-[120] pointer-events-none"
      style={{
        left: `${target.x * 100}vw`,
        top: `${target.y * 100}vh`,
        width: SIZE, height: SIZE,
        transform: `translate(-50%, -50%) scale(${scale})`,
        opacity: isTyping ? 0.92 : 1,
        transition: reducedMotion
          ? 'opacity 0.3s ease'
          : 'left 3.4s cubic-bezier(0.22,0.61,0.36,1), top 3.4s cubic-bezier(0.22,0.61,0.36,1), transform 0.6s cubic-bezier(0.34,1.56,0.64,1), opacity 0.4s ease',
      }}
    >
      {/* Luminous "energy cloud" halo — soft blurred glow breathing behind
          the entity; ambient scene light, not the creature's own material. */}
      <CompanionCanvas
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
      <button
        type="button"
        onClick={hold.wrapClick(onOpen)}
        {...hold.handlers}
        onPointerDown={(e) => { setPokeKey((n) => n + 1); hold.handlers.onPointerDown(e); }}
        aria-label="Open your BrightMind companion, or press and hold to talk"
        title="Tap to open · hold to talk"
        data-testid="floating-companion-button"
        className="relative bm-magnetic pointer-events-auto rounded-full bg-transparent cursor-grab active:cursor-grabbing select-none"
        style={{ width: SIZE, height: SIZE, WebkitTouchCallout: 'none' }}
      />
      {!caption && voice.pttReplyText && (
        <div
          className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 ${target.y > 0.5 ? 'bottom-full mb-2' : 'top-full mt-2'} w-[260px] max-w-[80vw] max-h-40 overflow-y-auto rounded-2xl p-3 pr-7 text-xs leading-relaxed text-white/90 bg-black/70 backdrop-blur-md border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.4)] whitespace-pre-wrap`}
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
