/**
 * CompanionScene — the "Living Morph" 3D companion mesh + canvas, shared
 * between the roaming FloatingCompanion and the massive Presence Layer.
 * Built with @react-three/fiber + drei's MeshDistortMaterial.
 *
 * Deliberately NOT a shiny/clear glass globe: the material is soft, matte,
 * gel-like with its own inner glow (think Morph from Treasure Planet) —
 * no environment reflections, no glassy transmission. The body itself
 * continuously reshapes (distort + non-uniform axis scale that slowly
 * drifts to new "seeds" over time), so it genuinely morphs rather than
 * just wobbling in place — bigger, smaller, stretched, squashed.
 *
 * `state` drives six visible states, no status text needed:
 *   idle          — slow hypnotic breathing glow, gentle reshaping
 *   user_speaking — sharp ripples expanding with live mic volume
 *   ai_thinking   — softens and pulls inward, small bubbles gently rise
 *                   and gather around it, warmly glowing — no spinning
 *   ai_responding — undulates like a soundwave, casts soft light pulses
 *   concerned     — "something worth pausing on": a warmer, more serious
 *                   tone and a slower, deliberate pulse — caring, not
 *                   alarming
 *   curious       — "what are you typing / where's this going": leans in
 *                   (bigger), a recognizable curious head-tilt + quicker
 *                   alert ripple — like someone leaning in for a closer look
 *
 * Color framing: the companion is a living character, not a mirror. Its
 * color/glow is its own emotional expression first (driven by `state` +
 * `moodColorHex`, the app's overall mood) — `studioColorHex` (the active
 * studio's accent) is only allowed through as a faint trace, never as a
 * literal reflection/lens on the background behind it.
 *
 * Interactivity: dragging/swiping/clicking the mesh organically warps its
 * surface (a transient "poke" that spikes distortion + spin, decaying back
 * to the current state) — see onPointerDown/onPointerMove below.
 */
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial, Trail } from '@react-three/drei';
import * as THREE from 'three';

// studioTrace — how much of the active studio's accent is allowed through
// as a minor trace in the companion's own mood-driven color. Kept low on
// purpose: mood must always read as dominant.
const STUDIO_TRACE = 0.16;
const BADGE_DARK = '#0c0d14';

// distort/speed drive MeshDistortMaterial's organic vertex noise (the
// "shape-shifting" surface). restScale/scalePulse/tilt/lean are extra
// hand-authored morph behaviors layered on top for a more deliberate,
// recognizable silhouette change per state (not just noise).
const STATE_PARAMS = {
  idle:          { distort: 0.34, speed: 1.0, scalePulse: 0.035, haloOpacity: 0,    restScale: 1.00, bubbles: 0,   tilt: 0, lean: 0, emissive: 0.20 },
  user_speaking: { distort: 0.55, speed: 2.6, scalePulse: 0.05,  haloOpacity: 0,    restScale: 1.03, bubbles: 0,   tilt: 0, lean: 0, emissive: 0.26 },
  // Thinking: pulls inward (smaller rest scale), no spin, warm halo, bubbles rise.
  ai_thinking:   { distort: 0.62, speed: 1.4, scalePulse: 0.03,  haloOpacity: 0.45, restScale: 0.86, bubbles: 1,   tilt: 0, lean: 0, emissive: 0.36 },
  ai_responding: { distort: 0.48, speed: 2.1, scalePulse: 0.06,  haloOpacity: 0.14, restScale: 1.04, bubbles: 0,   tilt: 0, lean: 0, emissive: 0.30 },
  // Concerned: slower, deliberate, warm — "let's sit with this together".
  concerned:     { distort: 0.26, speed: 0.5, scalePulse: 0.055, haloOpacity: 0.34, restScale: 0.95, bubbles: 0.4, tilt: 0, lean: 0, emissive: 0.42 },
  // Curious: leans in bigger, a recognizable head-tilt + alert micro-ripple.
  curious:       { distort: 0.40, speed: 1.9, scalePulse: 0.03,  haloOpacity: 0.10, restScale: 1.10, bubbles: 0,   tilt: 1, lean: 1, emissive: 0.28 },
};

