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
      Array.from({ length: 90 }, (_, i) => ({
        left: `${rand(i, 0, 100)}%`,
        top: `${rand(i + 100, 0, 100)}%`,
        size: rand(i + 200, 1.5, 4.5),
        delay: rand(i + 300, 0, 6),
        dur: rand(i + 400, 2.5, 6),
        color: i % 4 === 0 ? accent2 : accent,
      })),
    [accent, accent2],
  );
  const planets = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        left: `${rand(i + 500, 5, 90)}%`,
        top: `${rand(i + 600, 10, 85)}%`,
        size: rand(i + 700, 60, 140),
        delay: rand(i + 800, 0, 10),
        dur: rand(i + 900, 20, 42),
        color: i % 2 === 1 ? accent2 : accent,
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
            background: s.color,
            boxShadow: `0 0 ${s.size * 3}px ${s.color}, 0 0 ${s.size * 6}px ${s.color}55`,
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
            background: `radial-gradient(circle at 30% 30%, ${p.color}aa, ${p.color}44 45%, transparent 75%)`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
          }}
        />
      ))}
      {/* Two shooting stars per cycle, staggered */}
      <span className="mb-shooting" style={{ background: `linear-gradient(90deg, transparent, ${accent}, ${accent2}, transparent)` }} />
      <span className="mb-shooting mb-shooting-b" style={{ background: `linear-gradient(90deg, transparent, ${accent2}, transparent)` }} />
    </>
  );
}

function WritingParticles({ accent, accent2 }) {
  const sheets = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        left: `${rand(i + 10, 0, 100)}%`,
        size: rand(i + 20, 28, 60),
        delay: rand(i + 30, 0, 22),
        dur: rand(i + 40, 20, 38),
        rot: rand(i + 50, -35, 35),
      })),
    [],
  );
  const sparkles = useMemo(
    () =>
      Array.from({ length: 55 }, (_, i) => ({
        left: `${rand(i + 60, 0, 100)}%`,
        size: rand(i + 70, 2.5, 5.5),
        delay: rand(i + 80, 0, 12),
        dur: rand(i + 90, 9, 18),
        color: i % 3 === 0 ? accent2 : accent,
      })),
    [accent, accent2],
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
            background: `linear-gradient(135deg, ${accent}55, ${accent2}35)`,
            borderColor: `${accent}77`,
            boxShadow: `0 8px 24px ${accent}22`,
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
            background: s.color,
            boxShadow: `0 0 ${s.size * 4}px ${s.color}, 0 0 ${s.size * 8}px ${s.color}55`,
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
      Array.from({ length: 22 }, (_, i) => ({
        left: `${rand(i + 110, 0, 100)}%`,
        size: rand(i + 120, 22, 42),
        delay: rand(i + 130, 0, 16),
        dur: rand(i + 140, 12, 24),
        color: i % 2 === 0 ? accent : accent2,
        glyph: ['♪', '♫', '♩', '♬', '♭', '♯'][i % 6],
      })),
    [accent, accent2],
  );
  const waves = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        left: `${(i / 40) * 100}%`,
        delay: rand(i + 150, 0, 2.2),
        dur: rand(i + 160, 1.6, 2.8),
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
            textShadow: `0 0 ${n.size / 2}px ${n.color}, 0 0 ${n.size}px ${n.color}77`,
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
              boxShadow: `0 0 8px ${accent}88`,
              animationDelay: `${w.delay}s`,
              animationDuration: `${w.dur}s`,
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
      Array.from({ length: 70 }, (_, i) => ({
        left: `${rand(i + 200, 0, 100)}%`,
        size: rand(i + 210, 2.5, 6),
        delay: rand(i + 220, 0, 14),
        dur: rand(i + 230, 11, 22),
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
        boxShadow: `0 0 ${d.size * 4}px ${d.color}, 0 0 ${d.size * 8}px ${d.color}55`,
        animationDelay: `${d.delay}s`,
        animationDuration: `${d.dur}s`,
      }}
    />
  ));
}

