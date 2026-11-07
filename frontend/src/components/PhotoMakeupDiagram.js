/**
 * PhotoMakeupDiagram — shows the user's OWN uploaded front photo with
 * tappable pins at each makeup placement tip (brows/eyes/cheeks/lips/jaw).
 *
 * BUG FIX (pins not lining up with real anatomy): the backend LLM only
 * *guesses* an (x%, y%) position by eye from the photo, which regularly
 * drifted off-face (a "Jaw" pin landing on the neck, a "Brows" pin landing
 * on the forehead, etc). Vision LLMs are simply not reliable at precise
 * pixel/percentage localization.
 *
 * Fix: run the SAME on-device 68-point face-landmark model already used
 * elsewhere in Face Analysis (`lib/faceScan.js`, face-api.js — no new
 * dependency, nothing leaves the browser) directly on this photo, then
 * remap each LLM-labeled tip (by keyword — "brow", "eye", "cheek", "lip",
 * "jaw"/"chin", "nose", left/right/upper/lower) onto the REAL detected
 * landmark position. The LLM still supplies the (good, personalized) tip
 * text — only the pin's (x, y) is now geometrically grounded. If detection
 * fails (no face found, model didn't load) or a label doesn't match a known
 * zone, we silently fall back to the original LLM-guessed position so
 * nothing ever breaks.
 */
import { useEffect, useState } from 'react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { detectFace, loadImageEl } from '@/lib/faceScan';

function avgPts(pts) {
  return { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
}

// Maps a free-text label + optional side hint to a real point on the
// standard 68-point dlib landmark layout (same indices used in faceScan.js).
function resolveZonePoint(label, pts, sideHint) {
  const l = (label || '').toLowerCase();
  const side = /\bleft\b/.test(l) ? 'left' : /\bright\b/.test(l) ? 'right' : sideHint;

  if (/brow/.test(l)) {
    const left = [17, 18, 19, 20, 21].map((i) => pts[i]);
    const right = [22, 23, 24, 25, 26].map((i) => pts[i]);
    return side === 'left' ? avgPts(left) : side === 'right' ? avgPts(right) : avgPts([...left, ...right]);
  }
  if (/eye/.test(l) && !/brow/.test(l)) {
    const left = [36, 37, 38, 39, 40, 41].map((i) => pts[i]);
    const right = [42, 43, 44, 45, 46, 47].map((i) => pts[i]);
    return side === 'left' ? avgPts(left) : side === 'right' ? avgPts(right) : avgPts([...left, ...right]);
  }
  if (/cheek|contour|blush/.test(l)) {
    const left = avgPts([pts[1], pts[2], pts[41]]);
    const right = avgPts([pts[14], pts[15], pts[46]]);
    return side === 'left' ? left : side === 'right' ? right : avgPts([left, right]);
  }
  if (/lip|mouth/.test(l)) {
    if (/upper|top/.test(l)) return pts[51];
    if (/lower|bottom/.test(l)) return pts[57];
    return avgPts([pts[48], pts[51], pts[54], pts[57]]);
  }
  if (/jaw|chin/.test(l)) {
    if (/chin/.test(l)) return pts[8];
    return side === 'left' ? pts[4] : side === 'right' ? pts[12] : avgPts([pts[4], pts[8], pts[12]]);
  }
  if (/nose/.test(l)) return pts[30];
  return null; // unmatched label — caller keeps the LLM-guessed position
}

function zoneKeyOf(label) {
  const l = (label || '').toLowerCase();
  if (/brow/.test(l)) return 'brow';
  if (/eye/.test(l)) return 'eye';
  if (/cheek|contour|blush/.test(l)) return 'cheek';
  if (/lip|mouth/.test(l)) return 'lip';
  if (/jaw|chin/.test(l)) return 'jaw';
  if (/nose/.test(l)) return 'nose';
  return 'other';
}

/** Re-grounds LLM-guessed marker positions onto real detected landmarks. */
function useRealPositionedMarkers(photoDataUri, markers) {
  const [resolved, setResolved] = useState(markers);

  useEffect(() => {
    let cancelled = false;
    setResolved(markers);
    if (!photoDataUri || !markers?.length) return undefined;

    (async () => {
      try {
        const img = await loadImageEl(photoDataUri);
        const result = await detectFace(img);
        if (cancelled || !result) return;
        const pts = result.landmarks.positions;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return;

        const hasSideWord = (label) => /\bleft\b|\bright\b|upper|top|lower|bottom|\bchin\b/i.test(label || '');
        const zoneSeen = {};
        const next = markers.map((m) => {
          const zoneKey = zoneKeyOf(m.label);
          const seenIdx = zoneSeen[zoneKey] || 0;
          zoneSeen[zoneKey] = seenIdx + 1;
          // When the label itself doesn't say which side, alternate left/right
          // for repeated same-zone pins (e.g. two unlabeled "Cheekbones" pins)
          // instead of stacking both on the same centroid.
          const sideHint = hasSideWord(m.label) ? undefined : (seenIdx === 0 ? 'left' : seenIdx === 1 ? 'right' : undefined);
          const pt = resolveZonePoint(m.label, pts, sideHint);
          if (!pt) return m;
          return { ...m, x: (pt.x / w) * 100, y: (pt.y / h) * 100 };
        });
        if (!cancelled) setResolved(next);
      } catch {
        // Model failed to load/detect — keep original LLM-guessed markers.
      }
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoDataUri, markers]);

  return resolved;
}

function Pin({ marker, accent, index }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-2 flex items-center justify-center text-[10px] font-semibold shadow-md transition-transform hover:scale-110 focus-visible:scale-110"
          style={{ top: `${marker.y}%`, left: `${marker.x}%`, background: `${accent}cc`, borderColor: '#fff', color: '#fff' }}
          aria-label={`${marker.label} tip`}
          data-testid={`photo-diagram-pin-${index}`}
        >
          +
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[240px] text-xs space-y-1" data-testid={`photo-diagram-pin-content-${index}`}>
        <p className="text-[11px] uppercase tracking-wider font-medium" style={{ color: accent }}>{marker.label}</p>
        <p>{marker.tip}</p>
      </PopoverContent>
    </Popover>
  );
}

export default function PhotoMakeupDiagram({ photoDataUri, markers = [], accent = 'var(--studio-accent)' }) {
  const resolvedMarkers = useRealPositionedMarkers(photoDataUri, markers);
  if (!photoDataUri) return null;
  return (
    <div className="relative mx-auto max-w-xs rounded-xl overflow-hidden border" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid="photo-makeup-diagram">
      <img loading="lazy" decoding="async" src={photoDataUri} alt="Your photo with makeup placement pins" className="w-full h-auto block" />
      {resolvedMarkers.map((m, i) => (
        <Pin key={`${m.label}-${i}`} marker={m} accent={accent} index={i} />
      ))}
    </div>
  );
}
