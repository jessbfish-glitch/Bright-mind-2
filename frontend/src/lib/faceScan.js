/**
 * faceScan — on-device face landmark detection + geometric metric
 * computation for the Face Analysis studio.
 *
 * Uses face-api.js (TensorFlow.js under the hood) entirely in the browser.
 * Model weights are fetched once from a public CDN on first use — nothing
 * is bundled, and no build step is required. Crucially: the photo itself
 * is NEVER sent to our backend. Only the derived numeric ratios computed
 * below (symmetry, proportions, etc.) are POSTed to /api/face-analysis
 * for the AI reading.
 */
import * as faceapi from 'face-api.js';

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights';

let loadPromise = null;

/** Lazily loads the two small models we need. Safe to call repeatedly. */
export function ensureModelsLoaded() {
  if (!loadPromise) {
    loadPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    ]);
  }
  return loadPromise;
}

/** Runs detection + 68-point landmarks on an <img loading="lazy" decoding="async"> / <video> / <canvas>. */
export async function detectFace(input) {
  await ensureModelsLoaded();
  const result = await faceapi
    .detectSingleFace(input, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.4 }))
    .withFaceLandmarks();
  return result || null;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function avgPoint(points) {
  const x = points.reduce((s, p) => s + p.x, 0) / points.length;
  const y = points.reduce((s, p) => s + p.y, 0) / points.length;
  return { x, y };
}

// Mirrored landmark index pairs (standard 68-point dlib layout used by
// face-api.js) — used to measure symmetry around the vertical midline.
const SYMMETRY_PAIRS = [
  [0, 16], [1, 15], [2, 14], [3, 13], [4, 12], [5, 11], [6, 10], [7, 9],
  [17, 26], [18, 25], [19, 24], [20, 23], [21, 22],
  [36, 45], [37, 44], [38, 43], [39, 42], [40, 47], [41, 46],
  [48, 54], [49, 53], [50, 52], [58, 56], [59, 55],
];

/**
 * Computes privacy-safe geometric ratios from 68 landmark points.
 * Nothing here is a photo or pixel data — just numeric distances/ratios.
 */
export function computeFaceMetrics(landmarks) {
  const pts = landmarks.positions;
  const p = (i) => pts[i];

  const faceWidth = dist(p(0), p(16));
  const browY = (p(19).y + p(24).y) / 2;
  const noseBaseY = p(33).y;
  const chinY = p(8).y;
  const faceHeight = chinY - browY;

  // Symmetry: for each mirrored pair, compare how far each point sits from
  // the vertical midline (nose bridge). Smaller average gap = more symmetric.
  const midlineX = (p(27).x + p(28).x + p(29).x + p(30).x) / 4;
  let gapSum = 0;
  for (const [a, b] of SYMMETRY_PAIRS) {
    const da = Math.abs(p(a).x - midlineX);
    const db = Math.abs(p(b).x - midlineX);
    gapSum += Math.abs(da - db);
  }
  const avgGap = gapSum / SYMMETRY_PAIRS.length;
  const symmetryScore = clamp(100 - (avgGap / faceWidth) * 400, 0, 100);

  // Golden ratio: classical face length:width ideal ≈ 1.618 (phi).
  const heightWidthRatio = faceHeight / faceWidth;
  const goldenRatioMatch = clamp(100 - (Math.abs(heightWidthRatio - 1.618) / 1.618) * 100, 0, 100);

  // Facial thirds balance: middle third (brow → nose base) vs lower third
  // (nose base → chin). Classical proportion treats these as roughly equal.
  const middleThird = noseBaseY - browY;
  const lowerThird = chinY - noseBaseY;
  const thirdsRatio = lowerThird === 0 ? 1 : middleThird / lowerThird;
  const thirdsBalance = clamp(100 - Math.abs(thirdsRatio - 1) * 100, 0, 100);

  // Eye spacing: inter-ocular distance as a ratio of face width.
  const leftEyeCenter = avgPoint([36, 37, 38, 39, 40, 41].map(p));
  const rightEyeCenter = avgPoint([42, 43, 44, 45, 46, 47].map(p));
  const eyeSpacingRatio = dist(leftEyeCenter, rightEyeCenter) / faceWidth;

  // Jaw width ratio — used only for a playful, non-scientific shape guess.
  const jawWidth = dist(p(4), p(12));
  const jawWidthRatio = jawWidth / faceWidth;

  let faceShapeEstimate = 'Oval';
  if (heightWidthRatio > 1.55 && jawWidthRatio < 0.8) faceShapeEstimate = 'Oblong / Long';
  else if (jawWidthRatio > 0.88 && heightWidthRatio < 1.35) faceShapeEstimate = 'Square';
  else if (heightWidthRatio < 1.3 && jawWidthRatio > 0.82) faceShapeEstimate = 'Round';
  else if (jawWidthRatio < 0.78) faceShapeEstimate = 'Heart';

  return {
    symmetry_score: Math.round(symmetryScore * 10) / 10,
    golden_ratio_match: Math.round(goldenRatioMatch * 10) / 10,
    thirds_balance: Math.round(thirdsBalance * 10) / 10,
    eye_spacing_ratio: Math.round(eyeSpacingRatio * 1000) / 1000,
    height_width_ratio: Math.round(heightWidthRatio * 1000) / 1000,
    jaw_width_ratio: Math.round(jawWidthRatio * 1000) / 1000,
    face_shape_estimate: faceShapeEstimate,
  };
}

/** Draws landmark dots + a dashed vertical midline onto a canvas already sized to the image. */
export function drawLandmarkOverlay(canvas, landmarks, color = '#22d3ee') {
  const ctx = canvas.getContext('2d');
  const pts = landmarks.positions;
  ctx.save();
  ctx.fillStyle = color;
  for (const pt of pts) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(1.4, canvas.width / 260), 0, Math.PI * 2);
    ctx.fill();
  }
  const midlineX = (pts[27].x + pts[28].x + pts[29].x + pts[30].x) / 4;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, canvas.width / 400);
  ctx.setLineDash([canvas.width / 90, canvas.width / 90]);
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(midlineX, pts[19].y - canvas.height * 0.04);
  ctx.lineTo(midlineX, pts[8].y + canvas.height * 0.02);
  ctx.stroke();
  ctx.restore();
}

/** Loads a data-URL / object-URL into an <img loading="lazy" decoding="async"> element, resolved once ready. */
export function loadImageEl(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = src;
  });
}