// Slow-drifting soft aurora blobs shared by all families for cinematic depth.
function AuroraBlobs({ accent, accent2 }) {
  return (
    <>
      <span
        className="mb-aurora mb-aurora-a"
        style={{ background: `radial-gradient(circle, ${accent}55, transparent 65%)` }}
      />
      <span
        className="mb-aurora mb-aurora-b"
        style={{ background: `radial-gradient(circle, ${accent2}55, transparent 65%)` }}
      />
      <span
        className="mb-aurora mb-aurora-c"
        style={{ background: `radial-gradient(circle, ${accent}44, transparent 70%)` }}
      />
    </>
  );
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
        {/* Cinematic depth: 3 slow-drifting soft aurora blobs behind every family */}
        <AuroraBlobs accent={accent} accent2={accent2} />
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

/* ── shared aurora blobs (all families) ─────────────────────────── */
.mb-aurora {
  border-radius: 50%;
  filter: blur(40px);
  opacity: 0.45;
  mix-blend-mode: screen;
  will-change: transform;
}
.mb-aurora-a { top: -12%; left: -8%;  width: 620px; height: 620px; animation: mb-aurora-drift-a 28s infinite ease-in-out; }
.mb-aurora-b { bottom: -18%; right: -10%; width: 780px; height: 780px; animation: mb-aurora-drift-b 36s infinite ease-in-out; }
.mb-aurora-c { top: 40%; left: 55%;  width: 500px; height: 500px; animation: mb-aurora-drift-c 22s infinite ease-in-out; }
@keyframes mb-aurora-drift-a {
  0%, 100% { transform: translate(0, 0)     scale(1);   opacity: 0.35; }
  50%      { transform: translate(80px, 60px) scale(1.15); opacity: 0.55; }
}
@keyframes mb-aurora-drift-b {
  0%, 100% { transform: translate(0, 0)      scale(1);   opacity: 0.35; }
  50%      { transform: translate(-70px, -40px) scale(1.1); opacity: 0.55; }
}
@keyframes mb-aurora-drift-c {
  0%, 100% { transform: translate(-50%, -50%) scale(0.9); opacity: 0.25; }
  50%      { transform: translate(-40%, -55%) scale(1.05); opacity: 0.45; }
}

/* ── tarot ─────────────────────────────────────────── */
.mb-star {
  border-radius: 50%;
  opacity: 0;
  animation: mb-twinkle infinite ease-in-out;
}
.mb-planet {
  border-radius: 50%;
  opacity: 0.6;
  animation: mb-orbit infinite ease-in-out;
  filter: blur(0.5px);
}
.mb-shooting {
  top: 12%;
  left: -20%;
  width: 260px;
  height: 2px;
  opacity: 0;
  transform: rotate(15deg);
  animation: mb-shoot 9s infinite;
}
.mb-shooting-b {
  top: 62%;
  left: -20%;
  animation: mb-shoot 13s infinite;
  animation-delay: 4s;
  transform: rotate(-10deg);
}
@keyframes mb-twinkle {
  0%, 100% { opacity: 0.15; transform: scale(0.6); }
  50%      { opacity: 1;    transform: scale(1.6); }
}
@keyframes mb-orbit {
  0%   { transform: translate(0, 0); }
  50%  { transform: translate(40px, -30px); }
  100% { transform: translate(0, 0); }
}
@keyframes mb-shoot {
  0%, 88% { opacity: 0; transform: translate(0, 0) rotate(15deg); }
  90%     { opacity: 1; }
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
  8%   { opacity: 0.65; }
  92%  { opacity: 0.5; }
  100% { opacity: 0;   transform: translateY(-130vh) rotate(calc(var(--mb-rot, 0deg) + 60deg)); }
}
@keyframes mb-rise {
  0%   { opacity: 0;   transform: translateY(0)     scale(0.5); }
  15%  { opacity: 1; }
  100% { opacity: 0;   transform: translateY(-120vh) scale(1.4); }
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
  10%  { opacity: 0.9; }
  50%  { transform: translate(40px, -50vh) rotate(6deg); }
  90%  { opacity: 0.7; }
  100% { opacity: 0;   transform: translate(-30px, -110vh) rotate(-6deg); }
}
.mb-eq {
  position: absolute;
  left: 0; right: 0; bottom: 0;
  height: 140px;
  opacity: 0.55;
  pointer-events: none;
}
.mb-eq-bar {
  bottom: 0;
  width: 3px;
  height: 30px;
  border-radius: 3px 3px 0 0;
  transform-origin: bottom;
  animation: mb-eq-pulse infinite ease-in-out;
}
@keyframes mb-eq-pulse {
  0%, 100% { transform: scaleY(0.3); }
  50%      { transform: scaleY(2.4); }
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
