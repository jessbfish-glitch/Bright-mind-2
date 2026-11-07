/**
 * CompanionScene — the luminous iridescent orb companion (shared by the
 * roaming FloatingCompanion and the full-screen Presence Layer).
 *
 * Shape: a glowing, marbled iridescent orb that never holds one exact
 * form (organic vertex distortion + drifting per-axis morph), with a short
 * swirling spiral flowing out beneath it as an extension of the orb, plus
 * a faint mirrored reflection and a pool of light below.
 *
 * It shifts between opaque and semi-translucent (an inner glowing core
 * shows through when it turns inward), and expresses itself with gestures:
 * fold, expand, shrink, lengthen, cringe, jump, laugh, zoom and pause —
 * triggered by meaningful interaction (state changes, taps, voice turns).
 *
 * States: idle, user_speaking, ai_thinking, ai_responding, concerned, curious.
 */
import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

const STUDIO_TRACE = 0.16;
const BADGE_DARK = '#0c0d14';
const FLOOR_Y = -1.78;
const WHITE = new THREE.Color('#ffffff');

// coil = spiral spring tension (lower = wound tighter), opacity = how solid the orb reads.
const STATE_PARAMS = {
  idle:          { distort: 0.34, speed: 1.0, scalePulse: 0.035, haloOpacity: 0,    restScale: 1.00, bubbles: 0,   tilt: 0, lean: 0, emissive: 0.30, coil: 1.00, opacity: 0.82 },
  user_speaking: { distort: 0.55, speed: 2.6, scalePulse: 0.05,  haloOpacity: 0,    restScale: 1.03, bubbles: 0,   tilt: 0, lean: 0, emissive: 0.36, coil: 0.90, opacity: 0.74 },
  ai_thinking:   { distort: 0.62, speed: 1.4, scalePulse: 0.03,  haloOpacity: 0.45, restScale: 0.86, bubbles: 1,   tilt: 0, lean: 0, emissive: 0.46, coil: 0.74, opacity: 0.56 },
  ai_responding: { distort: 0.48, speed: 2.1, scalePulse: 0.06,  haloOpacity: 0.14, restScale: 1.04, bubbles: 0,   tilt: 0, lean: 0, emissive: 0.40, coil: 1.10, opacity: 0.94 },
  concerned:     { distort: 0.26, speed: 0.5, scalePulse: 0.055, haloOpacity: 0.34, restScale: 0.95, bubbles: 0.4, tilt: 0, lean: 0, emissive: 0.50, coil: 0.68, opacity: 0.92 },
  curious:       { distort: 0.40, speed: 1.9, scalePulse: 0.03,  haloOpacity: 0.10, restScale: 1.10, bubbles: 0,   tilt: 1, lean: 1, emissive: 0.38, coil: 1.25, opacity: 0.70 },
};

const CONCERNED_HEX = '#D97706';

