/**
 * ChartWheel — a glowing SVG natal wheel with a real zodiac ring.
 *
 * Draws:
 *   - Outer zodiac ring split into 12 signs (30° each), rotated so the
 *     Ascendant sits at the classic 9-o'clock (left) position.
 *   - Element-tinted sign wedges (fire=red, earth=green, air=gold, water=teal)
 *     with soft gradient fills.
 *   - Sign glyphs at the midpoint of each wedge.
 *   - 12 house cusps radiating from the center, with the Ascendant / MC axis
 *     accented and labeled.
 *   - House numbers inside each pie slice.
 *   - Every planet placed at its true ecliptic longitude with a small glyph +
 *     an outer tick mark on the zodiac ring. Retrograde planets get an "Rx".
 *   - Aspect lines between planets, colored by aspect type (harmonious /
 *     tense / neutral). Only major aspects are drawn.
 *   - Ambient magical glow that echoes the surrounding studio accent.
 *
 * Props:
 *   chart:  the object returned by `/api/astro/chart` (see natal_chart.py)
 *   size:   optional SVG canvas size in pixels (default 520)
 *   accent: optional CSS color for the accent halo (default reads
 *           `--studio-accent` from the enclosing themed shell, falling
 *           back to gold).
 */
import { useMemo } from 'react';

const SIGNS = [
  { name: 'Aries',       glyph: '\u2648', element: 'fire'  },
  { name: 'Taurus',      glyph: '\u2649', element: 'earth' },
  { name: 'Gemini',      glyph: '\u264A', element: 'air'   },
  { name: 'Cancer',      glyph: '\u264B', element: 'water' },
  { name: 'Leo',         glyph: '\u264C', element: 'fire'  },
  { name: 'Virgo',       glyph: '\u264D', element: 'earth' },
  { name: 'Libra',       glyph: '\u264E', element: 'air'   },
  { name: 'Scorpio',     glyph: '\u264F', element: 'water' },
  { name: 'Sagittarius', glyph: '\u2650', element: 'fire'  },
  { name: 'Capricorn',   glyph: '\u2651', element: 'earth' },
  { name: 'Aquarius',    glyph: '\u2652', element: 'air'   },
  { name: 'Pisces',      glyph: '\u2653', element: 'water' },
];

const ELEMENT_COLORS = {
  fire:  { fill: 'rgba(220, 38, 38, 0.14)',  stroke: 'rgba(220, 38, 38, 0.55)',  glow: '#f87171' },
  earth: { fill: 'rgba(22, 163, 74, 0.13)',  stroke: 'rgba(22, 163, 74, 0.55)',  glow: '#4ade80' },
  air:   { fill: 'rgba(234, 179, 8, 0.14)',  stroke: 'rgba(234, 179, 8, 0.55)',  glow: '#facc15' },
  water: { fill: 'rgba(6, 182, 212, 0.14)',  stroke: 'rgba(6, 182, 212, 0.55)',  glow: '#22d3ee' },
};

const PLANET_GLYPHS = {
  'Sun':        '\u2609',
  'Moon':       '\u263D',
  'Mercury':    '\u263F',
  'Venus':      '\u2640',
  'Mars':       '\u2642',
  'Jupiter':    '\u2643',
  'Saturn':     '\u2644',
  'Uranus':     '\u2645',
  'Neptune':    '\u2646',
  'Pluto':      '\u2647',
  'Chiron':     '\u26B7',
  'North Node': '\u260A',
  'South Node': '\u260B',
  'Lilith':     '\u26B8',
};

const ASPECT_STYLE = {
  conjunction: { color: '#fde68a', width: 1.5, dash: '' },
  sextile:     { color: '#60a5fa', width: 1.1, dash: '2 3' },
  square:      { color: '#f87171', width: 1.4, dash: '' },
  trine:       { color: '#86efac', width: 1.4, dash: '' },
  opposition:  { color: '#f97316', width: 1.4, dash: '' },
  quincunx:    { color: '#a3a3a3', width: 0.9, dash: '1 3' },
};

// Signs contribute 30° each. `Aries` starts at longitude 0°.
const SIGN_INDEX = Object.fromEntries(SIGNS.map((s, i) => [s.name, i]));

function signIndex(name) {
  return SIGN_INDEX[name] ?? 0;
}

/**
 * Convert an astrology longitude (0–360°, counter-clockwise starting at Aries)
 * into an SVG angle in radians, given the chart is rotated so the ASC sits at
 * the LEFT (9 o'clock) position. Screen y is inverted, so we flip sin.
 */
function makeProject(cx, cy, ascLon) {
  return (lon, r) => {
    // In screen space: 0° = right, angles grow clockwise. In astrology
    // longitudes grow counter-clockwise from 0° Aries. Placing ASC at
    // screen-180° means: screen_angle = 180 - (lon - ascLon)
    const deg = 180 - (lon - ascLon);
    const rad = (deg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy - r * Math.sin(rad),
    };
  };
}

