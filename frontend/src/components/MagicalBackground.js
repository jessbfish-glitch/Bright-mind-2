/**
 * MagicalBackground — per-family animated ambient layer.
 *
 * Renders a fixed pointer-events:none div behind the studio content with
 * animated particles whose shapes / motion match the studio family:
 *   - 'tarot'   → twinkling stars, drifting planets, occasional shooting stars
 *   - 'writing' → slowly drifting paper sheets + rising sparkles
 *   - 'music'   → rising music notes + pulsing soundwave bars
 *   - 'default' → soft glowing dots rising slowly
 *
 * Design goals:
 *   - Pure CSS keyframe animations (no rAF loops → cheap on CPU/battery)
 *   - Respects `prefers-reduced-motion` (hides particles entirely)
 *   - Colors driven by the current theme's accent + accent2 tokens
 *   - Never blocks pointer events; sits behind content
 */
import { useMemo } from 'react';

// Deterministic-ish pseudo-random from index → keeps positions stable across renders.
function rand(seed, min, max) {
  const s = Math.sin(seed * 9301 + 49297) * 233280;
  const t = s - Math.floor(s);
  return min + t * (max - min);
}

function TarotParticles({ accent, accent2 }) {
  const stars = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        left: `${rand(i, 0, 100)}%`,
        top: `${rand(i + 100, 0, 100)}%`,
        size: rand(i + 200, 1.2, 3),
        delay: rand(i + 300, 0, 6),
        dur: rand(i + 400, 3, 7),
      })),
    [],
  );
  const planets = useMemo(
    () =>
      Array.from({ length: 3 }, (_, i) => ({
        left: `${rand(i + 500, 5, 85)}%`,
        top: `${rand(i + 600, 10, 80)}%`,
        size: rand(i + 700, 40, 90),
        delay: rand(i + 800, 0, 8),
        dur: rand(i + 900, 22, 40),
        color: i === 1 ? accent2 : accent,
      })),
    [accent, accent2],
  );
  return (
    <>
      {stars.map((s, i) => (
        <span
          key={`star-${i}`}
          className="mb-star"
          style={{
            left: s.left,
            top: s.top,
            width: `${s.size}px`,
            height: `${s.size}px`,
            background: accent,
            boxShadow: `0 0 ${s.size * 2}px ${accent}`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
      {planets.map((p, i) => (
        <span
          key={`planet-${i}`}
          className="mb-planet"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            background: `radial-gradient(circle at 30% 30%, ${p.color}88, ${p.color}22 55%, transparent 75%)`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
          }}
        />
      ))}
      {/* One shooting star every ~10s */}
      <span
        className="mb-shooting"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
    </>
  );
}

function WritingParticles({ accent, accent2 }) {
  const sheets = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        left: `${rand(i + 10, 0, 100)}%`,
        size: rand(i + 20, 24, 46),
        delay: rand(i + 30, 0, 18),
        dur: rand(i + 40, 22, 40),
        rot: rand(i + 50, -25, 25),
      })),
    [],
  );
  const sparkles = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        left: `${rand(i + 60, 0, 100)}%`,
        size: rand(i + 70, 2, 4),
        delay: rand(i + 80, 0, 10),
        dur: rand(i + 90, 10, 18),
      })),
    [],
  );
  return (
    <>
      {sheets.map((s, i) => (
        <span
          key={`sheet-${i}`}
          className="mb-sheet"
          style={{
            left: s.left,
            width: `${s.size}px`,
            height: `${s.size * 1.3}px`,
            background: `linear-gradient(135deg, ${accent}30, ${accent2}20)`,
            borderColor: `${accent}55`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
            '--mb-rot': `${s.rot}deg`,
          }}
        />
      ))}
      {sparkles.map((s, i) => (
        <span
          key={`sparkle-${i}`}
          className="mb-sparkle"
          style={{
            left: s.left,
            width: `${s.size}px`,
            height: `${s.size}px`,
            background: accent2,
            boxShadow: `0 0 ${s.size * 3}px ${accent2}`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        />
      ))}
    </>
  );
}

function MusicParticles({ accent, accent2 }) {
  const notes = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        left: `${rand(i + 110, 0, 100)}%`,
        size: rand(i + 120, 18, 32),
        delay: rand(i + 130, 0, 14),
        dur: rand(i + 140, 14, 26),
        color: i % 2 === 0 ? accent : accent2,
        glyph: ['♪', '♫', '♩', '♬'][i % 4],
      })),
    [accent, accent2],
  );
  const waves = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i / 24) * 100}%`,
        delay: rand(i + 150, 0, 1.5),
      })),
    [],
  );
  return (
    <>
      {notes.map((n, i) => (
        <span
          key={`note-${i}`}
          className="mb-note"
          style={{
            left: n.left,
            fontSize: `${n.size}px`,
            color: n.color,
            textShadow: `0 0 ${n.size / 2}px ${n.color}`,
            animationDelay: `${n.delay}s`,
            animationDuration: `${n.dur}s`,
          }}
        >
          {n.glyph}
        </span>
      ))}
      <div className="mb-eq" aria-hidden>
        {waves.map((w, i) => (
          <span
            key={`bar-${i}`}
            className="mb-eq-bar"
            style={{
              left: w.left,
              background: `linear-gradient(180deg, transparent, ${accent}, ${accent2})`,
              animationDelay: `${w.delay}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}

