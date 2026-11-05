/**
 * CompanionScene — the "Liquid Chrome" 3D companion mesh + canvas, shared
 * between the small persistent FloatingCompanion bubble and the large
 * centered Presence Layer. Built with @react-three/fiber + drei's
 * MeshTransmissionMaterial (already-installed libs; no new deps).
 *
 * `state` drives the volumetric feedback states per the brief:
 *   idle          — slow hypnotic breathing wave, calm sheen
 *   user_speaking — sharp multi-layered ripples expanding with live mic volume
 *   ai_thinking   — collapses to a fast-spinning sphere + warm concentric halo
 *   ai_responding — undulates like a soundwave, casts glowing light pulses
 *
 * The entity acts as a physical LENS on the active studio: `studioColorHex`
 * (the current studio's jewel accent) is what the glass actually refracts/
 * tints, while `moodColorHex` only drives the point-light + halo glow — so
 * it visibly "belongs" to wherever the user is, not a fixed color.
 *
 * Interactivity: dragging/swiping/clicking the mesh organically warps its
 * surface (a transient "poke" that spikes distortion + spin, decaying back
 * to the current state) — see onPointerDown/onPointerMove below.
 */
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MeshTransmissionMaterial, Environment, Trail } from '@react-three/drei';
import * as THREE from 'three';

const STATE_PARAMS = {
  idle: { distortion: 0.26, temporalDistortion: 0.1, rotSpeed: 0.06, scalePulse: 0.02, haloOpacity: 0 },
  user_speaking: { distortion: 0.5, temporalDistortion: 0.4, rotSpeed: 0.14, scalePulse: 0.025, haloOpacity: 0 },
  ai_thinking: { distortion: 0.03, temporalDistortion: 0.03, rotSpeed: 2.1, scalePulse: 0.0, haloOpacity: 0.4 },
  ai_responding: { distortion: 0.42, temporalDistortion: 0.26, rotSpeed: 0.2, scalePulse: 0.035, haloOpacity: 0.14 },
};

function lerp(a, b, t) { return a + (b - a) * t; }

function LiquidBlob({
  state = 'idle', volume = 0, moodColorHex = '#2563EB', studioColorHex = '#2563EB',
  reducedMotion = false, interactive = true,
}) {
  const meshRef = useRef(null);
  const haloRef = useRef(null);
  const trailAnchorRef = useRef(null);
  const paramsRef = useRef({ distortion: 0.26, temporalDistortion: 0.1, haloOpacity: 0 });
  const pokeRef = useRef(0); // 0..1 — transient warp energy injected by drag/click, decays over time
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const tRef = useRef(0);
  const lensColor = useRef(new THREE.Color(studioColorHex));
  const glowColor = useRef(new THREE.Color(moodColorHex));
  lensColor.current.set(studioColorHex);
  glowColor.current.set(moodColorHex);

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

    if (meshRef.current) {
      if (!reducedMotion) {
        const spin = target.rotSpeed + poke * 1.4;
        meshRef.current.rotation.y += delta * spin;
        meshRef.current.rotation.x += delta * spin * 0.3;
        const breathe = 1 + Math.sin(tRef.current * 1.3) * target.scalePulse
          + (state === 'ai_responding' ? volume * 0.08 : 0) + poke * 0.06;
        meshRef.current.scale.setScalar(breathe);
      } else {
        meshRef.current.rotation.y += delta * 0.03;
      }
    }
    if (haloRef.current) {
      haloRef.current.material.opacity = p.haloOpacity;
      haloRef.current.rotation.z += delta * 0.6;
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
      {/* Soft halo ring — glows warm during ai_thinking per spec */}
      <mesh ref={haloRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.35, 0.03, 16, 64]} />
        <meshBasicMaterial color={glowColor.current} transparent opacity={0} />
      </mesh>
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
        <pointLight position={[2.2, 2.2, 2.5]} intensity={2.2} color={moodColorHex} />
        <pointLight position={[-2.2, -1.4, -2]} intensity={1.4} color={studioColorHex} />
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
