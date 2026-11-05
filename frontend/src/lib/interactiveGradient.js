/**
 * attachInteractiveGradient — makes the ambient jewel-tone wash behind an
 * element both (a) drift toward the user's cursor and (b) continuously,
 * slowly shift on its own even with no input — the "ink-in-water" /
 * light-bleed global rule from the Master Design Directive. Sets
 * --bm-px/--bm-py (0-100%) on the element every frame via rAF, which
 * lib/studioEnvironments.js washes read for their first radial layer.
 * Respects prefers-reduced-motion: cursor-follow is skipped and the
 * position is set once to a calm default, no continuous animation.
 */
export function attachInteractiveGradient(el) {
  if (!el || typeof window === 'undefined') return () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced) {
    el.style.setProperty('--bm-px', '30%');
    el.style.setProperty('--bm-py', '18%');
    return () => {};
  }

  let targetX = 50;
  let targetY = 20;
  let curX = 50;
  let curY = 20;
  let t = 0;
  let raf = null;

  const onMove = (e) => {
    targetX = (e.clientX / window.innerWidth) * 100;
    targetY = (e.clientY / window.innerHeight) * 100;
  };

  function tick() {
    t += 0.0035;
    // Slow autonomous lissajous drift, blended with the cursor's pull so
    // the wash never goes fully static even if the user never moves.
    const driftX = 50 + Math.sin(t) * 16;
    const driftY = 22 + Math.cos(t * 0.82) * 11;
    const pullX = targetX * 0.3 + driftX * 0.7;
    const pullY = targetY * 0.3 + driftY * 0.7;
    curX += (pullX - curX) * 0.025;
    curY += (pullY - curY) * 0.025;
    el.style.setProperty('--bm-px', curX.toFixed(2) + '%');
    el.style.setProperty('--bm-py', curY.toFixed(2) + '%');
    raf = requestAnimationFrame(tick);
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  raf = requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('pointermove', onMove);
    if (raf) cancelAnimationFrame(raf);
  };
}

export default attachInteractiveGradient;