function DefaultParticles({ accent, accent2 }) {
  const dots = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        left: `${rand(i + 200, 0, 100)}%`,
        size: rand(i + 210, 2, 5),
        delay: rand(i + 220, 0, 12),
        dur: rand(i + 230, 12, 24),
        color: i % 2 === 0 ? accent : accent2,
      })),
    [accent, accent2],
  );
  return dots.map((d, i) => (
    <span
      key={`dot-${i}`}
      className="mb-dot"
      style={{
        left: d.left,
        width: `${d.size}px`,
        height: `${d.size}px`,
        background: d.color,
        boxShadow: `0 0 ${d.size * 3}px ${d.color}`,
        animationDelay: `${d.delay}s`,
        animationDuration: `${d.dur}s`,
      }}
    />
  ));
}

export default function MagicalBackground({ family = 'default', accent = '#a78bfa', accent2 = '#f0abfc' }) {
  return (
    <>
      <style>{MAGICAL_CSS}</style>
      <div
        aria-hidden
        className="mb-layer"
        data-family={family}
      >
        {family === 'tarot'   && <TarotParticles   accent={accent} accent2={accent2} />}
        {family === 'writing' && <WritingParticles accent={accent} accent2={accent2} />}
        {family === 'music'   && <MusicParticles   accent={accent} accent2={accent2} />}
        {family === 'default' && <DefaultParticles accent={accent} accent2={accent2} />}
      </div>
    </>
  );
}

const MAGICAL_CSS = `
.mb-layer {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}
.mb-layer > * { position: absolute; }

/* ── tarot ─────────────────────────────────────────── */
.mb-star {
  border-radius: 50%;
  opacity: 0;
  animation: mb-twinkle infinite ease-in-out;
}
.mb-planet {
  border-radius: 50%;
  opacity: 0.55;
  animation: mb-orbit infinite ease-in-out;
  filter: blur(0.5px);
}
.mb-shooting {
  top: 12%;
  left: -20%;
  width: 240px;
  height: 2px;
  opacity: 0;
  transform: rotate(15deg);
  animation: mb-shoot 12s infinite;
}
@keyframes mb-twinkle {
  0%, 100% { opacity: 0.15; transform: scale(0.7); }
  50%      { opacity: 0.95; transform: scale(1.4); }
}
@keyframes mb-orbit {
  0%   { transform: translate(0, 0); }
  50%  { transform: translate(30px, -20px); }
  100% { transform: translate(0, 0); }
}
@keyframes mb-shoot {
  0%, 92% { opacity: 0; transform: translate(0, 0) rotate(15deg); }
  93%     { opacity: 1; }
  100%    { opacity: 0; transform: translate(140vw, 40vh) rotate(15deg); }
}

/* ── writing ─────────────────────────────────────────── */
.mb-sheet {
  top: 110%;
  border-radius: 3px;
  border: 1px solid;
  opacity: 0;
  transform: rotate(var(--mb-rot, 0deg));
  animation: mb-drift infinite linear;
  backdrop-filter: blur(2px);
}
.mb-sparkle {
  top: 110%;
  border-radius: 50%;
  opacity: 0;
  animation: mb-rise infinite ease-in;
}
@keyframes mb-drift {
  0%   { opacity: 0;   transform: translateY(0)     rotate(var(--mb-rot, 0deg)); }
  8%   { opacity: 0.5; }
  92%  { opacity: 0.35; }
  100% { opacity: 0;   transform: translateY(-130vh) rotate(calc(var(--mb-rot, 0deg) + 60deg)); }
}
@keyframes mb-rise {
  0%   { opacity: 0;   transform: translateY(0)     scale(0.6); }
  15%  { opacity: 0.9; }
  100% { opacity: 0;   transform: translateY(-120vh) scale(1.2); }
}

/* ── music ─────────────────────────────────────────── */
.mb-note {
  top: 100%;
  opacity: 0;
  font-weight: 700;
  animation: mb-float-note infinite ease-out;
  will-change: transform, opacity;
}
@keyframes mb-float-note {
  0%   { opacity: 0;   transform: translate(0, 0)         rotate(-8deg); }
  10%  { opacity: 0.75; }
  50%  { transform: translate(30px, -50vh) rotate(6deg); }
  90%  { opacity: 0.55; }
  100% { opacity: 0;   transform: translate(-20px, -110vh) rotate(-6deg); }
}
.mb-eq {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 120px;
  opacity: 0.35;
  pointer-events: none;
}
.mb-eq-bar {
  bottom: 0;
  width: 3px;
  height: 20px;
  border-radius: 3px 3px 0 0;
  transform-origin: bottom;
  animation: mb-eq-pulse 2.2s infinite ease-in-out;
}
@keyframes mb-eq-pulse {
  0%, 100% { transform: scaleY(0.4); }
  50%      { transform: scaleY(1.6); }
}

/* ── default ─────────────────────────────────────────── */
.mb-dot {
  top: 100%;
  border-radius: 50%;
  opacity: 0;
  animation: mb-rise infinite ease-in;
}

/* ── reduced motion ─────────────────────────────────────────── */
@media (prefers-reduced-motion: reduce) {
  .mb-layer * { animation: none !important; opacity: 0.15 !important; }
}
`;
