/**
 * CompanionScene — the companion as a free-flowing luminous particle cloud.
 *
 * One construct, never one shape: thousands of glowing motes with a dense
 * bright core that swirl, fold, stretch and breathe, while a share of them
 * drift outward and dissolve into the page before re-forming — so it reads
 * as part of the system itself, never a bordered character.
 *
 * All motion runs in a vertex shader (one draw call) for battery efficiency.
 * Gestures (fold, expand, shrink, lengthen, cringe, jump, laugh, zoom, pause)
 * are triggered by state changes, taps and voice turns.
 *
 * States: idle, user_speaking, ai_thinking, ai_responding, concerned, curious.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const BADGE_DARK = '#0c0d14';
const CONCERNED_HEX = '#D97706';

// spread = cloud size, swirl = rotation flow, turb = turbulence/lobing, diffuse = share of motes dissolving outward.
const STATE_PARAMS = {
  idle:          { spread: 1.00, swirl: 0.35, turb: 0.55, diffuse: 0.22, bright: 0.85, stretch: [1, 1, 1] },
  user_speaking: { spread: 1.08, swirl: 0.70, turb: 0.85, diffuse: 0.26, bright: 1.00, stretch: [1.05, 0.95, 1.05] },
  ai_thinking:   { spread: 0.78, swirl: 1.30, turb: 0.40, diffuse: 0.12, bright: 0.95, stretch: [1, 1, 1] },
  ai_responding: { spread: 1.18, swirl: 0.60, turb: 0.75, diffuse: 0.34, bright: 1.10, stretch: [1.1, 1, 1.1] },
  concerned:     { spread: 0.86, swirl: 0.18, turb: 0.30, diffuse: 0.08, bright: 0.90, stretch: [0.95, 0.88, 0.95] },
  curious:       { spread: 1.05, swirl: 0.55, turb: 0.65, diffuse: 0.24, bright: 1.00, stretch: [0.85, 1.3, 0.85] },
};

const GESTURES = {
  fold:     { s: [1.35, 0.45, 1.35], spread: 1,    dur: 0.7 },
  expand:   { s: [1, 1, 1],          spread: 1.45, dur: 0.75 },
  shrink:   { s: [1, 1, 1],          spread: 0.55, dur: 0.65 },
  lengthen: { s: [0.6, 1.65, 0.6],   spread: 1,    dur: 0.75 },
  cringe:   { s: [0.85, 0.75, 0.85], spread: 0.7,  dur: 0.5, shake: true },
  jump:     { s: [1, 1, 1],          spread: 1,    dur: 0.65, hop: true },
  laugh:    { s: [1, 1, 1],          spread: 1.05, dur: 1.1, jiggle: true },
  zoom:     { s: [1, 1, 1],          spread: 1.3,  dur: 1.1, zoom: true },
  pause:    { s: [1, 1, 1],          spread: 0.95, dur: 1.4, pause: true },
};
const GESTURE_WEIGHTS = {
  idle:          { fold: 1,   expand: 1,   shrink: 0.8, lengthen: 1,   cringe: 0.2, jump: 0.6, laugh: 0.8, zoom: 0.5, pause: 0.6 },
  user_speaking: { fold: 0.2, expand: 0.5, shrink: 0.2, lengthen: 0.3, cringe: 0.1, jump: 0.3, laugh: 0.3, zoom: 0.4, pause: 0.1 },
  ai_thinking:   { fold: 0.4, expand: 0.1, shrink: 0.5, lengthen: 0.2, cringe: 0.1, jump: 0.1, laugh: 0.1, zoom: 0.1, pause: 0.8 },
  ai_responding: { fold: 0.3, expand: 0.7, shrink: 0.2, lengthen: 0.4, cringe: 0.1, jump: 0.6, laugh: 1.0, zoom: 0.8, pause: 0.2 },
  concerned:     { fold: 0.5, expand: 0.1, shrink: 0.6, lengthen: 0.1, cringe: 1.3, jump: 0.05,laugh: 0.05,zoom: 0.1, pause: 1.0 },
  curious:       { fold: 0.4, expand: 0.7, shrink: 0.2, lengthen: 0.9, cringe: 0.2, jump: 0.5, laugh: 0.4, zoom: 1.0, pause: 0.3 },
};
const STATE_REACTION = { ai_thinking: 'fold', ai_responding: 'zoom', curious: 'lengthen', concerned: 'cringe', user_speaking: 'jump' };

const VERT = `
uniform float uTime, uSize, uPixelRatio, uSpread, uSwirl, uTurb, uDiffuse, uOpacity, uLift, uJitter, uRepel;
uniform vec3 uStretch;
uniform vec2 uPointer;
attribute vec3 aHome;
attribute vec4 aSeed;
varying float vAlpha;
varying float vMix;
void main() {
  vec3 p = aHome * uSpread;
  float r = length(aHome);
  float ang = uSwirl * uTime * (0.35 + aSeed.y * 0.6) / (0.35 + length(p.xz));
  float c = cos(ang), s = sin(ang);
  p.xz = mat2(c, -s, s, c) * p.xz;
  float t = uTime * (0.25 + aSeed.x * 0.5);
  p += uTurb * 0.28 * vec3(
    sin(t + aSeed.z * 6.283 + p.y * 2.0),
    sin(t * 1.3 + aSeed.w * 6.283 + p.x * 2.0),
    cos(t * 0.9 + aSeed.x * 6.283 + p.z * 2.0));
  float lobe = sin(p.x * 2.1 + uTime * 0.45) * sin(p.y * 1.7 - uTime * 0.38) * sin(p.z * 1.9 + uTime * 0.3);
  p *= 1.0 + lobe * 0.35 * uTurb;
  p *= uStretch;
  vec2 dd = p.xy - uPointer;
  float fr = uRepel * exp(-dot(dd, dd) * 2.5);
  p.xy += normalize(dd + vec2(0.0001)) * fr * 0.9;
  p += uJitter * vec3(sin(uTime * 40.0 + aSeed.x * 20.0), cos(uTime * 37.0 + aSeed.y * 20.0), 0.0) * 0.05;
  float drifter = step(1.0 - uDiffuse, aSeed.z);
  float life = fract(uTime * 0.07 * (0.5 + aSeed.y) + aSeed.w);
  vec3 dir = normalize(aHome + vec3(0.0001));
  p += drifter * dir * life * 2.4;
  p.y += drifter * life * 0.7 + uLift;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float core = 1.0 - smoothstep(0.0, 1.3, r);
  gl_PointSize = uSize * uPixelRatio * (0.45 + aSeed.x * 0.9) * (1.0 + core * 0.5) / -mv.z;
  float fade = drifter * (1.0 - life) * (1.0 - life) + (1.0 - drifter) * (0.3 + core * 0.35);
  vAlpha = uOpacity * fade;
  vMix = aSeed.y;
}`;

const FRAG = `
uniform vec3 uColor, uColorB, uColorC;
varying float vAlpha;
varying float vMix;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  a *= a;
  vec3 tint = vMix < 0.5 ? uColorB : uColorC;
  vec3 col = mix(uColor, tint, smoothstep(0.55, 1.0, fract(vMix * 7.0)) * 0.6);
  col += pow(a, 4.0) * 0.6;
  gl_FragColor = vec4(col, a * vAlpha);
}`;

let glowTexture = null;
function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

function makeCloud(count) {
  const home = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const u = Math.random(), v = Math.random();
    const theta = u * Math.PI * 2, phi = Math.acos(2 * v - 1);
    const r = Math.pow(Math.random(), 1.25) * 1.45;
    home[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    home[i * 3 + 1] = r * Math.cos(phi);
    home[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('aHome', new THREE.BufferAttribute(home, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
  return geo;
}

function pickGesture(state) {
  const entries = Object.entries(GESTURE_WEIGHTS[state] || GESTURE_WEIGHTS.idle);
  let r = Math.random() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [name, w] of entries) { if (r < w) return name; r -= w; }
  return entries[0][0];
}
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

function ParticleCloud({ state = 'idle', volume = 0, moodColorHex = '#2563EB', studioColorHex, reducedMotion = false, pokeKey = 0, density = 1, pointerRef }) {
  const { gl } = useThree();
  const pointsRef = useRef(null);
  const glowRef = useRef(null);
  const count = Math.round((reducedMotion ? 1400 : 2600) * density);
  const geo = useMemo(() => makeCloud(count), [count]);
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uSize: { value: 34 }, uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
    uSpread: { value: 1 }, uSwirl: { value: 0.35 }, uTurb: { value: 0.55 }, uDiffuse: { value: 0.2 },
    uOpacity: { value: 0 }, uLift: { value: 0 }, uJitter: { value: 0 }, uRepel: { value: 0 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uStretch: { value: new THREE.Vector3(1, 1, 1) },
    uColor: { value: new THREE.Color(moodColorHex) },
    uColorB: { value: new THREE.Color('#8BE9FF') },
    uColorC: { value: new THREE.Color('#FF8AD8') },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [gl]);
  const target = useRef(new THREE.Color(moodColorHex));
  const tRef = useRef(0);
  const gestureRef = useRef({ name: null, t: 0 });
  const nextGestureAt = useRef(rand(4, 8));
  const prevState = useRef(state);
  const pokeRef = useRef(0);
  const p = useRef({ spread: 1, swirl: 0.35, turb: 0.55, diffuse: 0.2, bright: 0, sx: 1, sy: 1, sz: 1, zoom: 0 });

  const effectiveHex = state === 'concerned' ? CONCERNED_HEX : moodColorHex;
  target.current.set(effectiveHex).lerp(new THREE.Color(studioColorHex || effectiveHex), 0.15);

  const trigger = (name) => {
    gestureRef.current = { name, t: 0 };
    nextGestureAt.current = tRef.current + rand(5, 10);
  };

  useEffect(() => {
    if (!pokeKey || reducedMotion) return;
    trigger(pokeRef.current > 0.6 ? 'cringe' : (Math.random() < 0.6 ? 'laugh' : 'jump'));
    pokeRef.current = Math.min(1, pokeRef.current + 0.5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pokeKey]);

  useFrame((_, delta) => {
    const st = STATE_PARAMS[state] || STATE_PARAMS.idle;
    const q = p.current;
    const ease = reducedMotion ? 1 : Math.min(1, delta * 2.2);
    if (prevState.current !== state) {
      prevState.current = state;
      if (!reducedMotion && STATE_REACTION[state]) trigger(STATE_REACTION[state]);
    }
    pokeRef.current = Math.max(0, pokeRef.current - delta * 0.9);

    let gs = [1, 1, 1], gSpread = 1, lift = 0, jitter = 0, timeScale = 1, zoom = 0;
    if (!reducedMotion) {
      const g = gestureRef.current;
      if (g.name) { g.t += delta; if (g.t >= GESTURES[g.name].dur) g.name = null; }
      else if (tRef.current > nextGestureAt.current) trigger(pickGesture(state));
      if (g.name) {
        const d = GESTURES[g.name];
        const prog = Math.min(1, g.t / d.dur);
        const env = Math.sin(Math.PI * prog);
        gs = d.s.map((v) => lerp(1, v, env));
        gSpread = lerp(1, d.spread, env);
        if (d.hop) {
          const air = prog < 0.25 ? 0 : Math.sin(Math.PI * ((prog - 0.25) / 0.75));
          lift = air * 0.5;
          const squash = prog < 0.25 ? lerp(1, 0.75, prog / 0.25) : lerp(0.75, 1.15, air);
          gs = [2 - squash, squash, 2 - squash];
        }
        if (d.jiggle) {
          const wob = Math.sin(g.t * 18) * env * 0.12;
          gs = [1 + wob, 1 - wob * 0.7, 1 + wob];
          lift = Math.abs(Math.sin(g.t * 18)) * env * 0.08;
        }
        if (d.shake) jitter = env;
        if (d.zoom) zoom = env;
        if (d.pause) timeScale = 1 - env * 0.9;
      }
    }
    tRef.current += delta * timeScale;
    const breathe = reducedMotion ? 0 : Math.sin(tRef.current * 1.1) * 0.04;
    const voiceBoost = (state === 'user_speaking' || state === 'ai_responding') ? volume * 0.35 : 0;

    q.spread = lerp(q.spread, st.spread * gSpread + breathe + voiceBoost + pokeRef.current * 0.15, ease);
    q.swirl = lerp(q.swirl, st.swirl + pokeRef.current * 1.5, ease);
    q.turb = lerp(q.turb, st.turb + voiceBoost + pokeRef.current * 0.4, ease);
    q.diffuse = lerp(q.diffuse, st.diffuse, ease * 0.5);
    q.bright = lerp(q.bright, st.bright + pokeRef.current * 0.2, ease);
    q.sx = lerp(q.sx, st.stretch[0] * gs[0], Math.min(1, delta * 6));
    q.sy = lerp(q.sy, st.stretch[1] * gs[1], Math.min(1, delta * 6));
    q.sz = lerp(q.sz, st.stretch[2] * gs[2], Math.min(1, delta * 6));
    q.zoom = lerp(q.zoom, zoom, Math.min(1, delta * 4));

    const u = pointsRef.current ? pointsRef.current.material.uniforms : uniforms;
    u.uTime.value = reducedMotion ? tRef.current * 0.2 : tRef.current;
    u.uSpread.value = q.spread * (1 + q.zoom * 0.25);
    u.uSwirl.value = q.swirl;
    u.uTurb.value = q.turb;
    u.uDiffuse.value = q.diffuse;
    u.uOpacity.value = q.bright;
    u.uLift.value = lerp(u.uLift.value, lift, Math.min(1, delta * 10));
    u.uJitter.value = jitter;
    // Motes part around your finger/cursor, then drift back.
    const ptr = pointerRef?.current;
    const near = !reducedMotion && ptr && performance.now() - ptr.ts < 700;
    if (near) u.uPointer.value.lerp(new THREE.Vector2(ptr.x, ptr.y), Math.min(1, delta * 12));
    u.uRepel.value = lerp(u.uRepel.value, near ? 1 : 0, Math.min(1, delta * (near ? 6 : 1.5)));
    u.uStretch.value.set(q.sx, q.sy, q.sz);
    u.uColor.value.lerp(target.current, reducedMotion ? 1 : Math.min(1, delta * 1.6));

    if (glowRef.current) {
      const gsz = 2.6 * q.spread * (1 + q.zoom * 0.3);
      glowRef.current.scale.set(gsz * q.sx, gsz * q.sy, 1);
      glowRef.current.position.y = u.uLift.value;
      glowRef.current.material.opacity = 0.32 * q.bright;
      glowRef.current.material.color.copy(u.uColor.value);
    }
  });

  return (
    <>
      <sprite ref={glowRef}>
        <spriteMaterial map={getGlowTexture()} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <points ref={pointsRef} geometry={geo} frustumCulled={false}>
        <shaderMaterial
          vertexShader={VERT}
          fragmentShader={FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </>
  );
}

// Renders only as often as needed: 60fps active, 30fps resting/low-power, 15fps reduced motion.
function FrameDriver({ fps }) {
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => {
    let raf, last = 0;
    const step = (now) => {
      raf = requestAnimationFrame(step);
      if (now - last >= 1000 / fps - 2) { last = now; invalidate(); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [fps, invalidate]);
  return null;
}

export function CompanionCanvas({
  state = 'idle', volume = 0, moodColorHex = '#2563EB', studioColorHex = '#2563EB',
  reducedMotion = false, interactive = true, pokeKey = 0, idle = false, lowPower = false,
  size = 96, className = '', style, onClick, testId,
}) {
  const [localPoke, setLocalPoke] = useState(0);
  const boxRef = useRef(null);
  const pointerRef = useRef({ x: 9, y: 9, ts: 0 });

  useEffect(() => {
    if (reducedMotion) return undefined;
    const onMove = (e) => {
      const el = boxRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
      const halfH = 5 * Math.tan((22.5 * Math.PI) / 180);
      pointerRef.current = { x: (nx * 2 - 1) * halfH * (r.width / r.height), y: -(ny * 2 - 1) * halfH, ts: performance.now() };
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
    };
  }, [reducedMotion]);

  const fps = reducedMotion ? 15 : (idle || lowPower ? 30 : 60);
  return (
    <div
      ref={boxRef}
      className={className}
      aria-hidden="true"
      style={{
        width: size, height: size, touchAction: interactive ? 'none' : 'pan-x pan-y',
        // Soft radial mask so the cloud dissolves into the page — no edges, no box.
        WebkitMaskImage: 'radial-gradient(closest-side, #000 55%, transparent 100%)',
        maskImage: 'radial-gradient(closest-side, #000 55%, transparent 100%)',
        ...style,
      }}
      onClick={onClick}
      onPointerDown={interactive ? () => setLocalPoke((n) => n + 1) : undefined}
      data-testid={testId}
      data-fps={fps}
    >
      <Canvas
        frameloop="demand"
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
        dpr={lowPower ? 1 : [1, 1.5]}
        style={interactive ? undefined : { pointerEvents: 'none' }}
      >
        <FrameDriver fps={fps} />
        <ParticleCloud
          state={state} volume={volume} moodColorHex={moodColorHex} studioColorHex={studioColorHex}
          reducedMotion={reducedMotion} pokeKey={pokeKey + localPoke}
          density={lowPower ? 0.45 : 1} pointerRef={pointerRef}
        />
      </Canvas>
    </div>
  );
}

export default CompanionCanvas;
export { BADGE_DARK };