// coil multiplies the spiral spring for that moment (wind up before a hop, stretch when lengthening).
const GESTURES = {
  fold:     { sx: 1.30, sy: 0.40, sz: 1.30, dur: 0.60, glow: 0.02, coil: 0.6 },
  expand:   { sx: 1.36, sy: 1.36, sz: 1.36, dur: 0.65, glow: 0.14, coil: 1.1 },
  shrink:   { sx: 0.62, sy: 0.62, sz: 0.62, dur: 0.60, glow: -0.06, coil: 0.8 },
  lengthen: { sx: 0.66, sy: 1.50, sz: 0.66, dur: 0.65, glow: 0.05, coil: 1.4 },
  cringe:   { sx: 0.78, sy: 0.70, sz: 0.78, dur: 0.42, glow: -0.12, coil: 0.6, shake: true },
  jump:     { sx: 1,    sy: 1,    sz: 1,    dur: 0.60, glow: 0.12, coil: 1, hop: true },
  laugh:    { sx: 1,    sy: 1,    sz: 1,    dur: 1.05, glow: 0.18, coil: 1, jiggle: true },
  zoom:     { sx: 1.12, sy: 1.12, sz: 1.12, dur: 1.10, glow: 0.16, coil: 1.15, zoom: true },
  pause:    { sx: 1,    sy: 1,    sz: 1,    dur: 1.40, glow: -0.04, coil: 1, pause: true },
};
const GESTURE_WEIGHTS = {
  idle:          { fold: 1,   expand: 1,   shrink: 1,   lengthen: 1,   cringe: 0.3, jump: 0.7, laugh: 0.9, zoom: 0.5, pause: 0.6 },
  user_speaking: { fold: 0.2, expand: 0.4, shrink: 0.2, lengthen: 0.3, cringe: 0.1, jump: 0.3, laugh: 0.3, zoom: 0.4, pause: 0.1 },
  ai_thinking:   { fold: 0.3, expand: 0.1, shrink: 0.4, lengthen: 0.2, cringe: 0.1, jump: 0.1, laugh: 0.1, zoom: 0.1, pause: 0.8 },
  ai_responding: { fold: 0.3, expand: 0.6, shrink: 0.2, lengthen: 0.4, cringe: 0.2, jump: 0.7, laugh: 1.1, zoom: 0.8, pause: 0.2 },
  concerned:     { fold: 0.4, expand: 0.1, shrink: 0.5, lengthen: 0.1, cringe: 1.4, jump: 0.05,laugh: 0.05,zoom: 0.1, pause: 1.0 },
  curious:       { fold: 0.4, expand: 0.7, shrink: 0.2, lengthen: 0.9, cringe: 0.2, jump: 0.5, laugh: 0.4, zoom: 1.0, pause: 0.3 },
};
const GLOW = {
  idle:          { dist: 0.30, op: 0.30 },
  user_speaking: { dist: 0.44, op: 0.42 },
  ai_thinking:   { dist: 0.18, op: 0.50 },
  ai_responding: { dist: 0.52, op: 0.46 },
  concerned:     { dist: 0.14, op: 0.55 },
  curious:       { dist: 0.38, op: 0.40 },
};
// Recognizable reaction the instant the companion enters a new state.
const STATE_REACTION = { ai_thinking: 'fold', ai_responding: 'zoom', curious: 'lengthen', concerned: 'cringe', user_speaking: 'jump' };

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

// Small procedurally-drawn marbled swirl (blues with gold/crimson/magenta veins) — no image download.
let marbleTexture = null;
function getMarbleTexture() {
  if (marbleTexture) return marbleTexture;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 256, 128);
  bg.addColorStop(0, '#dbe8ff'); bg.addColorStop(0.5, '#ffffff'); bg.addColorStop(1, '#cfe0ff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  const veins = ['#7aa7ff', '#3d6bff', '#a8f0ff', '#ffc46b', '#ff7a8a', '#d98bff', '#5b8cff', '#ffffff'];
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    const amp = 6 + Math.random() * 22, freq = 0.02 + Math.random() * 0.05, ph = Math.random() * 6, y0 = Math.random() * 128;
    for (let x = 0; x <= 256; x += 4) {
      const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.3 + ph) * amp * 0.3;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = veins[i % veins.length];
    ctx.globalAlpha = 0.35 + Math.random() * 0.45;
    ctx.lineWidth = 1 + Math.random() * 5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  marbleTexture = new THREE.CanvasTexture(c);
  marbleTexture.wrapS = marbleTexture.wrapT = THREE.RepeatWrapping;
  return marbleTexture;
}

