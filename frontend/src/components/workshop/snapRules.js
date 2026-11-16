// Plain rules used when a dragged piece is dropped near its spot.
import * as THREE from 'three';

const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];

// True when the piece is turned so its width, height and depth match its spot in the build.
export function orientationMatches(part, quat) {
  const local = AXES.map((a) => a.clone().applyQuaternion(quat));
  return AXES.every((w, k) => {
    const ext = local.reduce((s, v, i) => s + Math.abs(v.dot(w)) * part.dims[i], 0);
    return Math.abs(ext - part.dims[k]) <= Math.max(0.04, part.dims[k] * 0.06);
  });
}

// For each piece, the pieces whose top it sits on (none for pieces on the floor or held from the side).
export function supportsBelow(scene, units) {
  const eps = 0.125 * (units === 'cm' ? 2.54 : 1) * scene.S;
  const span = (p, i) => [p.assembledPos[i] - p.dims[i] / 2, p.assembledPos[i] + p.dims[i] / 2];
  const out = {};
  scene.parts.forEach((p) => {
    const bottom = span(p, 1)[0];
    out[p.id] = bottom <= eps ? [] : scene.parts.filter((q) => q.id !== p.id
      && Math.abs(span(q, 1)[1] - bottom) <= eps
      && [0, 2].every((i) => Math.min(span(p, i)[1], span(q, i)[1]) - Math.max(span(p, i)[0], span(q, i)[0]) > eps)).map((q) => q.id);
  });
  return out;
}
