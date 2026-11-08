// Distinct vector "signatures" per studio — tiny SVGs, no image downloads.
const W = { width: '100%', height: '100%', viewBox: '0 0 160 80', fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };

function Wave({ a, b, animate }) {
  const hs = [18, 34, 52, 28, 62, 40, 22, 48, 30, 56, 20, 38, 26];
  return (
    <svg {...W}>
      {hs.map((h, i) => (
        <rect key={i} x={14 + i * 10.5} y={40 - h / 2} width="4" height={h} rx="2" fill={i % 3 === 0 ? '#FFFDF9' : i % 2 ? a : b}
          className={animate ? 'bm-wave-bar' : ''} style={{ animationDelay: `${i * 0.08}s`, transformOrigin: `${16 + i * 10.5}px 40px` }} />
      ))}
    </svg>
  );
}

function Crystal({ a, b, animate }) {
  return (
    <svg {...W}>
      <g className={animate ? 'bm-spin-slow' : ''} style={{ transformOrigin: '80px 40px' }} stroke={a} strokeWidth="1.2">
        <polygon points="80,6 112,26 104,64 56,64 48,26" />
        <path d="M80 6 L80 40 M48 26 L80 40 L112 26 M56 64 L80 40 L104 64" stroke={b} />
        <polygon points="80,18 98,30 92,54 68,54 62,30" stroke="#FFFDF9" strokeOpacity="0.5" />
      </g>
    </svg>
  );
}

function Nodes({ a, b, animate }) {
  const pts = [[30, 20], [62, 14], [96, 24], [128, 16], [40, 52], [78, 44], [112, 58], [138, 46], [58, 68]];
  const edges = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 5], [5, 6], [3, 7], [6, 7], [4, 8], [5, 8]];
  return (
    <svg {...W}>
      {edges.map(([i, j], k) => <line key={k} x1={pts[i][0]} y1={pts[i][1]} x2={pts[j][0]} y2={pts[j][1]} stroke={b} strokeOpacity="0.55" strokeWidth="1" />)}
      {pts.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={k % 3 ? 2.6 : 3.6} fill={k % 3 ? '#FFFDF9' : a} className={animate && k % 3 === 0 ? 'bm-pulse-dot' : ''} />)}
    </svg>
  );
}

const ARC = (cx, cy, r) => `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`;

function Arcs({ a, b, animate }) {
  return (
    <svg {...W}>
      {[30, 24, 18, 12, 6].map((r, i) => <path key={r} d={ARC(62, 70, r)} stroke={i % 2 ? '#FFFDF9' : a} strokeWidth="2" />)}
      <circle cx="112" cy="46" r="20" fill={b} fillOpacity="0.85" className={animate ? 'bm-float' : ''} />
      <path d="M92 46 A20 20 0 0 1 132 46 Z" fill={a} fillOpacity="0.9" className={animate ? 'bm-float' : ''} />
      <circle cx="126" cy="16" r="5" fill="#FFFDF9" fillOpacity="0.8" />
    </svg>
  );
}

function Bars({ a, b, animate }) {
  const hs = [18, 30, 24, 42, 36, 54, 62];
  return (
    <svg {...W}>
      {hs.map((h, i) => <rect key={i} x={30 + i * 15} y={72 - h} width="9" height={h} rx="1.5" fill={i === hs.length - 1 ? a : b} fillOpacity={0.5 + i * 0.07} className={animate ? 'bm-rise' : ''} style={{ animationDelay: `${i * 0.06}s`, transformOrigin: `0 72px` }} />)}
      <path d="M30 56 L60 46 L88 50 L118 24 L136 14" stroke="#FFFDF9" strokeWidth="1.5" />
    </svg>
  );
}

function Cards3({ a, b }) {
  return (
    <svg {...W}>
      {[-16, 0, 16].map((r, i) => (
        <g key={r} transform={`rotate(${r} 80 78)`}>
          <rect x="66" y="10" width="28" height="44" rx="3" fill="#0B1528" stroke={i === 1 ? a : b} strokeWidth="1.4" />
          {i === 1 && <path d="M80 22 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#FFFDF9" fillOpacity="0.85" />}
        </g>
      ))}
    </svg>
  );
}

function Grid({ a, b }) {
  return (
    <svg {...W}>
      {Array.from({ length: 28 }).map((_, k) => {
        const x = 34 + (k % 7) * 15, y = 14 + Math.floor(k / 7) * 15;
        const hot = k === 10 || k === 17;
        return <rect key={k} x={x} y={y} width="10" height="10" rx="2" fill={hot ? a : k % 5 === 0 ? b : 'transparent'} stroke="#FFFDF9" strokeOpacity={hot ? 0 : 0.35} />;
      })}
    </svg>
  );
}

function Bubbles({ a, b }) {
  return (
    <svg {...W}>
      <rect x="28" y="12" width="70" height="30" rx="12" stroke={a} strokeWidth="1.5" />
      <path d="M40 42 l-6 10 14 -10" stroke={a} strokeWidth="1.5" />
      <rect x="62" y="40" width="72" height="28" rx="12" fill={b} fillOpacity="0.35" stroke="#FFFDF9" strokeOpacity="0.6" />
      {[0, 1, 2].map((i) => <circle key={i} cx={86 + i * 12} cy="54" r="2.6" fill="#FFFDF9" />)}
    </svg>
  );
}

