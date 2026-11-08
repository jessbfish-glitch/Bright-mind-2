/**
 * StudioDeck — "Quantum Core" hub: asymmetric glass console of studio cards
 * floating over slow liquid light leaks. Mobile = horizontal snap deck,
 * desktop = bento grid. Cards ignite (scale/opacity/gradient border/halo)
 * when centred via IntersectionObserver; tapping compresses, then the card
 * morphs to full screen before opening the studio. No photos — pure SVG/CSS.
 * Not an R3F file.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMood } from '@/contexts/MoodContext';
import { StudioSignature } from '@/components/hub/StudioSignatures';

const SKY = '#87CEEB', PURPLE = '#8A2BE2', AMBER = '#D35400', CRIMSON = '#8B0000';
const PAIRS = [[AMBER, CRIMSON], [SKY, PURPLE], [PURPLE, AMBER], [CRIMSON, PURPLE], [SKY, AMBER], [AMBER, SKY]];
const GLASS = [0.85, 0.4, 0.6, 0.25, 0.7, 0.15, 0.5, 0.8];
// Bento spans (desktop) — tall verticals interlock with wide bricks.
const SPANS = ['lg:col-span-2 lg:row-span-2', 'lg:row-span-2', '', '', 'lg:col-span-2', '', 'lg:row-span-2', '', 'lg:col-span-2', '', '', 'lg:row-span-2', 'lg:col-span-2', '', '', 'lg:col-span-2'];

function useIgnition(rootRef, mobile) {
  const [lit, setLit] = useState({});
  useEffect(() => {
    const root = mobile ? rootRef.current : null;
    const io = new IntersectionObserver((entries) => {
      setLit((prev) => {
        const n = { ...prev };
        entries.forEach((e) => { n[e.target.dataset.key] = e.isIntersecting; });
        return n;
      });
    }, mobile
      ? { root, threshold: 0.65, rootMargin: '0px -20px 0px -20px' }
      : { threshold: 0.3, rootMargin: '-18% 0px -18% 0px' });
    rootRef.current?.querySelectorAll('[data-key]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [rootRef, mobile]);
  return lit;
}

function Card({ s, i, st, lit, mobile, onLaunch }) {
  const [a, b] = PAIRS[i % PAIRS.length];
  const glass = GLASS[i % GLASS.length];
  const active = lit;
  return (
    <button
      type="button"
      data-key={s.key}
      onClick={(e) => onLaunch(s, e.currentTarget, a, b)}
      className={`group relative text-left rounded-2xl p-[1px] snap-center shrink-0 transition-[transform,opacity,box-shadow] duration-300 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${mobile ? 'w-[78vw] max-w-[300px] h-[400px]' : `min-h-[190px] ${SPANS[i % SPANS.length]}`} ${active ? 'scale-100 opacity-100' : 'scale-[0.95] opacity-50 hover:opacity-100 hover:scale-100'}`}
      style={{
        background: active ? `linear-gradient(135deg, ${a}, ${b} 60%, rgba(255,253,249,0.12))` : 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04))',
        boxShadow: active ? `0 22px 44px -12px ${a}66, 0 0 60px -20px ${b}88` : 'none',
        outline: '1px solid rgba(255,253,249,0.22)', outlineOffset: mobile ? 0 : 7,
      }}
      aria-label={`Open ${s.label}. ${s.tagline}`}
      data-testid={`studio-card-${s.key}`}
      data-active={active ? 'true' : 'false'}
    >
      <div className="h-full w-full rounded-[15px] p-4 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden" style={{ background: `rgba(11,21,40,${glass})`, backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)' }}>
        <div>
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-mono text-white/65 tracking-wider">CORE // STUDIO {String(i + 1).padStart(2, '0')}</span>
            <span className="h-2 w-2 rounded-full" style={{ background: a, boxShadow: active ? `0 0 8px ${a}` : 'none' }} />
          </div>
          <h3 className="text-lg sm:text-xl font-bold tracking-tight mt-3 text-white uppercase leading-tight">{s.label}</h3>
          <p className="text-[11px] mt-1 font-mono truncate" style={{ color: a === CRIMSON ? '#ff8a7a' : a }}>// {s.tagline}</p>
        </div>
        <div className="flex-1 min-h-[64px] flex items-center justify-center" aria-hidden="true">
          <StudioSignature studioKey={s.key} a={a === CRIMSON ? '#e0473a' : a} b={b === CRIMSON ? '#e0473a' : b} animate={active} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <span className="text-[10px] font-mono text-white/70 whitespace-nowrap" data-testid={`studio-card-${s.key}-prompt-count`}>{st.totalPrompts} PROMPTS · {st.count} PROJ</span>
          <span className="shrink-0 whitespace-nowrap text-[10px] font-mono tracking-widest text-white/90 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 group-hover:bg-white/10 transition-colors">LAUNCH SPACE</span>
        </div>
      </div>
    </button>
  );
}

export function StudioDeck({ studios, stats }) {
  const nav = useNavigate();
  const { reducedMotion } = useMood();
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [morph, setMorph] = useState(null);
  const trackRef = useRef(null);
  const lit = useIgnition(trackRef, mobile);
  const lead = studios.find((s) => lit[s.key]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setMobile(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const launch = (s, el, a, b) => {
    navigator.vibrate?.(12);
    if (reducedMotion) { nav(`/studio/${s.key}`); return; }
    const r = el.getBoundingClientRect();
    setMorph({ r, a, b, full: false });
    requestAnimationFrame(() => requestAnimationFrame(() => setMorph((m) => m && { ...m, full: true })));
    setTimeout(() => nav(`/studio/${s.key}`), 560);
  };

  const leadIdx = Math.max(0, studios.indexOf(lead));
  const [la, lb] = PAIRS[leadIdx % PAIRS.length];

  return (
    <section className="relative max-w-6xl mx-3 sm:mx-8 lg:mx-auto mb-12 rounded-[28px] overflow-hidden bm-noise" style={{ background: '#07090E' }} data-testid="studios-grid">
      {/* Layer 1 — slow liquid light leaks that follow the ignited card */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full blur-[120px] bm-leak-a" style={{ background: `${SKY}22` }} />
        <div className="absolute top-1/4 -right-20 w-96 h-96 rounded-full blur-[140px] bm-leak-b" style={{ background: `${PURPLE}30` }} />
        <div className="absolute -bottom-24 left-1/4 w-[520px] h-[420px] rounded-full blur-[150px] transition-[background-color] duration-1000" style={{ backgroundColor: `${la}33` }} />
        <div className="absolute bottom-1/3 right-1/4 w-72 h-72 rounded-full blur-[120px] transition-[background-color] duration-1000" style={{ backgroundColor: `${lb}26` }} />
      </div>
      <header className="relative px-5 sm:px-8 pt-6">
        <p className="text-[10px] font-mono tracking-widest text-[#E67E22] uppercase">Studio Dashboard</p>
        <h2 className="text-2xl font-black tracking-tight mt-1 text-white border-b border-white/10 pb-4">BRIGHTMIND <span className="text-white/30">// STUDIOS</span></h2>
      </header>
      <div
        ref={trackRef}
        className={mobile
          ? 'relative flex gap-4 overflow-x-auto snap-x snap-mandatory bm-hide-scrollbar px-[11vw] py-8'
          : 'relative grid grid-cols-2 lg:grid-cols-4 auto-rows-[minmax(200px,auto)] gap-5 px-8 py-8'}
        style={mobile ? { touchAction: 'pan-x pan-y' } : undefined}
        data-testid="studios-track"
      >
        {studios.map((s, i) => (
          <Card key={s.key} s={s} i={i} st={stats[s.key] || { count: 0, totalPrompts: 0 }} lit={!!lit[s.key]} mobile={mobile} onLaunch={launch} />
        ))}
      </div>
      {morph && (
        <div
          className="fixed z-[200] pointer-events-none"
          style={{
            left: morph.full ? 0 : morph.r.left, top: morph.full ? 0 : morph.r.top,
            width: morph.full ? '100vw' : morph.r.width, height: morph.full ? '100vh' : morph.r.height,
            borderRadius: morph.full ? 0 : 16,
            background: `radial-gradient(120% 90% at 30% 20%, ${morph.a}cc, ${morph.b}aa 45%, #07090E 85%)`,
            transition: 'left 0.32s cubic-bezier(0.22,1,0.36,1) 0.12s, top 0.32s cubic-bezier(0.22,1,0.36,1) 0.12s, width 0.32s cubic-bezier(0.22,1,0.36,1) 0.12s, height 0.32s cubic-bezier(0.22,1,0.36,1) 0.12s, border-radius 0.32s ease 0.12s',
          }}
          data-testid="studio-morph-overlay"
        />
      )}
    </section>
  );
}

export default StudioDeck;
