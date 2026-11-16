import { useLayoutEffect, useMemo, useRef } from 'react';
// R3F file: excluded from visual-edit metadata in craco.config.js.
import * as THREE from 'three';
import { FASTENER_STYLE } from '@/components/workshop/workshopLayout';

const BIG = new Set(['joist_hanger', 'bracket']);

function Dots({ points, color, size, glow }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    points.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); ref.current.setMatrixAt(i, m); });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [points]);
  return (
    <instancedMesh ref={ref} args={[null, null, points.length]} key={points.length} renderOrder={2}>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial color={color} metalness={0.7} roughness={0.35} emissive={glow ? '#ffd166' : '#000'} emissiveIntensity={glow ? 0.8 : 0} depthTest={false} transparent opacity={0.95} />
    </instancedMesh>
  );
}

// Every install point of the visible fasteners, drawn on top of the wood so they're easy to find.
export function HardwareLayer({ fasteners, toScene, S, units, glowStep }) {
  const groups = useMemo(() => {
    const out = {};
    fasteners.forEach((f) => {
      const key = `${f.type}|${f.step === glowStep ? 1 : 0}`;
      (out[key] = out[key] || []).push(...(f.at || []).map(toScene));
    });
    return Object.entries(out);
  }, [fasteners, toScene, glowStep]);
  const inch = units === 'cm' ? 2.54 : 1;
  return groups.map(([key, pts]) => {
    const [type, glow] = key.split('|');
    const size = Math.max(0.05, (BIG.has(type) ? 1.6 : 0.45) * inch * S);
    return <Dots key={key} points={pts} color={(FASTENER_STYLE[type] || FASTENER_STYLE.wood_screw)[0]} size={size} glow={glow === '1'} />;
  });
}
