/**
 * Workshop3DParts — Phase 2 + 3 of the Workshop "interactive 3D" roadmap.
 *
 * Takes the already-generated text cut list (no new AI call — pure client
 * parsing of the markdown table the model already wrote) and renders one
 * labeled, colored box per board in a real 3D scene (orbit/zoom/pan via
 * OrbitControls). Each part has a checkbox in the side legend so pieces can
 * be shown/hidden ("add/remove") to compare variations — still no freeform
 * drag-to-reposition (that's the larger, separately-scoped Phase 4).
 */
import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { Checkbox } from '@/components/ui/checkbox';

// Parses a markdown "Part | Qty | Dimensions | Material | Notes" table
// (the exact shape the Workshop build-plan prompt already asks for) into
// simple part records. Returns [] if no such table is found — caller
// should hide the "View in 3D" affordance in that case.
export function parseCutList(text) {
  if (!text) return [];
  const lines = text.split('\n');
  let start = -1;
  for (let i = 0; i < lines.length - 1; i++) {
    const h = lines[i].trim();
    const sep = lines[i + 1].trim();
    if (h.startsWith('|') && /part/i.test(h) && /^\|?[\s:|-]{3,}\|?$/.test(sep)) { start = i; break; }
  }
  if (start === -1) return [];
  const headerCells = lines[start].split('|').slice(1, -1).map((c) => c.trim().toLowerCase());
  const partIdx = headerCells.findIndex((c) => c.includes('part'));
  const qtyIdx = headerCells.findIndex((c) => c.includes('qty'));
  const dimIdx = headerCells.findIndex((c) => c.includes('dimension'));
  const matIdx = headerCells.findIndex((c) => c.includes('material'));
  if (partIdx === -1 || dimIdx === -1) return [];

  const rows = [];
  for (let i = start + 2; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('|')) break;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length <= Math.max(partIdx, dimIdx)) continue;
    const part = cells[partIdx] || `Part ${rows.length + 1}`;
    const qty = qtyIdx > -1 ? (parseInt(cells[qtyIdx], 10) || 1) : 1;
    const dimStr = cells[dimIdx] || '';
    const material = matIdx > -1 ? (cells[matIdx] || '') : '';
    const nums = (dimStr.match(/\d+(\.\d+)?/g) || []).map(Number).filter((n) => n > 0);
    const [w = 12, h = 6, d = 0.75] = nums;
    rows.push({ id: `part-${i}`, part, qty, material, w, h, d });
  }
  return rows;
}

const colorForIndex = (i) => `hsl(${(i * 47) % 360} 42% 52%)`;

function Boxes({ parts, visible }) {
  const maxDim = Math.max(1, ...parts.flatMap((p) => [p.w, p.h, p.d]));
  const scale = 2.6 / maxDim;
  const spacing = 2.6 / Math.max(parts.length, 1) + 0.4;
  const startX = -((parts.length - 1) * spacing) / 2;
  return parts.map((p, i) => (visible[p.id] ? (
    <mesh key={p.id} position={[startX + i * spacing, 0, 0]}>
      <boxGeometry args={[Math.max(p.w * scale, 0.08), Math.max(p.h * scale, 0.08), Math.max(p.d * scale, 0.04)]} />
      <meshStandardMaterial color={colorForIndex(i)} />
    </mesh>
  ) : null));
}

export default function Workshop3DParts({ parts, className }) {
  const [visible, setVisible] = useState(() => Object.fromEntries(parts.map((p) => [p.id, true])));
  const toggle = (id) => setVisible((v) => ({ ...v, [id]: !v[id] }));
  const shownCount = useMemo(() => Object.values(visible).filter(Boolean).length, [visible]);

  return (
    <div className={`flex flex-col sm:flex-row gap-4 ${className || ''}`} data-testid="workshop-3d-parts">
      <div className="relative rounded-xl overflow-hidden bg-secondary/40 flex-1 min-h-[260px]" data-testid="workshop-3d-parts-canvas">
        <Canvas camera={{ position: [3, 2.2, 4], fov: 45 }} dpr={[1, 1.5]}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[3, 4, 5]} intensity={1.1} />
          <Boxes parts={parts} visible={visible} />
          <Environment preset="apartment" />
          <OrbitControls enablePan enableZoom minDistance={1.5} maxDistance={10} makeDefault />
        </Canvas>
        {shownCount === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            Nothing selected — check a piece in the list
          </div>
        )}
      </div>
      <div className="sm:w-56 shrink-0 space-y-1.5 overflow-y-auto max-h-[260px] pr-1" data-testid="workshop-3d-parts-legend">
        {parts.map((p, i) => (
          <label
            key={p.id}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-secondary/60 cursor-pointer text-xs"
            data-testid={`workshop-3d-part-row-${p.id}`}
          >
            <Checkbox checked={!!visible[p.id]} onCheckedChange={() => toggle(p.id)} data-testid={`workshop-3d-part-toggle-${p.id}`} />
            <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: colorForIndex(i) }} />
            <span className="flex-1 min-w-0 truncate">{p.part}{p.qty > 1 ? ` \u00d7${p.qty}` : ''}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