const CONCERNED_HEX = '#D97706'; // warm amber — caring/serious, never alarm-red

// Expressive gestures — the companion "folds, expands, shrinks, cringes,
// jumps, laughs, lengthens": discrete, recognizable full-body expressions
// layered on top of the continuous ambient morph, so it reads as something
// genuinely alive and reactive rather than a looping shader. `glow` nudges
// the body's own emissive glow for that moment (brighter when delighted,
// dimmer when it flinches) — "glow ingredients change with emotion".
const GESTURES = {
  fold:     { sx: 1.30, sy: 0.32, sz: 1.30, dur: 0.60, glow: 0.02 },
  expand:   { sx: 1.42, sy: 1.42, sz: 1.42, dur: 0.65, glow: 0.14 },
  shrink:   { sx: 0.60, sy: 0.60, sz: 0.60, dur: 0.60, glow: -0.06 },
  lengthen: { sx: 0.62, sy: 1.62, sz: 0.62, dur: 0.65, glow: 0.05 },
  cringe:   { sx: 0.78, sy: 0.70, sz: 0.78, dur: 0.42, glow: -0.12, shake: true },
  jump:     { sx: 1,    sy: 1,    sz: 1,    dur: 0.55, glow: 0.12, hop: true },
  laugh:    { sx: 1,    sy: 1,    sz: 1,    dur: 1.05, glow: 0.18, jiggle: true },
};
// Which gestures feel right in which state — concerned leans into cringe
// (a flinch, never alarm), a happy/active reply leans into laugh/jump.
const GESTURE_WEIGHTS = {
  idle:          { fold: 1,   expand: 1,   shrink: 1,   lengthen: 1,   cringe: 0.3, jump: 0.7, laugh: 0.9 },
  user_speaking: { fold: 0.2, expand: 0.4, shrink: 0.2, lengthen: 0.3, cringe: 0.1, jump: 0.3, laugh: 0.3 },
  ai_thinking:   { fold: 0.3, expand: 0.1, shrink: 0.4, lengthen: 0.2, cringe: 0.1, jump: 0.1, laugh: 0.1 },
  ai_responding: { fold: 0.3, expand: 0.6, shrink: 0.2, lengthen: 0.4, cringe: 0.2, jump: 0.7, laugh: 1.1 },
  concerned:     { fold: 0.4, expand: 0.1, shrink: 0.5, lengthen: 0.1, cringe: 1.4, jump: 0.05,laugh: 0.05 },
  curious:       { fold: 0.4, expand: 0.7, shrink: 0.2, lengthen: 0.9, cringe: 0.2, jump: 0.5, laugh: 0.4 },
};

// Emotional glow aura — how far (dist) and how strongly (op) the soft light
// reaches out from the body in each state.
const GLOW = {
  idle:          { dist: 0.30, op: 0.30 },
  user_speaking: { dist: 0.44, op: 0.42 },
  ai_thinking:   { dist: 0.18, op: 0.50 },
  ai_responding: { dist: 0.52, op: 0.46 },
  concerned:     { dist: 0.14, op: 0.55 },
  curious:       { dist: 0.38, op: 0.40 },
};
// A recognizable reaction the instant the companion enters a new state.
const STATE_REACTION = { ai_thinking: 'fold', ai_responding: 'expand', curious: 'lengthen', concerned: 'cringe', user_speaking: 'jump' };

let glowTexture = null;
function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

function pickGesture(state) {
  const weights = GESTURE_WEIGHTS[state] || GESTURE_WEIGHTS.idle;
  const entries = Object.entries(weights);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [name, w] of entries) {
    if (r < w) return name;
    r -= w;
  }
  return entries[0][0];
}

