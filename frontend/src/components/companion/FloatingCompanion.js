/**
 * FloatingCompanion — the persistent 3D liquid-glass companion overlay.
 * Mounted on a global parent layer (see CompanionLayer) so it stays
 * perfectly stable, frozen in the screen margin, across every studio —
 * it never remounts/resets on route changes. Tapping it opens the
 * full-screen Presence Layer; dragging/clicking it directly warps its
 * surface (handled inside CompanionScene's mesh pointer handlers).
 */
import { useMood } from '@/contexts/MoodContext';
import { getMoodColorHex } from '@/lib/moodEngine';
import { CompanionCanvas } from '@/components/companion/CompanionScene';

const SIZE = 136;

export function FloatingCompanion({ onOpen, hidden, studioColorHex }) {
  const { mood, reducedMotion } = useMood();
  if (hidden) return null;
  const moodColorHex = getMoodColorHex(mood);
  const glowHex = studioColorHex || moodColorHex;

  return (
    <div
      className="fixed z-[120] pointer-events-none"
      style={{
        width: SIZE, height: SIZE,
        right: 'max(16px, env(safe-area-inset-right))',
        bottom: 'max(16px, env(safe-area-inset-bottom))',
      }}
    >
      {/* Luminous "energy cloud" halo — soft blurred glow breathing behind
          the entity, per the Master Design Directive's idle/background
          visual style (organic light source, not a hard object). */}
      <div
        aria-hidden
        className={reducedMotion ? '' : 'bm-cloud-breathe'}
        style={{
          position: 'absolute', inset: -22, borderRadius: '9999px',
          background: `radial-gradient(circle, ${glowHex}45 0%, ${glowHex}00 72%)`,
          filter: 'blur(14px)', pointerEvents: 'none',
        }}
      />
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open your BrightMind companion"
        data-testid="floating-companion-button"
        className="relative bm-magnetic pointer-events-auto rounded-full border border-[rgba(20,26,42,0.10)] bg-white/50 backdrop-blur-[14px] backdrop-saturate-[1.35] shadow-[0_14px_44px_rgba(20,26,42,0.18)] hover:border-[rgba(20,26,42,0.18)] cursor-grab active:cursor-grabbing"
        style={{ width: SIZE, height: SIZE }}
      >
        <CompanionCanvas
          state="idle"
          volume={0}
          moodColorHex={moodColorHex}
          studioColorHex={glowHex}
          reducedMotion={reducedMotion}
          interactive
          size={SIZE}
        />
      </button>
    </div>
  );
}

export default FloatingCompanion;
