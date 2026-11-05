/**
 * CompanionScene — the "Liquid Chrome" 3D companion mesh + canvas, shared
 * between the roaming FloatingCompanion and the massive Presence Layer.
 * Built with @react-three/fiber + drei's MeshTransmissionMaterial.
 *
 * `state` drives five visible states, no status text needed:
 *   idle          — slow hypnotic breathing glow
 *   user_speaking — sharp ripples expanding with live mic volume
 *   ai_thinking   — softens and pulls inward, small bubbles gently rise
 *                   and gather around it, warmly glowing — no spinning
 *   ai_responding — undulates like a soundwave, casts soft light pulses
 *   concerned     — "something worth pausing on": a warmer, more serious
 *                   tone and a slower, deliberate pulse — caring, not
 *                   alarming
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
import { MeshTransmissionMaterial, Environment, Trail } from '@react-three/drei';
import * as THREE from 'three';

// studioTrace — how much of the active studio's accent is allowed through
// as a minor trace in the companion's own mood-driven color. Kept low on
// purpose: mood must always read as dominant.
const STUDIO_TRACE = 0.16;

const STATE_PARAMS = {
  idle:          { distortion: 0.26, temporalDistortion: 0.10, rotSpeed: 0.06, scalePulse: 0.020, haloOpacity: 0,    restScale: 1.00, bubbles: 0 },
  user_speaking: { distortion: 0.50, temporalDistortion: 0.40, rotSpeed: 0.14, scalePulse: 0.025, haloOpacity: 0,    restScale: 1.00, bubbles: 0 },
  // Thinking: pulls inward (smaller rest scale), no spin, warm halo, bubbles rise.
  ai_thinking:   { distortion: 0.10, temporalDistortion: 0.06, rotSpeed: 0.015, scalePulse: 0.018, haloOpacity: 0.45, restScale: 0.90, bubbles: 1 },
  ai_responding: { distortion: 0.42, temporalDistortion: 0.26, rotSpeed: 0.20, scalePulse: 0.035, haloOpacity: 0.14, restScale: 1.00, bubbles: 0 },
  // Concerned: slower, deliberate, warm — "let's sit with this together".
  concerned:     { distortion: 0.12, temporalDistortion: 0.05, rotSpeed: 0.02, scalePulse: 0.045, haloOpacity: 0.34, restScale: 0.96, bubbles: 0.4 },
};

const CONCERNED_HEX = '#D97706'; // warm amber — caring/serious, never alarm-red

function lerp(a, b, t) { return a + (b - a) * t; }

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
  const haloRef = useRef(null);
  const trailAnchorRef = useRef(null);
  const paramsRef = useRef({ distortion: 0.26, temporalDistortion: 0.1, haloOpacity: 0, restScale: 1 });
  const pokeRef = useRef(0); // 0..1 — transient warp energy injected by drag/click, decays over time
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const tRef = useRef(0);
  const lensColor = useRef(new THREE.Color(moodColorHex));
  const glowColor = useRef(new THREE.Color(moodColorHex));
  const moodTmp = useRef(new THREE.Color());
  const studioTmp = useRef(new THREE.Color());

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
    const ease = reducedMotion ? 1 : Math.min(1, delta * 3);
    // Decay the "poke" energy from drag/click interactions — organic warp
    // that settles back into whatever state we're actually in.
    pokeRef.current = Math.max(0, pokeRef.current - delta * 0.9);
    const poke = reducedMotion ? 0 : pokeRef.current;

    p.distortion = lerp(p.distortion, target.distortion + (state === 'user_speaking' ? volume * 0.25 : 0) + poke * 0.55, ease);
    p.temporalDistortion = lerp(p.temporalDistortion, target.temporalDistortion + poke * 0.4, ease);
    p.haloOpacity = lerp(p.haloOpacity, target.haloOpacity, ease);
    p.restScale = lerp(p.restScale, target.restScale, ease);

    if (meshRef.current) {
      if (!reducedMotion) {
        const spin = target.rotSpeed + poke * 1.4;
        meshRef.current.rotation.y += delta * spin;
        meshRef.current.rotation.x += delta * spin * 0.3;
        const pulseSpeed = state === 'concerned' ? 0.55 : 1.3;
        const breathe = p.restScale
          + Math.sin(tRef.current * pulseSpeed) * target.scalePulse
          + (state === 'ai_responding' ? volume * 0.08 : 0) + poke * 0.06;
        meshRef.current.scale.setScalar(breathe);
      } else {
        meshRef.current.rotation.y += delta * 0.03;
      }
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
      <mesh
        ref={meshRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerOut={onUp}
      >
        <icosahedronGeometry args={[1, 5]} />
        <MeshTransmissionMaterial
          transmission={0.94}
          roughness={0.06}
          thickness={0.55}
          ior={1.42}
          chromaticAberration={0.09}
          anisotropy={0.3}
          distortion={paramsRef.current.distortion}
          distortionScale={0.4}
          temporalDistortion={paramsRef.current.temporalDistortion}
          resolution={reducedMotion ? 32 : 64}
          color={lensColor.current}
          attenuationColor={lensColor.current}
          attenuationDistance={0.6}
          clearcoat={1}
          clearcoatRoughness={0.1}
          envMapIntensity={1.6}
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
        camera={{ position: [0, 0, 3.2], fov: 40 }}
        gl={{ alpha: true, antialias: true }}
        dpr={[1, 1.5]}
      >
        <ambientLight intensity={0.8} />
        <pointLight position={[2.2, 2.2, 2.5]} intensity={2.2} color={effectiveMoodHex} />
        <pointLight position={[-2.2, -1.4, -2]} intensity={0.9} color={studioColorHex} />
        <pointLight position={[0, 0, 3.5]} intensity={1.1} color="#ffffff" />
        <Suspense fallback={null}>
          <Environment preset="sunset" background={false} />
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