function lerp(a, b, t) { return a + (b - a) * t; }
function rand(a, b) { return a + Math.random() * (b - a); }

function ThinkingBubbles({ amount = 0, color }) {
  const group = useRef(null);
  const tRef = useRef(0);
  const COUNT = 7;
  useFrame((_, delta) => {
    tRef.current += delta;
    if (!group.current) return;
    group.current.children.forEach((m, i) => {
      const seed = i * 1.37;
      m.position.y += delta * (0.16 + (i % 3) * 0.05);
      if (m.position.y > 1.5) m.position.y = -1.25;
      m.position.x = Math.sin(tRef.current * 0.5 + seed) * (0.5 + (i % 3) * 0.14);
      m.position.z = Math.cos(tRef.current * 0.42 + seed) * (0.5 + (i % 3) * 0.14);
      const targetOpacity = amount * 0.5;
      m.material.opacity = lerp(m.material.opacity, targetOpacity, delta * 2.2);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: COUNT }).map((_, i) => (
        <mesh key={i} position={[0, -1.25 + i * 0.1, 0]}>
          <sphereGeometry args={[0.045 + (i % 3) * 0.018, 10, 10]} />
          <meshBasicMaterial color={color} transparent opacity={0} />
        </mesh>
      ))}
    </group>
  );
}