function makeSpiralGeometry() {
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const a = t * Math.PI * 3.2;
    const r = 0.44 * (1 - t * 0.5);
    pts.push(new THREE.Vector3(Math.cos(a) * r, -0.8 - t * 0.9, Math.sin(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.07, 10, false);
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
      m.material.opacity = lerp(m.material.opacity, amount * 0.5, delta * 2.2);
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
  const coreRef = useRef(null);
  const spiralRef = useRef(null);
  const spiralMatRef = useRef(null);
  const haloRef = useRef(null);
  const glowRef = useRef(null);
  const poolRef = useRef(null);
  const mirrorOrbRef = useRef(null);
  const mirrorSpiralRef = useRef(null);
  const paramsRef = useRef({ distort: 0.34, haloOpacity: 0, restScale: 1, emissive: 0.3, coil: 1, opacity: 0.82, zoomZ: 0 });
  const glowP = useRef({ dist: 0.3, op: 0 });
  const pokeRef = useRef(0);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const tRef = useRef(0);
  const lensColor = useRef(new THREE.Color(moodColorHex));
  const glowColor = useRef(new THREE.Color(moodColorHex));
  const moodTmp = useRef(new THREE.Color());
  const studioTmp = useRef(new THREE.Color());
  const morphSeed = useRef({ fx: rand(0.5, 0.9), fy: rand(0.5, 0.9), fz: rand(0.5, 0.9), px: rand(0, 6), py: rand(0, 6), pz: rand(0, 6), nextReseed: rand(7, 12) });
  const gestureRef = useRef({ name: null, t: 0, duration: 0 });
  const nextGestureAt = useRef(rand(4, 8));
  const prevState = useRef(state);
  const spiralGeo = useMemo(makeSpiralGeometry, []);
  const marble = useMemo(getMarbleTexture, []);

  const triggerGesture = (name) => {
    gestureRef.current = { name, t: 0, duration: GESTURES[name].dur };
    nextGestureAt.current = tRef.current + rand(5, 10);
  };

  const effectiveMoodHex = state === 'concerned' ? CONCERNED_HEX : moodColorHex;
  moodTmp.current.set(effectiveMoodHex);
  studioTmp.current.set(studioColorHex || effectiveMoodHex);
  lensColor.current.copy(moodTmp.current).lerp(studioTmp.current, STUDIO_TRACE).lerp(WHITE, 0.5);
  glowColor.current.set(effectiveMoodHex);

  useFrame((_, delta) => {
    const target = STATE_PARAMS[state] || STATE_PARAMS.idle;
    const p = paramsRef.current;
    const ease = reducedMotion ? 1 : Math.min(1, delta * 2.4);
    const colorEase = reducedMotion ? 1 : Math.min(1, delta * 1.8);
    if (prevState.current !== state) {
      prevState.current = state;
      if (!reducedMotion && STATE_REACTION[state]) triggerGesture(STATE_REACTION[state]);
    }
    pokeRef.current = Math.max(0, pokeRef.current - delta * 0.9);
    const poke = reducedMotion ? 0 : pokeRef.current;

    // Gestures
    let gScaleX = 1, gScaleY = 1, gScaleZ = 1, gPosY = 0, gRotZ = 0, gGlow = 0, gCoil = 1, gZoom = 0, timeScale = 1;
    if (!reducedMotion) {
      const g = gestureRef.current;
      if (g.name) {
        g.t += delta;
        if (g.t >= g.duration) g.name = null;
      } else if (tRef.current > nextGestureAt.current) {
        triggerGesture(pickGesture(state));
      }
      const active = gestureRef.current;
      if (active.name) {
        const gdef = GESTURES[active.name];
        const progress = Math.min(1, active.t / gdef.dur);
        const envelope = Math.sin(Math.PI * progress);
        if (gdef.hop) {
          // Wind the spiral down like a spring, then launch.
          const air = progress < 0.25 ? 0 : Math.sin(Math.PI * ((progress - 0.25) / 0.75));
          gPosY = air * 0.4;
          gCoil = progress < 0.25 ? lerp(1, 0.55, progress / 0.25) : lerp(0.55, 1.3, air);
          const squash = progress < 0.25 ? lerp(1, 0.78, progress / 0.25) : lerp(0.78, 1.12, air);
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
          gCoil = lerp(1, gdef.coil, envelope);
        }
        if (gdef.zoom) gZoom = envelope * 0.9;
        if (gdef.pause) timeScale = 1 - envelope * 0.92;
        if (gdef.shake) gRotZ = Math.sin(active.t * 36) * envelope * 0.14;
        gGlow = gdef.glow * envelope;
      }
    }
    tRef.current += delta * timeScale;

    p.distort = lerp(p.distort, (target.distort + (state === 'user_speaking' ? volume * 0.3 : 0) + poke * 0.5) * (0.4 + 0.6 * timeScale), ease);
    p.haloOpacity = lerp(p.haloOpacity, target.haloOpacity, ease);
    p.restScale = lerp(p.restScale, target.restScale, ease);
    p.emissive = lerp(p.emissive, target.emissive + poke * 0.2 + gGlow, ease);
    p.coil = lerp(p.coil, target.coil * gCoil, Math.min(1, delta * 6));
    p.zoomZ = lerp(p.zoomZ, gZoom, Math.min(1, delta * 5));
    // Drifts between opaque and semi-translucent; turning inward shows the glowing core.
    const opacityTarget = reducedMotion ? target.opacity : Math.min(1, target.opacity + Math.sin(tRef.current * 0.35) * 0.1);
    p.opacity = lerp(p.opacity, opacityTarget, ease * 0.6);

    if (!reducedMotion) marble.offset.x += delta * 0.025 * timeScale;

    if (materialRef.current) {
      materialRef.current.distort = Math.min(1, p.distort);
      materialRef.current.emissiveIntensity = p.emissive * 0.55;
      materialRef.current.opacity = p.opacity;
      materialRef.current.color.lerp(lensColor.current, colorEase);
      materialRef.current.emissive.lerp(glowColor.current, colorEase);
    }
    if (spiralMatRef.current) {
      spiralMatRef.current.color.lerp(lensColor.current, colorEase);
      spiralMatRef.current.emissive.lerp(glowColor.current, colorEase);
      spiralMatRef.current.emissiveIntensity = p.emissive * 0.5;
    }
    if (haloRef.current) haloRef.current.material.color.lerp(glowColor.current, colorEase);

    if (!reducedMotion && tRef.current > morphSeed.current.nextReseed) {
      morphSeed.current = {
        fx: rand(0.45, 0.95), fy: rand(0.45, 0.95), fz: rand(0.45, 0.95),
        px: rand(0, 6), py: rand(0, 6), pz: rand(0, 6),
        nextReseed: tRef.current + rand(7, 13),
      };
    }

    const mesh = meshRef.current;
    if (mesh) {
      if (!reducedMotion) {
        const spin = (0.05 + poke * 1.2) * timeScale;
        mesh.rotation.y += delta * spin;
        mesh.rotation.x += delta * spin * 0.3;
        const tiltTarget = target.tilt ? Math.sin(tRef.current * 1.8) * 0.17 : 0;
        mesh.rotation.z = lerp(mesh.rotation.z, tiltTarget, ease) + gRotZ;
        const leanTarget = (target.lean ? 0.08 + Math.sin(tRef.current * 1.1) * 0.04 : 0) + p.zoomZ;
        mesh.position.z = lerp(mesh.position.z, leanTarget, ease);
        mesh.position.y = lerp(mesh.position.y, gPosY, Math.min(1, delta * 10));

        const seed = morphSeed.current;
        const breathe = p.restScale + Math.sin(tRef.current * 1.3) * target.scalePulse
          + (state === 'ai_responding' ? volume * 0.1 : 0) + poke * 0.08;
        const axisWobble = 0.10 + poke * 0.1;
        mesh.scale.set(
          (breathe + Math.sin(tRef.current * seed.fx + seed.px) * axisWobble) * gScaleX,
          (breathe + Math.sin(tRef.current * seed.fy + seed.py) * axisWobble) * gScaleY,
          (breathe + Math.sin(tRef.current * seed.fz + seed.pz) * axisWobble) * gScaleZ,
        );
      } else {
        mesh.rotation.y += delta * 0.03;
        mesh.scale.setScalar(p.restScale);
      }
      const s = mesh.scale;
      const avg = (s.x + s.y + s.z) / 3;

      if (coreRef.current) {
        coreRef.current.position.copy(mesh.position);
        coreRef.current.scale.setScalar(avg * 0.5);
        coreRef.current.material.opacity = (1 - p.opacity) * 0.9 + 0.1;
        coreRef.current.material.color.lerp(glowColor.current, colorEase);
      }
      if (spiralRef.current) {
        const sp = spiralRef.current;
        sp.position.set(mesh.position.x, mesh.position.y, mesh.position.z);
        sp.scale.set(avg, avg * p.coil, avg);
        if (!reducedMotion) {
          sp.rotation.y += delta * (0.45 + poke * 1.5) * timeScale;
          sp.rotation.z = Math.sin(tRef.current * 0.7) * 0.07 + gRotZ * 0.5;
        }
      }
      if (glowRef.current) {
        const gt = GLOW[state] || GLOW.idle;
        const gp = glowP.current;
        gp.dist = lerp(gp.dist, gt.dist + Math.max(0, gGlow) * 0.8 + poke * 0.15, ease);
        gp.op = lerp(gp.op, Math.max(0, gt.op + gGlow * 1.2 + poke * 0.12), ease);
        const pulse = reducedMotion ? 0 : Math.sin(tRef.current * (state === 'concerned' ? 0.9 : 2)) * 0.04;
        glowRef.current.scale.set(s.x * 2.3 * (1 + gp.dist + pulse), s.y * 2.3 * (1 + gp.dist + pulse), 1);
        glowRef.current.position.set(0, mesh.position.y, mesh.position.z);
        glowRef.current.material.opacity = gp.op;
        glowRef.current.material.color.lerp(glowColor.current, colorEase);
        if (poolRef.current) {
          // Light pool on the floor dims and spreads as it hops away.
          poolRef.current.material.opacity = gp.op * 0.55 * (1 - mesh.position.y * 0.8);
          poolRef.current.scale.set(2.6 * (1 + gp.dist) * (1 + mesh.position.y * 0.6), 0.32, 1);
          poolRef.current.material.color.lerp(glowColor.current, colorEase);
        }
      }
      if (mirrorOrbRef.current) {
        mirrorOrbRef.current.position.copy(mesh.position);
        mirrorOrbRef.current.scale.copy(s);
        mirrorOrbRef.current.material.color.lerp(glowColor.current, colorEase);
      }
      if (mirrorSpiralRef.current && spiralRef.current) {
        mirrorSpiralRef.current.position.copy(spiralRef.current.position);
        mirrorSpiralRef.current.scale.copy(spiralRef.current.scale);
        mirrorSpiralRef.current.rotation.copy(spiralRef.current.rotation);
        mirrorSpiralRef.current.material.color.lerp(glowColor.current, colorEase);
      }
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = p.haloOpacity;
      haloRef.current.rotation.z += delta * (state === 'ai_thinking' || state === 'concerned' ? 0.12 : 0.6);
    }
  });

  const onDown = (e) => {
    if (!interactive) return;
    e.stopPropagation();
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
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
      <sprite ref={glowRef} renderOrder={-2}>
        <spriteMaterial map={getGlowTexture()} color={glowColor.current} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite ref={poolRef} position={[0, FLOOR_Y, 0]} renderOrder={-2}>
        <spriteMaterial map={getGlowTexture()} color={glowColor.current} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      {/* Faint mirrored reflection below (squashed, like a glossy floor). */}
      <group position={[0, FLOOR_Y, 0]} scale={[1, -0.45, 1]}>
        <group position={[0, -FLOOR_Y, 0]}>
          <mesh ref={mirrorOrbRef} renderOrder={-1}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshBasicMaterial color={glowColor.current} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh ref={mirrorSpiralRef} geometry={spiralGeo} renderOrder={-1}>
            <meshBasicMaterial color={glowColor.current} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      </group>
      {/* Inner glowing core — shows through when the orb turns translucent. */}
      <mesh ref={coreRef} renderOrder={0}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial color={glowColor.current} transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh ref={spiralRef} geometry={spiralGeo} renderOrder={1}>
        <meshPhysicalMaterial
          ref={spiralMatRef}
          map={marble}
          color={lensColor.current}
          roughness={0.25}
          metalness={0.15}
          clearcoat={1}
          iridescence={1}
          iridescenceIOR={1.4}
          emissive={glowColor.current}
          emissiveIntensity={0.25}
        />
      </mesh>
      <mesh
        ref={meshRef}
        renderOrder={2}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerOut={onUp}
      >
        <icosahedronGeometry args={[1, 6]} />
        <MeshDistortMaterial
          ref={materialRef}
          map={marble}
          color={lensColor.current}
          roughness={0.18}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.12}
          iridescence={1}
          iridescenceIOR={1.35}
          iridescenceThicknessRange={[120, 700]}
          transparent
          opacity={paramsRef.current.opacity}
          distort={paramsRef.current.distort}
          speed={activeTarget.speed}
          emissive={glowColor.current}
          emissiveIntensity={paramsRef.current.emissive}
        />
      </mesh>
      <mesh ref={haloRef} rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[1.35, 0.03, 16, 64]} />
        <meshBasicMaterial color={glowColor.current} transparent opacity={0} />
      </mesh>
      <ThinkingBubbles amount={reducedMotion ? 0 : activeTarget.bubbles} color={glowColor.current} />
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
        camera={{ position: [0, -0.5, 5.4], fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        dpr={[1, 1.5]}
      >
        <ambientLight intensity={0.6} />
        <pointLight position={[2.2, 2.2, 2.5]} intensity={1.8} color={effectiveMoodHex} />
        <pointLight position={[-2.2, -1.4, -2]} intensity={0.7} color={studioColorHex} />
        <pointLight position={[0, 0.6, 3.5]} intensity={0.9} color="#ffffff" />
        <pointLight position={[-1.8, 1.8, 1.5]} intensity={0.6} color="#ff9ad5" />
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
