/**
 * Workshop3DParts — Phase 2 + 3 of the Workshop "interactive 3D" roadmap.
 *
 * Takes the already-generated text cut list (no new AI call — pure client
 * parsing of the markdown table the model already wrote) and renders one
 * labeled, colored box per board in a real 3D scene (orbit/zoom/pan via
 * OrbitControls). Each part has a checkbox in the side legend so pieces can
 * be shown/hidden ("add/remove") to compare variations, AND a floating
 * label directly in the scene (name + real dimensions) so it reads like an
 * actual labeled cut-list model, not just a pile of anonymous boxes.
 * Still no freeform drag-to-reposition (that's the larger, separately-scoped
 * Phase 4).
 */
import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Html } from '@react-three/drei';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Eye, EyeOff } from 'lucide-react';

// Woodworking dimension strings are almost never plain decimals — boards
// are written as fractions ("3/4\""), mixed numbers ("1-1/2\" x 3\" x 8'"),
// or a mix of both alongside whole feet/inches ("3/4 x 2 x 36"). A naive
// \d+(\.\d+)? scan reads "3/4" as the two separate numbers 3 and 4, which
// silently produced wrong-shaped boxes. This walks the string once and
// resolves whole numbers, mixed fractions ("1 1/2", "1-1/2"), simple
// fractions ("3/4"), and decimals ("0.75") into real numeric inches.
function parseDimensionNumbers(dimStr) {
  if (!dimStr) return [];
  const re = /(\d+)[\s-]+(\d+)\/(\d+)|(\d+)\/(\d+)|(\d+(?:\.\d+)?)/g;
  const nums = [];
  let m;
  while ((m = re.exec(dimStr)) !== null) {
    if (m[1] !== undefined && m[2] !== undefined && m[3] !== undefined && Number(m[3]) !== 0) {
      nums.push(Number(m[1]) + Number(m[2]) / Number(m[3])); // mixed, e.g. "1 1/2" / "1-1/2"
    } else if (m[4] !== undefined && m[5] !== undefined && Number(m[5]) !== 0) {
      nums.push(Number(m[4]) / Number(m[5])); // simple fraction, e.g. "3/4"
    } else if (m[6] !== undefined) {
      nums.push(Number(m[6])); // whole number or decimal
    }
  }
  return nums.filter((n) => n > 0);
}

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
    const nums = parseDimensionNumbers(dimStr);
    const [w = 12, h = 6, d = 0.75] = nums;
    rows.push({ id: `part-${i}`, part, qty, material, dimStr: dimStr || `${w}" x ${h}" x ${d}"`, w, h, d });
  }
  return rows;
}

const colorForIndex = (i) => `hsl(${(i * 47) % 360} 42% 52%)`;

function Board({ part, index, scale, position, hovered, onHover, onUnhover }) {
  const isHovered = hovered === part.id;
  const dims = [
    Math.max(part.w * scale, 0.08),
    Math.max(part.h * scale, 0.08),
    Math.max(part.d * scale, 0.04),
  ];
  return (
    <group position={position}>
      <mesh
        onPointerOver={(e) => { e.stopPropagation(); onHover(part.id); }}
        onPointerOut={(e) => { e.stopPropagation(); onUnhover(); }}
        scale={isHovered ? 1.06 : 1}
      >
        <boxGeometry args={dims} />
        <meshStandardMaterial
          color={colorForIndex(index)}
          emissive={colorForIndex(index)}
          emissiveIntensity={isHovered ? 0.35 : 0}
        />
      </mesh>
      {/* In-scene floating label — always faces the camera (billboard via Html) */}
      <Html
        position={[0, dims[1] / 2 + 0.16, 0]}
        center
        distanceFactor={6}
        occlude={false}
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={`rounded-md px-2 py-1 text-[10px] leading-tight whitespace-nowrap border transition-opacity duration-150 ${
            isHovered ? 'opacity-100' : 'opacity-80'
          }`}
          style={{
            background: 'hsl(var(--card) / 0.92)',
            borderColor: 'hsl(var(--border))',
            color: 'hsl(var(--foreground))',
          }}
          data-testid={`workshop-3d-part-label-${part.id}`}
        >
          <div className="font-semibold">{part.part}{part.qty > 1 ? ` \u00d7${part.qty}` : ''}</div>
          <div className="text-[9px] opacity-80">{part.dimStr}</div>
        </div>
      </Html>
    </group>
  );
}