function Pen({ a, b, animate }) {
  return (
    <svg {...W}>
      <path d="M14 56 C34 20, 52 70, 72 40 S110 18, 146 44" stroke={a} strokeWidth="2.2" className={animate ? 'bm-dash' : ''} strokeDasharray="220" />
      <path d="M14 66 C40 50, 70 74, 100 60 S130 52, 146 62" stroke={b} strokeWidth="1.2" strokeOpacity="0.7" />
      <circle cx="146" cy="44" r="3" fill="#FFFDF9" />
    </svg>
  );
}

function Books({ a, b }) {
  const hs = [50, 58, 44, 62, 52, 40, 56, 48];
  return (
    <svg {...W}>
      {hs.map((h, i) => <rect key={i} x={30 + i * 13} y={70 - h} width="10" height={h} rx="1.5" fill={i % 3 === 0 ? a : i % 3 === 1 ? b : '#FFFDF9'} fillOpacity={i % 3 === 2 ? 0.25 : 0.8} />)}
      <line x1="22" y1="71" x2="138" y2="71" stroke="#FFFDF9" strokeOpacity="0.6" />
    </svg>
  );
}

function Face({ a, b, animate }) {
  const dots = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = 60 + c * 8, y = 12 + r * 11;
    if (((x - 80) ** 2) / 30 ** 2 + ((y - 40) ** 2) / 34 ** 2 <= 1) dots.push([x, y]);
  }
  return (
    <svg {...W}>
      <ellipse cx="80" cy="40" rx="30" ry="34" stroke={a} strokeWidth="1.3" />
      {dots.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1.5" fill={k % 4 ? '#FFFDF9' : b} className={animate && k % 4 === 0 ? 'bm-pulse-dot' : ''} />)}
    </svg>
  );
}

function Drop({ a, b }) {
  return (
    <svg {...W}>
      {[30, 22, 14].map((r, i) => <circle key={r} cx="80" cy="44" r={r} stroke={i ? b : a} strokeOpacity={0.4 + i * 0.2} />)}
      <path d="M80 18 C90 32, 94 40, 94 48 A14 14 0 0 1 66 48 C66 40, 70 32, 80 18Z" fill={a} fillOpacity="0.85" />
    </svg>
  );
}

function Paw({ a, b }) {
  return (
    <svg {...W}>
      <ellipse cx="80" cy="52" rx="16" ry="13" fill={a} fillOpacity="0.85" />
      {[[58, 34], [70, 22], [90, 22], [102, 34]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="6" ry="8" fill={k % 2 ? '#FFFDF9' : b} fillOpacity="0.85" />)}
    </svg>
  );
}

function Tag({ a, b }) {
  return (
    <svg {...W}>
      <path d="M40 20 h44 l20 20 -20 20 h-44z" stroke={a} strokeWidth="1.5" />
      <circle cx="52" cy="40" r="4" stroke="#FFFDF9" />
      {[0, 1, 2].map((i) => <rect key={i} x={112 + i * 10} y={58 - (i + 1) * 12} width="6" height={(i + 1) * 12} rx="1" fill={i === 2 ? a : b} />)}
    </svg>
  );
}

function Blueprint({ a, b }) {
  return (
    <svg {...W}>
      {Array.from({ length: 9 }).map((_, i) => <line key={`v${i}`} x1={24 + i * 14} y1="8" x2={24 + i * 14} y2="72" stroke="#FFFDF9" strokeOpacity="0.12" />)}
      {Array.from({ length: 5 }).map((_, i) => <line key={`h${i}`} x1="24" y1={12 + i * 14} x2="136" y2={12 + i * 14} stroke="#FFFDF9" strokeOpacity="0.12" />)}
      <rect x="44" y="26" width="72" height="8" fill={a} fillOpacity="0.85" />
      <rect x="50" y="34" width="8" height="30" fill={b} fillOpacity="0.85" />
      <rect x="102" y="34" width="8" height="30" fill={b} fillOpacity="0.85" />
      {Array.from({ length: 12 }).map((_, i) => <line key={`t${i}`} x1={40 + i * 7} y1="70" x2={40 + i * 7} y2={i % 2 ? 67 : 64} stroke={a} />)}
    </svg>
  );
}

function Orbit({ a, b, animate }) {
  return (
    <svg {...W}>
      <circle cx="80" cy="40" r="26" stroke="#FFFDF9" strokeOpacity="0.3" strokeDasharray="3 4" className={animate ? 'bm-spin-slow' : ''} style={{ transformOrigin: '80px 40px' }} />
      <circle cx="80" cy="40" r="9" fill={a} />
      <circle cx="106" cy="40" r="4" fill={b} />
    </svg>
  );
}

const MAP = {
  library: Books, chat: Bubbles, writing: Pen, ad: Arcs, analysis: Nodes, imagine: Crystal, tarot: Cards3,
  songwriting: Wave, animalkingdom: Paw, shopping: Tag, selfimprovement: Arcs, schedule: Grid, financial: Bars,
  faceanalysis: Face, skinstudio: Drop, workshop: Blueprint,
};

export function StudioSignature({ studioKey, a, b, animate }) {
  const C = MAP[studioKey] || Orbit;
  return <div className="w-full h-full max-h-28"><C a={a} b={b} animate={animate} /></div>;
}
