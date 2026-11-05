/**
 * StudioEnvironment — the L0 fixed canvas layer from the Master Design
 * Directive's "Crisp Cinematic Cream + Jewel Tones" background system.
 * One shared light white/cream canvas across the Hub and every studio;
 * jewel-tone accents show up as a soft, continuously-drifting ambient
 * wash ("ink-in-water" / light-bleed, global rule) that also leans
 * toward the cursor (see lib/interactiveGradient.js).
 *
 * Tarot gets one explicit addition per the directive: a slow-moving,
 * two-depth parallax star field layered on top of its jewel wash.
 */
import { useEffect, useMemo, useRef } from 'react';
import { getStudioEnvironment, HUB_ENVIRONMENT } from '@/lib/studioEnvironments';
import { attachInteractiveGradient } from '@/lib/interactiveGradient';

function rand(seed, min, max) {
  const s = Math.sin(seed * 9301 + 49297) * 233280;
  const t = s - Math.floor(s);
  return min + t * (max - min);
}

function ParallaxStars() {
  // Two depth layers drifting at different slow speeds — cheap CSS-only
  // parallax (no scroll listener needed), respects reduced-motion globally
  // via the shared bm-float-slow-family keyframes being skipped.
  const far = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
    left: `${rand(i, 0, 100)}%`, top: `${rand(i + 50, 0, 100)}%`,
    size: rand(i + 80, 1, 2), delay: rand(i + 120, 0, 8), dur: rand(i + 160, 5, 9),
  })), []);
  const near = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    left: `${rand(i + 400, 0, 100)}%`, top: `${rand(i + 450, 0, 100)}%`,
    size: rand(i + 480, 1.5, 3), delay: rand(i + 520, 0, 10), dur: rand(i + 560, 14, 22),
  })), []);
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ animation: 'bm-starlayer-drift-far 90s linear infinite' }}>
        {far.map((s, i) => (
          <span key={`f${i}`} className="absolute rounded-full bg-[#8B5CF6]" style={{
            left: s.left, top: s.top, width: s.size, height: s.size, opacity: 0.35,
            animation: `bm-env-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
          }} />
        ))}
      </div>
      <div className="absolute inset-0" style={{ animation: 'bm-starlayer-drift-near 55s linear infinite' }}>
        {near.map((s, i) => (
          <span key={`n${i}`} className="absolute rounded-full bg-[#2563EB]" style={{
            left: s.left, top: s.top, width: s.size, height: s.size, opacity: 0.45,
            animation: `bm-env-twinkle ${s.dur}s ease-in-out ${s.delay}s infinite`,
          }} />
        ))}
      </div>
      <style>{`
        @keyframes bm-env-twinkle {
          0%, 100% { opacity: 0.15; transform: scale(0.8); }
          50% { opacity: 0.8; transform: scale(1.2); }
        }
        @keyframes bm-starlayer-drift-far {
          0% { transform: translate(0, 0); } 50% { transform: translate(-1.5%, 0.8%); } 100% { transform: translate(0, 0); }
        }
        @keyframes bm-starlayer-drift-near {
          0% { transform: translate(0, 0); } 50% { transform: translate(2.2%, -1.2%); } 100% { transform: translate(0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .bm-noise, * { animation-duration: 0.001ms !important; }
        }
      `}</style>
    </div>
  );
}

/**
 * @param {{ studioKey?: string|null, className?: string }} props
 * studioKey = null -> renders the Hub's own fixed environment.
 */
export function StudioEnvironment({ studioKey, className = '' }) {
  const ref = useRef(null);
  const env = studioKey ? getStudioEnvironment(studioKey) : HUB_ENVIRONMENT;

  useEffect(() => {
    const detach = attachInteractiveGradient(ref.current);
    return detach;
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      data-testid="studio-environment"
      className={`fixed inset-0 pointer-events-none bm-noise ${className}`}
      style={{ zIndex: 0, backgroundImage: env.css }}
    >
      {studioKey === 'tarot' && <ParallaxStars />}
    </div>
  );
}

export default StudioEnvironment;
