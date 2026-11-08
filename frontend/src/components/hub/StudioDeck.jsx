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
import { DndContext, closestCenter, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, rectSortingStrategy, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDownUp, Check, CornerDownRight } from 'lucide-react';
import { useMood } from '@/contexts/MoodContext';
import { StudioSignature } from '@/components/hub/StudioSignatures';
import { StudioQuickMenu, useLongPress } from '@/components/hub/StudioQuickMenu';
import { useDeviceTier } from '@/hooks/useDeviceTier';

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

function Card({ s, i, st, lit, mobile, onLaunch, reorder, onOpenLatest, onQuick }) {
  const [a, b] = PAIRS[i % PAIRS.length];
  const glass = GLASS[i % GLASS.length];
  const active = lit || reorder;
  const sortable = useSortable({ id: s.key, disabled: !reorder });
  const press = useLongPress((el) => onQuick(s, el, a), !reorder);
  const launch = (e) => { if (press.consumeClick()) return; if (!reorder) onLaunch(s, e.currentTarget, a, b); };
  return (
    <div
      ref={sortable.setNodeRef}
      {...(reorder ? { ...sortable.attributes, ...sortable.listeners } : press.handlers)}
      role="button"
      tabIndex={0}
      data-key={s.key}
      onClick={launch}
      onKeyDown={(e) => {
        if (reorder) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(e); }
        if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); onQuick(s, e.currentTarget, a); }
      }}
      aria-haspopup={reorder ? undefined : 'menu'}
      className={`group relative text-left rounded-2xl p-[1px] snap-center shrink-0 cursor-pointer bm-no-callout transition-[transform,opacity,box-shadow] duration-300 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${mobile && !reorder ? 'w-[78vw] max-w-[300px] h-[380px]' : `min-h-[190px] ${reorder ? '' : SPANS[i % SPANS.length]}`} ${active ? 'scale-100 opacity-100' : 'scale-[0.96] opacity-80 hover:opacity-100 hover:scale-100'} ${reorder ? 'touch-none cursor-grab active:cursor-grabbing' : ''} ${sortable.isDragging ? 'z-20' : ''}`}
      style={{
        transform: reorder ? CSS.Transform.toString(sortable.transform) : undefined,
        transition: reorder ? sortable.transition : undefined,
        background: active ? `linear-gradient(135deg, ${a}, ${b} 60%, rgba(255,253,249,0.12))` : 'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04))',
        boxShadow: sortable.isDragging ? `0 30px 60px -10px ${a}aa` : active ? `0 22px 44px -12px ${a}66, 0 0 60px -20px ${b}88` : 'none',
        outline: '1px solid rgba(255,253,249,0.22)', outlineOffset: mobile ? 0 : 7,
      }}
      aria-label={reorder ? `${s.label}. Drag to reorder.` : `Open ${s.label}. ${s.tagline}. Press and hold for quick actions.`}
      data-testid={`studio-card-${s.key}`}
      data-active={active ? 'true' : 'false'}
    >
      <div className="h-full w-full rounded-[15px] p-4 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden bm-card-glass" style={{ background: `rgba(11,21,40,${glass})` }}>
        <div>
          <div className="flex justify-between items-center">
            <span className="text-[9px] font-mono text-white/65 tracking-wider">CORE // STUDIO {String(i + 1).padStart(2, '0')}</span>
            <span className="h-2 w-2 rounded-full" style={{ background: a, boxShadow: active ? `0 0 8px ${a}` : 'none' }} />
          </div>
          <h3 className="text-lg sm:text-xl font-bold tracking-tight mt-3 text-white uppercase leading-tight">{s.label}</h3>
          <p className="text-[11px] mt-1 font-mono truncate text-white/85">// {s.tagline}</p>
          {st.latest && !reorder && (
            <span
              role="link"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); onOpenLatest(st.latest.id); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onOpenLatest(st.latest.id); } }}
              className="mt-2 flex items-center gap-1 text-[11px] text-white/85 hover:text-white truncate max-w-full rounded-md bg-white/5 hover:bg-white/10 px-1.5 py-1 w-fit"
              title={`Continue: ${st.latest.title}`}
              aria-label={`Continue your latest ${s.label} project: ${st.latest.title}`}
              data-testid={`studio-card-${s.key}-latest`}
            >
              <CornerDownRight className="h-3 w-3 shrink-0" /> <span className="truncate">{st.latest.title}</span>
            </span>
          )}
        </div>
        <div className="flex-1 min-h-[64px] flex items-center justify-center" aria-hidden="true">
          <StudioSignature studioKey={s.key} a={a === CRIMSON ? '#e0473a' : a} b={b === CRIMSON ? '#e0473a' : b} animate={active} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <span className="text-[10px] font-mono text-white/70 whitespace-nowrap" data-testid={`studio-card-${s.key}-prompt-count`}>{st.totalPrompts} PROMPTS · {st.count} PROJ</span>
          <span className="shrink-0 whitespace-nowrap text-[10px] font-mono tracking-widest text-white/90 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 group-hover:bg-white/10 transition-colors">{reorder ? 'DRAG' : 'LAUNCH SPACE'}</span>
        </div>
      </div>
    </div>
  );
}