function LiquidBlob({
  state = 'idle', volume = 0, moodColorHex = '#2563EB', studioColorHex = '#2563EB',
  reducedMotion = false, interactive = true,
}) {
  const meshRef = useRef(null);
  const materialRef = useRef(null);
  const haloRef = useRef(null);
  const trailAnchorRef = useRef(null);
  const paramsRef = useRef({ distort: 0.34, haloOpacity: 0, restScale: 1, emissive: 0.2 });
  const pokeRef = useRef(0); // 0..1 — transient warp energy injected by drag/click, decays over time
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const tRef = useRef(0);
  const lensColor = useRef(new THREE.Color(moodColorHex));
  const glowColor = useRef(new THREE.Color(moodColorHex));
  const moodTmp = useRef(new THREE.Color());
  const studioTmp = useRef(new THREE.Color());
  // Morph "seeds" — re-randomized periodically so the silhouette keeps
  // reshaping over long stretches instead of looping identically forever
  // (the "morph into different things" ask — think Morph from Treasure
  // Planet, never quite settling into one fixed form).
  const morphSeed = useRef({ fx: rand(0.5, 0.9), fy: rand(0.5, 0.9), fz: rand(0.5, 0.9), px: rand(0, 6), py: rand(0, 6), pz: rand(0, 6), nextReseed: rand(7, 12) });
  // Expressive gesture state — see GESTURES above.
  const gestureRef = useRef({ name: null, t: 0, duration: 0 });
  const nextGestureAt = useRef(rand(4, 8));
  const prevState = useRef(state);
  const glowRef = useRef(null);
  const glowP = useRef({ dist: 0.3, op: 0 });
  const triggerGesture = (name) => {
    gestureRef.current = { name, t: 0, duration: GESTURES[name].dur };
    nextGestureAt.current = tRef.current + rand(5, 10);
  };

  // The companion's own mood expression dominates; the studio accent is
  // blended in only as a faint trace (STUDIO_TRACE), never as a lens.
  const effectiveMoodHex = state === 'concerned' ? CONCERNED_HEX : moodColorHex;
  moodTmp.current.set(effectiveMoodHex);
  studioTmp.current.set(studioColorHex || effectiveMoodHex);
  lensColor.current.copy(moodTmp.current).lerp(studioTmp.current, STUDIO_TRACE);
  glowColor.current.set(effectiveMoodHex);

  useFrame((_, delta) => {
    tRef.current += delta;
    const target = STATE_PARAMS[state] || STATE_PARAMS.idle;
    const p = paramsRef.current;
    const ease = reducedMotion ? 1 : Math.min(1, delta * 2.4);
    if (prevState.current !== state) {
      prevState.current = state;
      if (!reducedMotion && STATE_REACTION[state]) triggerGesture(STATE_REACTION[state]);
    }
    // Decay the "poke" energy from drag/click interactions — organic warp
    // that settles back into whatever state we're actually in.
    pokeRef.current = Math.max(0, pokeRef.current - delta * 0.9);
    const poke = reducedMotion ? 0 : pokeRef.current;

    p.distort = lerp(p.distort, target.distort + (state === 'user_speaking' ? volume * 0.3 : 0) + poke * 0.5, ease);
    p.haloOpacity = lerp(p.haloOpacity, target.haloOpacity, ease);
    p.restScale = lerp(p.restScale, target.restScale, ease);

    // Advance / trigger expressive gestures (fold, expand, shrink, cringe,
    // jump, laugh, lengthen) — discrete, recognizable full-body moments
    // layered on top of the continuous ambient morph.
    let gScaleX = 1, gScaleY = 1, gScaleZ = 1, gPosY = 0, gRotZ = 0, gGlow = 0;
    if (!reducedMotion) {
      const g = gestureRef.current;
      if (g.name) {
        g.t += delta;
        if (g.t >= g.duration) {
          g.name = null;
        }
      } else if (tRef.current > nextGestureAt.current) {
        const name = pickGesture(state);
        gestureRef.current = { name, t: 0, duration: GESTURES[name].dur };
        nextGestureAt.current = tRef.current + rand(5, 10);
      }
      const active = gestureRef.current;
      if (active.name) {
        const gdef = GESTURES[active.name];
        const progress = Math.min(1, active.t / gdef.dur);
        const envelope = Math.sin(Math.PI * progress); // 0 -> 1 -> 0
        if (gdef.hop) {
          gPosY = Math.sin(Math.PI * progress) * 0.55;
          const squash = progress < 0.18
            ? lerp(1, 0.72, (0.18 - progress) / 0.18)
            : (progress > 0.82 ? lerp(1, 0.72, (progress - 0.82) / 0.18) : lerp(0.72, 1.16, Math.sin(Math.PI * ((progress - 0.18) / 0.64))));
          gScaleY = squash;
          gScaleX = gScaleZ = 2 - squash;
        } else if (gdef.jiggle) {
          const wob = Math.sin(active.t * 20) * envelope * 0.09;
          gScaleX = 1 + wob; gScaleY = 1 - wob * 0.6; gScaleZ = 1 + wob * 0.5;
          gPosY = Math.abs(Math.sin(active.t * 20)) * envelope * 0.06;
        } else {
          gScaleX = lerp(1, gdef.sx, envelope);
          gScaleY = lerp(1, gdef.sy, envelope);
          gScaleZ = lerp(1, gdef.sz, envelope);
        }
        if (gdef.shake) gRotZ = Math.sin(active.t * 36) * envelope * 0.14;
        gGlow = gdef.glow * envelope;
      }
    }
    p.emissive = lerp(p.emissive, target.emissive + poke * 0.2 + gGlow, ease);

    const colorEase = reducedMotion ? 1 : Math.min(1, delta * 1.8);
    if (materialRef.current) {
      materialRef.current.distort = Math.min(1, p.distort);
      materialRef.current.emissiveIntensity = p.emissive;
      // Color flows smoothly into each new emotion instead of snapping.
      materialRef.current.color.lerp(lensColor.current, colorEase);
      materialRef.current.emissive.lerp(glowColor.current, colorEase);
    }
    if (haloRef.current) haloRef.current.material.color.lerp(glowColor.current, colorEase);

    // Re-seed the morph drift every so often — keeps the shape genuinely
    // changing over time rather than repeating the same loop.
    if (!reducedMotion && tRef.current > morphSeed.current.nextReseed) {
      morphSeed.current = {
        fx: rand(0.45, 0.95), fy: rand(0.45, 0.95), fz: rand(0.45, 0.95),
        px: rand(0, 6), py: rand(0, 6), pz: rand(0, 6),
        nextReseed: tRef.current + rand(7, 13),
      };
    }

    if (meshRef.current) {
      if (!reducedMotion) {
        const spin = 0.05 + poke * 1.2;
        meshRef.current.rotation.y += delta * spin;
        meshRef.current.rotation.x += delta * spin * 0.3;
        // Curious head-tilt — a deliberate, easily-recognizable "leaning in
        // for a closer look" wobble, distinct from the ambient spin.
        const tiltTarget = target.tilt ? Math.sin(tRef.current * 1.8) * 0.17 : 0;
        meshRef.current.rotation.z = lerp(meshRef.current.rotation.z, tiltTarget, ease) + gRotZ;
        // Leaning forward (toward camera) while curious.
        const leanTarget = target.lean ? 0.08 + Math.sin(tRef.current * 1.1) * 0.04 : 0;
        meshRef.current.position.z = lerp(meshRef.current.position.z, leanTarget, ease);
        // Gestures can hop/jiggle the whole body vertically (jump/laugh).
        meshRef.current.position.y = lerp(meshRef.current.position.y, gPosY, Math.min(1, delta * 10));

        const seed = morphSeed.current;
        const breathe = p.restScale + Math.sin(tRef.current * 1.3) * target.scalePulse
          + (state === 'ai_responding' ? volume * 0.1 : 0) + poke * 0.08;
        // Non-uniform per-axis morph — the "get bigger/smaller, change
        // shape" ask: each axis breathes at its own drifting frequency so
        // the silhouette itself keeps shifting (sphere -> egg -> squash).
        // Expressive gestures (gScaleX/Y/Z) multiply on top — fold,
        // expand, shrink, jump-squash, laugh-jiggle, lengthen, cringe.
        const axisWobble = reducedMotion ? 0 : 0.10 + poke * 0.1;
        meshRef.current.scale.set(
          (breathe + Math.sin(tRef.current * seed.fx + seed.px) * axisWobble) * gScaleX,
          (breathe + Math.sin(tRef.current * seed.fy + seed.py) * axisWobble) * gScaleY,
          (breathe + Math.sin(tRef.current * seed.fz + seed.pz) * axisWobble) * gScaleZ,
        );
      } else {
        meshRef.current.rotation.y += delta * 0.03;
        meshRef.current.scale.setScalar(p.restScale);
      }
    }
    if (glowRef.current && meshRef.current) {
      // Glow aura: reach (distance) and strength shift with emotion, flare
      // on delighted gestures and dim when it flinches.
      const gt = GLOW[state] || GLOW.idle;
      const gp = glowP.current;
      gp.dist = lerp(gp.dist, gt.dist + Math.max(0, gGlow) * 0.8 + poke * 0.15, ease);
      gp.op = lerp(gp.op, Math.max(0, gt.op + gGlow * 1.2 + poke * 0.12), ease);
      const s = meshRef.current.scale;
      const base = (s.x + s.y + s.z) / 3;
      const pulse = reducedMotion ? 0 : Math.sin(tRef.current * (state === 'concerned' ? 0.9 : 2)) * 0.04;
      glowRef.current.scale.set(s.x * 2.3 * (1 + gp.dist + pulse), s.y * 2.3 * (1 + gp.dist + pulse), base);
      glowRef.current.position.y = meshRef.current.position.y;
      glowRef.current.material.opacity = gp.op;
      glowRef.current.material.color.lerp(glowColor.current, colorEase);
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = p.haloOpacity;
      haloRef.current.rotation.z += delta * (state === 'ai_thinking' || state === 'concerned' ? 0.12 : 0.6);
    }
    if (trailAnchorRef.current && meshRef.current) {
      // A faint light-trail point riding the mesh's own wobble — only
      // visibly trails while there's active poke/drag energy.
      const wobble = Math.sin(tRef.current * 4) * 0.08 * (0.3 + poke);
      trailAnchorRef.current.position.set(wobble, Math.cos(tRef.current * 3.2) * 0.08 * (0.3 + poke), 0);
    }
  });

  const onDown = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    // A gentle tap tickles it into a laugh; poking an already-agitated body makes it cringe.
    if (!reducedMotion) triggerGesture(pokeRef.current > 0.6 ? 'cringe' : (Math.random() < 0.6 ? 'laugh' : 'jump'));
    pokeRef.current = Math.min(1, pokeRef.current + 0.5);
  };
  const onMove = (e) => {
    if (!interactive || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    const mag = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 40);
    pokeRef.current = Math.min(1, pokeRef.current + mag * 0.4);
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onUp = () => { dragRef.current.active = false; };

  const activeTarget = STATE_PARAMS[state] || STATE_PARAMS.idle;

  return (
    <>
      <sprite ref={glowRef} renderOrder={-1}>
        <spriteMaterial map={getGlowTexture()} color={glowColor.current} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <mesh
        ref={meshRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerOut={onUp}
      >
        <icosahedronGeometry args={[1, 6]} />
        {/* Soft, matte, gel-like material with its own inner glow — never a
            shiny/clear glass globe. No environment map, no transmission. */}
        <MeshDistortMaterial
          ref={materialRef}
          color={lensColor.current}
          roughness={0.5}
          metalness={0.1}
          distort={paramsRef.current.distort}
          speed={activeTarget.speed}
          emissive={glowColor.current}
          emissiveIntensity={paramsRef.current.emissive}
        />
      </mesh>
      {/* Soft halo ring — glows warm during ai_thinking / concerned per spec */}
      <mesh ref={haloRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.35, 0.03, 16, 64]} />
        <meshBasicMaterial color={glowColor.current} transparent opacity={0} />
      </mesh>
      {/* Thinking bubbles — small bubbles gently rising and gathering, warmly glowing */}
      <ThinkingBubbles amount={reducedMotion ? 0 : activeTarget.bubbles} color={glowColor.current} />
      {/* Faint light-trail — "shed light trails" while dragging/clicking */}
      {interactive && !reducedMotion && (
        <Trail width={2} length={4} decay={2} local={false} stride={0} interval={1} color={glowColor.current} attenuation={(t) => t * t}>
          <mesh ref={trailAnchorRef} visible={false}>
            <sphereGeometry args={[0.02, 4, 4]} />
          </mesh>
        </Trail>
      )}
    </>
  );
}

export function CompanionCanvas({
  state = 'idle', volume = 0, moodColorHex = '#2563EB', studioColorHex = '#2563EB',
  reducedMotion = false, interactive = true,
  size = 96, className = '', style, onClick, testId,
}) {
  const effectiveMoodHex = state === 'concerned' ? CONCERNED_HEX : moodColorHex;
  return (
    <div
      className={className}
      style={{ width: size, height: size, touchAction: 'none', ...style }}
      onClick={onClick}
      data-testid={testId}
    >
      <Canvas
        camera={{ position: [0, 0, 4.2], fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        dpr={[1, 1.5]}
      >
        <ambientLight intensity={0.55} />
        <pointLight position={[2.2, 2.2, 2.5]} intensity={1.6} color={effectiveMoodHex} />
        <pointLight position={[-2.2, -1.4, -2]} intensity={0.6} color={studioColorHex} />
        <pointLight position={[0, 0, 3.5]} intensity={0.5} color="#ffffff" />
        <Suspense fallback={null}>
          <LiquidBlob
            state={state} volume={volume} moodColorHex={moodColorHex} studioColorHex={studioColorHex}
            reducedMotion={reducedMotion} interactive={interactive}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default CompanionCanvas;
export { BADGE_DARK };