function arcPath(cx, cy, rOuter, rInner, startLon, endLon, ascLon) {
  const p = makeProject(cx, cy, ascLon);
  const p1 = p(startLon, rOuter);
  const p2 = p(endLon,   rOuter);
  const p3 = p(endLon,   rInner);
  const p4 = p(startLon, rInner);
  // The wedge spans 30° so `large-arc-flag` = 0.
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 0 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

// De-clutter overlapping planet glyphs by nudging them apart along the ring.
// Simple 1D sweep: sort planets by longitude (screen-space projected order),
// then push neighbors that are closer than `minGap` degrees apart.
function distributePlanets(planets, ascLon, minGap = 7) {
  const items = planets
    .filter((pl) => typeof pl.longitude === 'number')
    .map((pl) => ({
      ...pl,
      // Screen degree: 0..360 going clockwise from the right (matching
      // makeProject) so the sweep is monotonic on the ring.
      _screen: (((180 - (pl.longitude - ascLon)) % 360) + 360) % 360,
    }))
    .sort((a, b) => a._screen - b._screen);

  // Two passes forward + backward for stability.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < items.length; i++) {
      const diff = items[i]._screen - items[i - 1]._screen;
      if (diff < minGap) items[i]._screen = items[i - 1]._screen + minGap;
    }
    for (let i = items.length - 2; i >= 0; i--) {
      const diff = items[i + 1]._screen - items[i]._screen;
      if (diff < minGap) items[i]._screen = items[i + 1]._screen - minGap;
    }
  }
  return items;
}