export function StudioDeck({ studios, stats, onReorder }) {
  const nav = useNavigate();
  const { reducedMotion } = useMood();
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [morph, setMorph] = useState(null);
  const [reorder, setReorder] = useState(false);
  const [quick, setQuick] = useState(null);
  const { lowPower } = useDeviceTier();
  const openQuick = (s, el, accent) => setQuick({ studio: s, recent: stats[s.key]?.recent || [], rect: el.getBoundingClientRect(), accent });
  const trackRef = useRef(null);
  const lit = useIgnition(trackRef, mobile && !reorder);
  const lead = studios.find((s) => lit[s.key]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const keys = studios.map((s) => s.key);
    onReorder?.(arrayMove(keys, keys.indexOf(active.id), keys.indexOf(over.id)));
  };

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
    <section className={`relative max-w-6xl mx-3 sm:mx-8 lg:mx-auto mb-12 rounded-[28px] overflow-hidden bm-noise ${lowPower ? 'bm-low-power' : ''}`} style={{ background: '#07090E' }} data-testid="studios-grid">
      {/* Layer 1 — slow liquid light leaks that follow the ignited card */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full blur-[120px] bm-leak-a" style={{ background: `${SKY}22` }} />
        <div className="absolute top-1/4 -right-20 w-96 h-96 rounded-full blur-[140px] bm-leak-b" style={{ background: `${PURPLE}30` }} />
        <div className="absolute -bottom-24 left-1/4 w-[520px] h-[420px] rounded-full blur-[150px] transition-[background-color] duration-1000" style={{ backgroundColor: `${la}33` }} />
        <div className="absolute bottom-1/3 right-1/4 w-72 h-72 rounded-full blur-[120px] transition-[background-color] duration-1000" style={{ backgroundColor: `${lb}26` }} />
      </div>
      <header className="relative px-5 sm:px-8 pt-6">
        <p className="text-[10px] font-mono tracking-widest text-[#E67E22] uppercase">Studio Dashboard</p>
        <div className="flex items-end justify-between gap-3 border-b border-white/10 pb-4 mt-1">
          <h2 className="text-2xl font-black tracking-tight text-white">BRIGHTMIND <span className="text-white/60">// STUDIOS</span></h2>
          <button
            type="button"
            onClick={() => setReorder((v) => !v)}
            className="shrink-0 flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-[11px] font-mono tracking-wider text-white"
            aria-pressed={reorder}
            data-testid="studio-reorder-toggle"
          >
            {reorder ? <><Check className="h-3.5 w-3.5" /> DONE</> : <><ArrowDownUp className="h-3.5 w-3.5" /> REORDER</>}
          </button>
        </div>
        {reorder
          ? <p className="text-[11px] text-white/75 mt-2" data-testid="studio-reorder-hint">Drag cards to put your favourites first. Your order is saved to your account.</p>
          : <p className="text-[11px] text-white/60 mt-2" data-testid="studio-quick-hint">Tip: press and hold a card for quick actions.</p>}
      </header>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={studios.map((s) => s.key)} strategy={rectSortingStrategy}>
      <div
        ref={trackRef}
        className={mobile && !reorder
          ? 'relative flex gap-4 overflow-x-auto snap-x snap-mandatory bm-hide-scrollbar px-[11vw] py-8'
          : `relative grid ${mobile ? 'grid-cols-2 gap-3 px-4' : 'grid-cols-2 lg:grid-cols-4 gap-5 px-8'} auto-rows-[minmax(200px,auto)] py-8`}
        style={mobile && !reorder ? { touchAction: 'pan-x pan-y' } : undefined}
        data-testid="studios-track"
      >
        {studios.map((s, i) => (
          <Card key={s.key} s={s} i={i} st={stats[s.key] || { count: 0, totalPrompts: 0 }} lit={!!lit[s.key]} mobile={mobile} onLaunch={launch} reorder={reorder} onOpenLatest={(id) => nav(`/c/${id}`)} onQuick={openQuick} />
        ))}
      </div>
      </SortableContext>
      </DndContext>
      {quick && <StudioQuickMenu menu={quick} onClose={() => setQuick(null)} />}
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
