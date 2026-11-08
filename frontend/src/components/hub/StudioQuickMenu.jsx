import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, ArrowUpRight, Clock, X, Loader2 } from 'lucide-react';
import { ConvAPI } from '@/lib/api';

// Press-and-hold (or right-click / menu key) quick actions for a studio card.
export function useLongPress(onLong, enabled) {
  const timer = useRef(null);
  const start = useRef(null);
  const fired = useRef(false);
  const clear = () => { clearTimeout(timer.current); timer.current = null; };
  useEffect(() => clear, []);
  if (!enabled) return { handlers: {}, consumeClick: () => false };
  return {
    handlers: {
      onPointerDown: (e) => {
        if (e.button !== 0) return;
        fired.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        const el = e.currentTarget;
        clear();
        timer.current = setTimeout(() => { fired.current = true; navigator.vibrate?.(18); onLong(el); }, 480);
      },
      onPointerMove: (e) => {
        if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) clear();
      },
      onPointerUp: clear,
      onPointerCancel: clear,
      onPointerLeave: clear,
      onContextMenu: (e) => { e.preventDefault(); clear(); fired.current = true; onLong(e.currentTarget); },
    },
    consumeClick: () => { const f = fired.current; fired.current = false; return f; },
  };
}

function rel(iso) {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
}

export function StudioQuickMenu({ menu, onClose }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const panelRef = useRef(null);
  const { studio: s, recent, rect, accent } = menu;

  useEffect(() => {
    panelRef.current?.querySelector('button')?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const startNew = async () => {
    const sm = s.subModes?.[0];
    if (s.customRoute || !s.convModes?.length || !sm) { nav(s.customRoute || `/studio/${s.key}`); return; }
    setBusy(true);
    try {
      const { data } = await ConvAPI.create(`New ${s.label}`, sm.mode, sm.genre ? { genre: sm.genre } : undefined);
      nav(`/c/${data.id}`);
    } catch {
      toast.error('Could not start a new project — opening the studio instead');
      nav(`/studio/${s.key}`);
    }
  };

  const mobile = window.innerWidth < 768;
  const style = mobile || !rect ? undefined : {
    left: Math.min(Math.max(12, rect.left + rect.width / 2 - 150), window.innerWidth - 312),
    top: Math.min(Math.max(12, rect.top + 40), window.innerHeight - 340),
  };
  const item = 'w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-white hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none transition-colors';

  return createPortal(
    <div className="fixed inset-0 z-[150]" data-testid="studio-quick-menu-overlay">
      <button type="button" aria-label="Close quick actions" className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-default" onClick={onClose} data-testid="studio-quick-menu-backdrop" />
      <div
        ref={panelRef}
        role="menu"
        aria-label={`${s.label} quick actions`}
        className={`absolute w-auto md:w-[300px] rounded-2xl border border-white/15 p-2 shadow-2xl bm-quick-in ${mobile ? 'inset-x-3 bottom-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]' : ''}`}
        style={{ ...style, background: 'rgba(11,21,40,0.94)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', boxShadow: `0 24px 60px -16px ${accent}88` }}
        data-testid={`studio-quick-menu-${s.key}`}
      >
        <div className="flex items-center justify-between px-3 pt-1 pb-2">
          <span className="text-[10px] font-mono tracking-widest uppercase" style={{ color: accent }}>{s.label} // quick actions</span>
          <button type="button" onClick={onClose} aria-label="Close" className="h-8 w-8 -mr-1 flex items-center justify-center rounded-full text-white/70 hover:bg-white/10" data-testid="studio-quick-menu-close"><X className="h-4 w-4" /></button>
        </div>
        <button type="button" role="menuitem" className={item} onClick={startNew} disabled={busy} data-testid="studio-quick-new">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Start a new project
        </button>
        <button type="button" role="menuitem" className={item} onClick={() => nav(s.customRoute || `/studio/${s.key}`)} data-testid="studio-quick-open">
          <ArrowUpRight className="h-4 w-4" /> Open studio
        </button>
        <div className="border-t border-white/10 my-1.5" />
        <p className="px-3 py-1 text-[10px] font-mono tracking-widest uppercase text-white/60">Recent</p>
        {recent.length === 0 && <p className="px-3 py-2 text-xs text-white/60" data-testid="studio-quick-no-recent">Nothing here yet — start your first project.</p>}
        {recent.map((r) => (
          <button key={r.id} type="button" role="menuitem" className={item} onClick={() => nav(`/c/${r.id}`)} data-testid={`studio-quick-recent-${r.id}`}>
            <Clock className="h-4 w-4 shrink-0 text-white/60" />
            <span className="truncate flex-1">{r.title}</span>
            <span className="text-[10px] text-white/50 shrink-0">{rel(r.updated_at)}</span>
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