function Boxes({ parts, visible, hovered, onHover, onUnhover }) {
  const shown = parts.filter((p) => visible[p.id]);
  const maxDim = Math.max(1, ...parts.flatMap((p) => [p.w, p.h, p.d]));
  const scale = 2.6 / maxDim;
  const spacing = 2.6 / Math.max(shown.length, 1) + 0.6;
  const startX = -((shown.length - 1) * spacing) / 2;
  return shown.map((p, i) => {
    const realIndex = parts.findIndex((x) => x.id === p.id);
    return (
      <Board
        key={p.id}
        part={p}
        index={realIndex}
        scale={scale}
        position={[startX + i * spacing, 0, 0]}
        hovered={hovered}
        onHover={onHover}
        onUnhover={onUnhover}
      />
    );
  });
}

export default function Workshop3DParts({ parts, className }) {
  const [visible, setVisible] = useState(() => Object.fromEntries(parts.map((p) => [p.id, true])));
  const [hovered, setHovered] = useState(null);
  const toggle = (id) => setVisible((v) => ({ ...v, [id]: !v[id] }));
  const shownCount = useMemo(() => Object.values(visible).filter(Boolean).length, [visible]);
  const allShown = shownCount === parts.length;

  const toggleAll = () => {
    const next = !allShown;
    setVisible(Object.fromEntries(parts.map((p) => [p.id, next])));
  };

  return (
    <div className={`flex flex-col sm:flex-row gap-4 ${className || ''}`} data-testid="workshop-3d-parts">
      <div className="relative rounded-xl overflow-hidden bg-secondary/40 flex-1 min-h-[280px]" data-testid="workshop-3d-parts-canvas">
        <Canvas camera={{ position: [3, 2.2, 4], fov: 45 }} dpr={[1, 1.5]}>
          <ambientLight intensity={0.9} />
          <directionalLight position={[3, 4, 5]} intensity={1.1} />
          <Boxes parts={parts} visible={visible} hovered={hovered} onHover={setHovered} onUnhover={() => setHovered(null)} />
          <Environment preset="apartment" />
          <OrbitControls enablePan enableZoom minDistance={1.5} maxDistance={10} makeDefault />
        </Canvas>
        {shownCount === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            Nothing selected — check a piece in the list
          </div>
        )}
      </div>
      <div className="sm:w-60 shrink-0 flex flex-col gap-1.5" data-testid="workshop-3d-parts-legend">
        <Button
          type="button" size="sm" variant="outline"
          onClick={toggleAll}
          className="h-7 gap-1.5 text-xs self-start"
          data-testid="workshop-3d-toggle-all"
        >
          {allShown ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          {allShown ? 'Hide all' : 'Show all'}
        </Button>
        <div className="space-y-1 overflow-y-auto max-h-[260px] pr-1">
          {parts.map((p, i) => (
            <label
              key={p.id}
              onMouseEnter={() => visible[p.id] && setHovered(p.id)}
              onMouseLeave={() => setHovered((h) => (h === p.id ? null : h))}
              className={`flex items-center gap-2 rounded-lg px-2 py-1.5 cursor-pointer text-xs transition-colors ${
                hovered === p.id ? 'bg-secondary' : 'hover:bg-secondary/60'
              }`}
              data-testid={`workshop-3d-part-row-${p.id}`}
            >
              <Checkbox checked={!!visible[p.id]} onCheckedChange={() => toggle(p.id)} data-testid={`workshop-3d-part-toggle-${p.id}`} />
              <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ background: colorForIndex(i) }} />
              <span className="flex-1 min-w-0">
                <span className="block truncate">{p.part}{p.qty > 1 ? ` \u00d7${p.qty}` : ''}</span>
                <span className="block truncate text-[10px] text-muted-foreground">{p.dimStr}{p.material ? ` \u00b7 ${p.material}` : ''}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