export default function ChartWheel({ chart, size = 520, accent }) {
  const view = useMemo(() => {
    if (!chart) return null;

    const cx = size / 2;
    const cy = size / 2;

    // Radii (all relative to size so the wheel scales nicely).
    const rOuter    = size * 0.485;
    const rSign     = size * 0.410;
    const rHouseOut = size * 0.400;
    const rPlanet   = size * 0.328;
    const rHouseIn  = size * 0.190;
    const rInnerCore = size * 0.055;
    const rTickIn   = size * 0.410;
    const rTickOut  = size * 0.428;

    // Ascendant longitude — prefer explicit; fall back to House 1 cusp.
    let ascLon = 0;
    const h1 = (chart.houses || []).find((h) => h.house === 1);
    if (h1 && typeof h1.cusp_longitude === 'number') {
      ascLon = h1.cusp_longitude;
    } else if (chart.angles?.ascendant) {
      // Fall back to sign+degree if cusp_longitude wasn't saved.
      ascLon = signIndex(chart.angles.ascendant.sign) * 30 + (chart.angles.ascendant.degree || 0);
    }

    const proj = makeProject(cx, cy, ascLon);

    // Build sign wedges.
    const wedges = SIGNS.map((s, i) => {
      const startLon = i * 30;
      const endLon   = (i + 1) * 30;
      const midLon   = startLon + 15;
      const midPt    = proj(midLon, (rSign + rOuter) / 2);
      return {
        ...s,
        i,
        path: arcPath(cx, cy, rOuter, rSign, startLon, endLon, ascLon),
        mid:  midPt,
      };
    });

    // House cusps: use provided longitudes when available; otherwise
    // rebuild from sign+degree.
    const houses = (chart.houses || []).map((h) => {
      const cusp =
        typeof h.cusp_longitude === 'number'
          ? h.cusp_longitude
          : signIndex(h.sign) * 30 + (h.degree || 0);
      return { ...h, cusp };
    });

    const houseLines = houses.map((h) => {
      const outer = proj(h.cusp, rHouseOut);
      const inner = proj(h.cusp, rHouseIn);
      return { ...h, outer, inner };
    });

    // House number label positions (midpoint between this cusp and the
    // next cusp).
    const houseLabels = houseLines.map((h, i) => {
      const next = houseLines[(i + 1) % 12];
      let midCusp = (h.cusp + next.cusp) / 2;
      // Wrap-around handling: if next < h, the midpoint straddles 0°.
      if (next.cusp < h.cusp) midCusp = ((h.cusp + next.cusp + 360) / 2) % 360;
      const p = proj(midCusp, (rHouseOut + rHouseIn) / 2 + 5);
      return { house: h.house, ...p };
    });

    // Distribute planets (avoid glyph overlap on the ring).
    const displayed = distributePlanets(chart.planets || [], ascLon);

    const planets = displayed.map((pl) => {
      // True position on the ring (used for tick mark).
      const truePt = proj(pl.longitude, rPlanet);
      // Displaced screen angle in astrology-longitude space.
      const displacedLon = ascLon + (180 - pl._screen);
      const glyphPt = proj(displacedLon, rPlanet);
      const tickA   = proj(displacedLon, rTickIn);
      const tickB   = proj(displacedLon, rTickOut);
      // Connector line from displaced glyph position to true position.
      const conA    = proj(displacedLon, rPlanet - size * 0.02);
      const conB    = proj(pl.longitude, rSign);
      return {
        ...pl,
        glyph: PLANET_GLYPHS[pl.name] || pl.name.slice(0, 2),
        glyphPt,
        truePt,
        tickA,
        tickB,
        conA,
        conB,
      };
    });

    // Aspect lines — only major aspects; use true longitudes so lines land
    // inside the wheel, not on the displaced glyph ring.
    const aspects = (chart.aspects || [])
      .filter((a) => ASPECT_STYLE[a.type] && a.type !== 'conjunction')
      .map((a, i) => {
        const pa = (chart.planets || []).find((p) => p.name === a.a);
        const pb = (chart.planets || []).find((p) => p.name === a.b);
        if (!pa || !pb || typeof pa.longitude !== 'number' || typeof pb.longitude !== 'number') return null;
        const A = proj(pa.longitude, rHouseIn - 3);
        const B = proj(pb.longitude, rHouseIn - 3);
        const style = ASPECT_STYLE[a.type];
        return { key: `${a.a}-${a.type}-${a.b}-${i}`, A, B, style };
      })
      .filter(Boolean);

    return {
      cx, cy, size, ascLon,
      rOuter, rSign, rHouseOut, rHouseIn, rPlanet, rInnerCore,
      wedges, houseLines, houseLabels, planets, aspects,
    };
  }, [chart, size]);

  if (!chart || !view) return null;

  const accentColor = accent || 'var(--studio-accent, hsl(45, 92%, 60%))';

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ filter: `drop-shadow(0 8px 32px color-mix(in oklab, ${accentColor} 30%, transparent))` }}
      data-testid="chart-wheel"
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        style={{ width: '100%', maxWidth: size, height: 'auto' }}
        role="img"
        aria-label="Natal chart wheel"
      >
        <defs>
          <radialGradient id="wheelCoreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%"  stopColor={accentColor} stopOpacity="0.5" />
            <stop offset="60%" stopColor={accentColor} stopOpacity="0.08" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wheelBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%"  stopColor="rgba(255,255,255,0.02)" />
            <stop offset="70%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
          </radialGradient>
          <filter id="wheelGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Backdrop wash */}
        <circle cx={view.cx} cy={view.cy} r={view.rOuter + 2} fill="url(#wheelBg)" />

        {/* Sign wedges */}
        {view.wedges.map((w) => {
          const c = ELEMENT_COLORS[w.element];
          return (
            <g key={w.name}>
              <path d={w.path} fill={c.fill} stroke={c.stroke} strokeWidth="0.5" />
              <text
                x={w.mid.x}
                y={w.mid.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={size * 0.038}
                fill={c.glow}
                style={{ filter: `drop-shadow(0 0 4px ${c.glow})`, fontFamily: 'serif' }}
                data-testid={`chart-wheel-sign-${w.name.toLowerCase()}`}
              >
                {w.glyph}
              </text>
            </g>
          );
        })}

        {/* Concentric ring lines */}
        <circle cx={view.cx} cy={view.cy} r={view.rOuter}    fill="none" stroke={accentColor} strokeOpacity="0.75" strokeWidth="1.2" />
        <circle cx={view.cx} cy={view.cy} r={view.rSign}     fill="none" stroke={accentColor} strokeOpacity="0.45" strokeWidth="0.7" />
        <circle cx={view.cx} cy={view.cy} r={view.rHouseOut} fill="none" stroke={accentColor} strokeOpacity="0.35" strokeWidth="0.6" />
        <circle cx={view.cx} cy={view.cy} r={view.rHouseIn}  fill="none" stroke={accentColor} strokeOpacity="0.45" strokeWidth="0.6" />

        {/* Fine 1° tick marks (every 5°) on the outer zodiac band */}
        {Array.from({ length: 72 }, (_, i) => i * 5).map((deg) => {
          const isMajor = deg % 30 === 0;
          const p1 = makeProject(view.cx, view.cy, view.ascLon)(deg, view.rOuter);
          const p2 = makeProject(view.cx, view.cy, view.ascLon)(
            deg,
            view.rOuter - (isMajor ? 12 : 5),
          );
          return (
            <line
              key={`tick-${deg}`}
              x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y}
              stroke={accentColor}
              strokeOpacity={isMajor ? 0.8 : 0.4}
              strokeWidth={isMajor ? 1 : 0.5}
            />
          );
        })}

        {/* House cusp lines */}
        {view.houseLines.map((h) => {
          const isAngular = h.house === 1 || h.house === 4 || h.house === 7 || h.house === 10;
          return (
            <line
              key={`cusp-${h.house}`}
              x1={h.outer.x} y1={h.outer.y}
              x2={h.inner.x} y2={h.inner.y}
              stroke={isAngular ? accentColor : 'rgba(255,255,255,0.35)'}
              strokeOpacity={isAngular ? 0.95 : 0.4}
              strokeWidth={isAngular ? 1.6 : 0.8}
              strokeDasharray={isAngular ? '' : '3 3'}
            />
          );
        })}

        {/* House numbers */}
        {view.houseLabels.map((h) => (
          <text
            key={`hlabel-${h.house}`}
            x={h.x} y={h.y}
            textAnchor="middle" dominantBaseline="central"
            fontSize={size * 0.020}
            fill="rgba(255,255,255,0.55)"
            style={{ fontFamily: 'Space Grotesk, sans-serif', letterSpacing: '0.05em' }}
          >
            {h.house}
          </text>
        ))}

        {/* Angle labels (ASC / MC / DSC / IC) */}
        {view.houseLines.filter((h) => [1, 4, 7, 10].includes(h.house)).map((h) => {
          const label = { 1: 'ASC', 10: 'MC', 7: 'DSC', 4: 'IC' }[h.house];
          const p = makeProject(view.cx, view.cy, view.ascLon)(h.cusp, view.rOuter + size * 0.038);
          return (
            <text
              key={`ang-${h.house}`}
              x={p.x} y={p.y}
              textAnchor="middle" dominantBaseline="central"
              fontSize={size * 0.022}
              fontWeight="700"
              fill={accentColor}
              style={{
                fontFamily: 'Space Grotesk, sans-serif',
                letterSpacing: '0.12em',
                filter: `drop-shadow(0 0 4px ${accentColor})`,
              }}
              data-testid={`chart-wheel-angle-${label.toLowerCase()}`}
            >
              {label}
            </text>
          );
        })}

        {/* Aspect lines (drawn before planets so glyphs sit on top) */}
        {view.aspects.map((a) => (
          <line
            key={a.key}
            x1={a.A.x} y1={a.A.y} x2={a.B.x} y2={a.B.y}
            stroke={a.style.color}
            strokeOpacity="0.55"
            strokeWidth={a.style.width}
            strokeDasharray={a.style.dash}
            strokeLinecap="round"
          />
        ))}

        {/* Central core glow */}
        <circle cx={view.cx} cy={view.cy} r={view.rHouseIn - 4} fill="url(#wheelCoreGlow)" />
        <circle cx={view.cx} cy={view.cy} r={view.rInnerCore}
                fill={accentColor}
                opacity="0.35"
                style={{ filter: `drop-shadow(0 0 12px ${accentColor})` }} />

        {/* Planets */}
        {view.planets.map((pl) => (
          <g key={pl.name} data-testid={`chart-wheel-planet-${pl.name.toLowerCase().replace(/\s/g, '-')}`}>
            {/* Tick on the outer ring showing true longitude */}
            <line
              x1={pl.tickA.x} y1={pl.tickA.y} x2={pl.tickB.x} y2={pl.tickB.y}
              stroke={accentColor} strokeOpacity="0.9" strokeWidth="1.6"
              style={{ filter: `drop-shadow(0 0 3px ${accentColor})` }}
            />
            {/* Connector from displaced glyph back to true position on the sign ring */}
            <line
              x1={pl.conA.x} y1={pl.conA.y} x2={pl.conB.x} y2={pl.conB.y}
              stroke="rgba(255,255,255,0.25)"
              strokeWidth="0.5"
              strokeDasharray="1 2"
            />
            {/* Glyph background */}
            <circle
              cx={pl.glyphPt.x} cy={pl.glyphPt.y} r={size * 0.030}
              fill="rgba(0,0,0,0.55)"
              stroke={accentColor}
              strokeOpacity="0.7"
              strokeWidth="1"
              style={{ filter: `drop-shadow(0 0 6px ${accentColor})` }}
            />
            <text
              x={pl.glyphPt.x} y={pl.glyphPt.y + size * 0.002}
              textAnchor="middle" dominantBaseline="central"
              fontSize={size * 0.032}
              fill="#fff"
              filter="url(#wheelGlow)"
              style={{ fontFamily: 'serif' }}
            >
              {pl.glyph}
            </text>
            {pl.retrograde && (
              <text
                x={pl.glyphPt.x + size * 0.026}
                y={pl.glyphPt.y - size * 0.022}
                textAnchor="middle" dominantBaseline="central"
                fontSize={size * 0.020}
                fontWeight="700"
                fill="#f87171"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                Rx
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
