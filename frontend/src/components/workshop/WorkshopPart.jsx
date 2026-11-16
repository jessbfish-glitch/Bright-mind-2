import { useRef } from 'react';
// R3F file: excluded from visual-edit metadata in craco.config.js.
import { useFrame } from '@react-three/fiber';
import { Edges, Html } from '@react-three/drei';
import * as THREE from 'three';
import { formatSize } from '@/components/workshop/workshopLayout';

const ID_QUAT = new THREE.Quaternion();

function Shape({ part, ghost, tone, removed }) {
  const [dx, dy, dz] = part.dims;
  const color = tone === 'problem' ? '#e5484d' : tone === 'changed' ? '#ff9f1a' : part.color;
  const mat = ghost
    ? <meshBasicMaterial color={removed ? '#ff4d4f' : '#ffd27a'} wireframe transparent opacity={removed ? 0.75 : 0.28} depthWrite={false} />
    : <meshStandardMaterial color={color} roughness={0.78} metalness={/metal|steel|bracket/i.test(part.material) ? 0.6 : 0.02} />;
  if (part.shape === 'cylinder') {
    const axis = part.dims.indexOf(Math.max(dx, dy, dz));
    const others = part.dims.filter((_, i) => i !== axis);
    const r = Math.min(...others) / 2;
    const rot = axis === 0 ? [0, 0, Math.PI / 2] : axis === 2 ? [Math.PI / 2, 0, 0] : [0, 0, 0];
    return (
      <mesh rotation={rot} castShadow={!ghost}>
        <cylinderGeometry args={[r, r, part.dims[axis], ghost ? 10 : 24]} />
        {mat}
      </mesh>
    );
  }
  if (part.shape === 'bracket') {
    const t = Math.max(0.03, Math.min(dx, dy, dz) * 0.25);
    return (
      <group>
        <mesh position={[0, -dy / 2 + t / 2, 0]}><boxGeometry args={[dx, t, dz]} />{mat}</mesh>
        <mesh position={[-dx / 2 + t / 2, 0, 0]}><boxGeometry args={[t, dy, dz]} />{mat}</mesh>
      </group>
    );
  }
  return (
    <mesh castShadow={!ghost} receiveShadow={!ghost}>
      <boxGeometry args={[dx, dy, dz]} />
      {mat}
      {!ghost && <Edges color="#2b1d10" threshold={20} />}
    </mesh>
  );
}

export function Ghost({ part, removed }) {
  return (
    <group position={part.assembledPos}>
      <Shape part={part} ghost removed={removed} />
    </group>
  );
}

// A movable piece: eases toward its target pose each frame.
export function WorkshopPart({ part, targets, selected, highlight, tone, showLabel, units, reducedMotion, onGrab, onSelect }) {
  const ref = useRef(null);
  const glowRef = useRef(0);
  useFrame((st, delta) => {
    const g = ref.current, t = targets.current[part.id];
    if (!g || !t) return;
    const k = reducedMotion ? 1 : Math.min(1, delta * (t.fast ? 18 : 5));
    g.position.lerp(t.pos, k);
    g.quaternion.slerp(t.quat || ID_QUAT, k);
    glowRef.current = highlight ? 0.25 + Math.sin(st.clock.elapsedTime * 4) * 0.15 : selected ? 0.18 : 0;
    g.traverse((o) => {
      if (o.isMesh && o.material.emissive) {
        o.material.emissive.set(highlight ? '#ffb347' : '#fff3c4');
        o.material.emissiveIntensity = glowRef.current;
      }
    });
  });
  return (
    <group
      ref={ref}
      position={part.benchPos}
      quaternion={part.benchQuat}
      onPointerDown={(e) => { e.stopPropagation(); onSelect(part.id); onGrab(part.id, e); }}
    >
      <Shape part={part} tone={tone} />
      {showLabel && (
        <Html center position={[0, Math.max(...part.dims) / 2 + 0.25, 0]} style={{ pointerEvents: 'none' }} zIndexRange={[20, 0]}>
          <div className="whitespace-nowrap rounded-full bg-black/75 text-white text-[10px] px-2 py-0.5 border border-white/15" data-testid={`workshop-part-label-${part.id}`}>
            {part.name} · {formatSize(part.size, units)}
          </div>
        </Html>
      )}
    </group>
  );
}
