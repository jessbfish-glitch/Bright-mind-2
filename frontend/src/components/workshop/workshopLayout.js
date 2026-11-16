// Pure helpers that turn a workshop build (real sizes) into scene poses.
import * as THREE from 'three';

const WOOD = [
  [/walnut/i, '#6b4a2f'], [/oak/i, '#b88a55'], [/cedar|redwood/i, '#b5653a'], [/cherry/i, '#9c5a3c'],
  [/maple|birch/i, '#e2c79a'], [/plywood|mdf/i, '#d8c195'], [/metal|steel|iron|bracket|alumin/i, '#9aa3ad'],
  [/pine|fir|spruce|wood|lumber|board/i, '#d9b382'],
];

export function partColor(material, index) {
  const hit = WOOD.find(([re]) => re.test(material || ''));
  const c = new THREE.Color(hit ? hit[1] : '#d9b382');
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(0.9, Math.max(0.15, hsl.l + ((index % 5) - 2) * 0.025)));
  return `#${c.getHexString()}`;
}

export function formatSize(size, units) {
  const f = (n) => (Math.round(n * 100) / 100).toString();
  return `${size.map(f).join(' \u00d7 ')} ${units}`;
}

const R90 = Math.PI / 2;

// Lay each piece flat (thinnest side down, long side along x) and pack rows on the bench in front of the assembly.
export function computeScene(build) {
  const raw = build.parts || [];
  // Rest the build on the bench and centre it (wall-mounted items come in high off the floor).
  let lowY = Infinity, lx = Infinity, hx = -Infinity, lz = Infinity, hz = -Infinity;
  raw.forEach((p) => {
    lowY = Math.min(lowY, p.position[1] - p.size[1] / 2);
    lx = Math.min(lx, p.position[0] - p.size[0] / 2); hx = Math.max(hx, p.position[0] + p.size[0] / 2);
    lz = Math.min(lz, p.position[2] - p.size[2] / 2); hz = Math.max(hz, p.position[2] + p.size[2] / 2);
  });
  const off = [(lx + hx) / 2, lowY, (lz + hz) / 2];
  const parts = raw.map((p) => ({ ...p, position: p.position.map((v, i) => v - off[i]) }));
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxExt = 0;
  parts.forEach((p) => {
    const [sx, sy, sz] = p.size, [px, py, pz] = p.position;
    minX = Math.min(minX, px - sx / 2); maxX = Math.max(maxX, px + sx / 2);
    minZ = Math.min(minZ, pz - sz / 2); maxZ = Math.max(maxZ, pz + sz / 2);
    maxExt = Math.max(maxExt, py + sy / 2, maxX - minX, maxZ - minZ);
  });
  const S = 6 / (maxExt || 1);
  const assemblyW = (maxX - minX) * S, assemblyFront = maxZ * S;
  const rowWidth = Math.max(7, assemblyW + 3);
  const gap = 0.35;
  let cx = -rowWidth / 2, cz = assemblyFront + 1.6, rowDepth = 0;

  const scene = parts.map((p, i) => {
    const d = p.size.map((v) => v * S);
    const minAxis = d.indexOf(Math.min(...d));
    let rot = [0, 0, 0], fx, fz, h;
    if (minAxis === 0) { rot = [0, 0, R90]; h = d[0]; fx = d[1]; fz = d[2]; }
    else if (minAxis === 2) { rot = [R90, 0, 0]; h = d[2]; fx = d[0]; fz = d[1]; }
    else { h = d[1]; fx = d[0]; fz = d[2]; }
    if (fz > fx) { rot = [rot[0], R90, rot[2]]; [fx, fz] = [fz, fx]; }
    if (cx + fx > rowWidth / 2 && cx > -rowWidth / 2) { cx = -rowWidth / 2; cz += rowDepth + gap; rowDepth = 0; }
    const benchPos = [cx + fx / 2, h / 2, cz + fz / 2];
    cx += fx + gap;
    rowDepth = Math.max(rowDepth, fz);
    return {
      ...p,
      index: i,
      dims: d,
      color: partColor(p.material, i),
      assembledPos: p.position.map((v) => v * S),
      benchPos,
      benchQuat: new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')),
      footprint: Math.max(fx, fz),
      benchHeight: h,
    };
  });
  const benchDepth = cz + rowDepth - (assemblyFront + 1.6);
  const toScene = (pt) => pt.map((v, i) => (v - off[i]) * S);
  return { parts: scene, center: [0, 1.2, assemblyFront / 2 + benchDepth / 2 + 0.8], span: Math.max(rowWidth, 6), toScene, S };
}

export const FASTENER_STYLE = {
  wood_screw: ['#c9ced6', 'Screw'], structural_screw: ['#e0a63a', 'Structural screw'], lag_screw: ['#6f7782', 'Lag screw'],
  bolt: ['#8fa3b8', 'Bolt'], carriage_bolt: ['#8fa3b8', 'Carriage bolt'], nail: ['#b9b9b9', 'Nail'],
  joist_hanger: ['#a7b4bf', 'Joist hanger'], bracket: ['#9aa3ad', 'Bracket'],
};

export function partNames(build) {
  const m = { wall: 'wall' };
  (build.parts || []).forEach((p) => { m[p.id] = p.name; });
  return m;
}
