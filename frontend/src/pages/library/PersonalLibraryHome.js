/**
 * PersonalLibraryHome — "everything you've ever saved, in one place."
 *
 * Two fully independent view modes, toggleable (persisted to localStorage
 * `bm_library_viewmode`), both fed by the same data/action layer:
 *
 *   1. "Cards" (default) — ultra-modern minimalist mobile dashboard: dark
 *      matte background, single accent color reserved for ACTIVE states
 *      only, a horizontally-scrollable segmented filter row, a persistent
 *      pinned carousel, card-style rows with a long-press-to-reveal action
 *      row, and a lightweight bottom action bar (view + sort) on small
 *      screens. Two selectable sub-variants ("metal" muted-graphite/teal,
 *      "neon" charcoal/electric-teal), persisted separately.
 *
 *   2. "Explorer" — Windows File Explorer-style desktop-class layout:
 *      deep-teal/slate monochrome (per brief) + a gold accent for
 *      active/selected states (kept cohesive with the rest of BrightMind,
 *      which uses gold as its one site-wide accent). Breadcrumb bar at
 *      top, a horizontal "folder tree" row of Quick-Access-style tiles
 *      (studios as folders, plus All/Pinned), a sortable Name/Date/Category
 *      detail table (Category column hidden on phones — Name + Date only),
 *      a kebab per-row menu for actions (Pin/Doc/Rename/Delete — no
 *      long-press here, a single click opens the item like a double-click
 *      would in a real file explorer), and a Windows-style status bar
 *      fixed to the bottom (item count + pinned/sync status).
 *
 * Deliberately NOT a chat interface — this is the one studio that's a pure
 * visual gallery/dashboard aggregated from every other studio. Clicking an
 * item still opens it in its native home (e.g. a conversation opens its
 * normal chat thread) — only the BROWSING layer here is custom.
 *
 * Dev notes:
 *   - Font: the Explorer brief asked for Inter/Segoe UI; neither is in this
 *     project's approved font list, so UI text uses Figtree (already the
 *     app's body font) — same clean, data-dense feel, same visual family.
 *   - Safe-area aware: header/bottom-bar/status-bar padding respects
 *     env(safe-area-inset-top/bottom) for notched devices + PWA standalone.
 *   - Motion: color/opacity transitions use 150ms ease-out (brief asked for
 *     ~160ms; 150 is Tailwind's nearest token and visually identical).
 *     Long-press threshold (Cards view only) is 480ms. Nothing animates
 *     `transition-all`.
 *   - Touch targets: interactive icons are 44px (h-11/w-11) in Cards — the
 *     established baseline already used elsewhere in this app. Explorer
 *     uses denser 36/32px controls intentionally (desktop-class density,
 *     per brief), with a kebab-menu fallback so touch users don't need
 *     precision taps on tiny targets.
 *   - Cards: long-press reveals the action row on touch devices; the
 *     chevron on each row is ALSO directly tappable/clickable, so mouse
 *     users (no long-press) get the same actions with a single click.
 *   - Shared state: search `query` is shared between both views; each view
 *     keeps its own independent filter/sort state otherwise, so switching
 *     views never clobbers the other view's filters.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Search, Star, Trash2, Pencil, LayoutGrid, List as ListIcon,
  Inbox, Compass, FileText, ChevronLeft, ChevronRight, Printer,
  Palette, ArrowUpDown, Check, Home, MoreVertical, Cloud,
  ChevronUp, ChevronDown, Folder, LayoutPanelTop,
} from 'lucide-react';
import { ConversationDocDialog } from '@/components/ConversationDocDialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  ConvAPI, FaceAnalysisAPI, SpreadsAPI, SelfImprovementAPI,
} from '@/lib/api';
import { STUDIOS, STUDIO_BY_KEY } from '@/lib/studios';
import { logSwallowed } from '@/lib/devlog';

// mode -> owning studio, built once from STUDIOS (excluding the Library
// studio itself, which also declares a `chat` subMode just to get a route).
const MODE_TO_STUDIO = {};
for (const s of STUDIOS) {
  if (s.key === 'library') continue;
  for (const sm of s.subModes || []) {
    if (sm.mode && !(sm.mode in MODE_TO_STUDIO)) MODE_TO_STUDIO[sm.mode] = s.key;
  }
}

const VARIANT_KEY = 'bm_library_variant';
const LONG_PRESS_MS = 480;

// ── Two selectable visual variants — a single accent color each, used
// strictly for ACTIVE/selected states (chips, pin star, focus rings). ──
const VARIANTS = {
  metal: {
    name: 'Metal',
    bg: 'radial-gradient(1100px 650px at 50% -12%, #2a2824 0%, transparent 60%), ' +
        'radial-gradient(800px 550px at 100% 105%, #163330 0%, transparent 55%), #121110',
    headerBg: 'rgba(18,17,16,0.82)',
    surface: '#1b1a17',
    surfaceElevated: '#242220',
    border: '#332f29',
    text: '#f3ede2',
    muted: '#a79b86',
    accent: '#1f8f86',
    accentSoft: 'rgba(31,143,134,0.16)',
    accentText: '#f3ede2',
  },
  neon: {
    name: 'Neon',
    bg: 'radial-gradient(1100px 650px at 50% -12%, #16181b 0%, transparent 60%), ' +
        'radial-gradient(800px 550px at 100% 105%, #0e2422 0%, transparent 55%), #09090a',
    headerBg: 'rgba(9,9,10,0.82)',
    surface: '#131415',
    surfaceElevated: '#1a1c1e',
    border: '#272a2d',
    text: '#f5f5f4',
    muted: '#8d9196',
    accent: '#2de8c8',
    accentSoft: 'rgba(45,232,200,0.14)',
    accentText: '#052e2a',
  },
};

const ACTION_BTN = 'h-11 w-11 rounded-full flex items-center justify-center transition-colors duration-150 active:scale-95';

const VIEW_MODE_KEY = 'bm_library_viewmode';

// ── "Explorer" view palette — deep teal/slate monochrome (per brief), with
// a BRIGHTER gold accent for active/selected states so it stays cohesive
// with the rest of BrightMind (which uses gold as its single site-wide
// accent), and a layered dark-jewel-toned teal background (two soft teal
// glows over a near-black base) for depth/dimensionality instead of one
// flat color.
// Font note: the brief asked for Inter/Segoe UI, which aren't in this
// project's approved font list — using Figtree (already the app body font)
// for row/UI text instead, which gives the same clean, data-dense feel.
const EXPLORER = {
  bg: 'radial-gradient(1200px 700px at 50% -10%, #0f4a42 0%, transparent 60%), ' +
      'radial-gradient(900px 620px at 100% 108%, #0a3a3a 0%, transparent 55%), #02110f',
  headerBg: 'rgba(3,20,19,0.86)',
  panel: '#0a3330',
  panelHover: '#10433e',
  border: '#1a544c',
  textPrimary: '#f1f6f4',
  textSecondary: '#86afa7',
  textTertiary: '#52756e',
  accent: '#f2bd4f',
  accentGlow: 'rgba(242,189,79,0.42)',
  accentSoft: 'rgba(242,189,79,0.17)',
};

// ── Shared view-mode toggle — rendered in both views' header area so
// switching between "Cards" and "Explorer" is always one tap away. ──
function ModeToggle({ mode, onChange, accent, accentText = '#06201c', muted, surface }) {
  return (
    <div className="flex items-center rounded-full p-0.5 shrink-0" style={{ background: surface }} data-testid="library-mode-toggle">
      <button
        onClick={() => onChange('cards')}
        className="h-7 px-2.5 rounded-full text-[10px] font-semibold uppercase tracking-wide flex items-center gap-1 transition-colors duration-150"
        style={mode === 'cards' ? { background: accent, color: accentText } : { color: muted }}
        data-testid="library-mode-cards"
      >
        <LayoutPanelTop className="h-3 w-3" /> Cards
      </button>
      <button
        onClick={() => onChange('explorer')}
        className="h-7 px-2.5 rounded-full text-[10px] font-semibold uppercase tracking-wide flex items-center gap-1 transition-colors duration-150"
        style={mode === 'explorer' ? { background: accent, color: accentText } : { color: muted }}
        data-testid="library-mode-explorer"
      >
        <Folder className="h-3 w-3" /> Explorer
      </button>
    </div>
  );
}

// ── Explorer "folder tree" tile (horizontal row on all breakpoints, per
// brief's mobile choice — icon tile + label, Windows Quick-Access style). ──
function FolderTile({ icon: Icon, label, active, onClick, testId }) {
  return (
    <button
      onClick={onClick}
      className="shrink-0 w-[70px] flex flex-col items-center gap-1.5 py-1.5 rounded-lg transition-colors duration-150"
      data-testid={testId}
    >
      <div
        className="h-9 w-9 rounded-md flex items-center justify-center transition-colors duration-150"
        style={active
          ? { background: EXPLORER.accentSoft, color: EXPLORER.accent, border: `1px solid ${EXPLORER.accent}`, boxShadow: `0 0 12px ${EXPLORER.accentGlow}` }
          : { background: EXPLORER.panel, color: EXPLORER.textSecondary, border: `1px solid ${EXPLORER.border}` }}
      >
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </div>
      <span className="text-[9.5px] font-medium truncate max-w-full" style={{ color: active ? EXPLORER.textPrimary : EXPLORER.textSecondary }}>{label}</span>
    </button>
  );
}

// ── Explorer "detail view" row — single click opens, kebab menu for
// actions (Windows context-menu equivalent; no long-press needed here). ──
function ExplorerRow({ it, onOpen, onTogglePin, onOpenDoc, onRename, onDelete }) {
  return (
    <div
      className="lib-explorer-row flex items-center px-3 h-11 text-[13px] cursor-pointer"
      style={{ borderBottom: `1px solid ${EXPLORER.border}` }}
      onClick={onOpen}
      data-testid={`library-explorer-row-${it.kind}-${it.id}`}
    >
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <it.Icon className="h-4 w-4 shrink-0" style={{ color: it.pinned ? EXPLORER.accent : EXPLORER.textSecondary }} strokeWidth={1.75} />
        <span className="truncate" style={{ color: EXPLORER.textPrimary }} data-testid={`library-explorer-row-title-${it.id}`}>{it.title}</span>
        {it.pinned && <Star className="h-3 w-3 shrink-0" fill={EXPLORER.accent} style={{ color: EXPLORER.accent }} />}
      </div>
      <div className="w-[88px] sm:w-28 shrink-0 text-right sm:text-left text-[11px]" style={{ color: EXPLORER.textSecondary }}>{relTime(it.updated_at)}</div>
      <div className="hidden sm:block w-32 shrink-0 text-[11px] truncate" style={{ color: EXPLORER.textSecondary }}>{it.studioLabel}</div>
      <div className="w-9 shrink-0 flex items-center justify-center">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="h-7 w-7 rounded flex items-center justify-center transition-colors duration-150"
              style={{ color: EXPLORER.textTertiary }}
              aria-label="More actions"
              data-testid={`library-explorer-menu-${it.id}`}
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" style={{ background: EXPLORER.panel, borderColor: EXPLORER.border, color: EXPLORER.textPrimary }}>
            {it.canPin && (
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onTogglePin(); }} data-testid={`library-explorer-pin-${it.id}`}>
                <Star className="h-3.5 w-3.5 mr-2" fill={it.pinned ? 'currentColor' : 'none'} /> {it.pinned ? 'Unpin' : 'Pin'}
              </DropdownMenuItem>
            )}
            {it.canDoc && (
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onOpenDoc(); }} data-testid={`library-explorer-doc-${it.id}`}>
                <FileText className="h-3.5 w-3.5 mr-2" /> Document
              </DropdownMenuItem>
            )}
            {it.canRename && (
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onRename(); }} data-testid={`library-explorer-rename-${it.id}`}>
                <Pencil className="h-3.5 w-3.5 mr-2" /> Rename
              </DropdownMenuItem>
            )}
            {it.canDelete && (
              <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-red-400 focus:text-red-400" data-testid={`library-explorer-delete-${it.id}`}>
                <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

function relTime(iso) {
  if (!iso) return '\u2014';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function keyOf(it) { return `${it.kind}-${it.id}`; }

// ── Pinned carousel chip ─────────────────────────────────────────────────
function PinnedChip({ it, v, onOpen }) {
  return (
    <button
      onClick={onOpen}
      className="shrink-0 w-[136px] rounded-2xl p-3 text-left flex flex-col gap-2.5 transition-transform duration-150 active:scale-[0.97]"
      style={{ background: v.surfaceElevated, border: `1px solid ${v.border}` }}
      data-testid={`library-pinned-chip-${it.kind}-${it.id}`}
    >
      <div className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ background: v.accentSoft, color: v.accent }}>
        <it.Icon className="h-4 w-4" strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold truncate" style={{ color: v.text }}>{it.title}</p>
        <p className="text-[9.5px] uppercase tracking-wider truncate mt-0.5" style={{ color: v.muted }}>{it.studioLabel}</p>
      </div>
    </button>
  );
}

// ── Main item row (list or grid) ────────────────────────────────────────
function ItemRow({ it, v, view, revealed, onToggleReveal, onOpen, onTogglePin, onOpenDoc, onRename, onDelete }) {
  const timerRef = useRef(null);
  const suppressClick = useRef(false);

  const startPress = () => {
    timerRef.current = setTimeout(() => {
      suppressClick.current = true;
      onToggleReveal(true);
    }, LONG_PRESS_MS);
  };
  const clearPress = () => { if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; } };

  const handleClick = () => {
    if (suppressClick.current) { suppressClick.current = false; return; }
    if (revealed) { onToggleReveal(false); return; }
    onOpen();
  };

  const stop = (e) => e.stopPropagation();

  const actions = (
    <div
      className={`flex items-center gap-1 overflow-hidden transition-[max-height,opacity] duration-150 ease-out ${revealed ? 'max-h-12 opacity-100 mt-2.5' : 'max-h-0 opacity-0'}`}
      onPointerDown={stop}
      data-testid={`library-actions-${it.kind}-${it.id}`}
    >
      {it.canPin && (
        <button
          onClick={(e) => { stop(e); onTogglePin(); }}
          className={ACTION_BTN}
          style={{ color: it.pinned ? v.accent : v.muted, background: v.surface }}
          aria-label={it.pinned ? 'Unpin' : 'Pin'}
          data-testid={`library-pin-${it.id}`}
        >
          <Star className="h-4 w-4" fill={it.pinned ? 'currentColor' : 'none'} />
        </button>
      )}
      {it.canDoc && (
        <button
          onClick={(e) => { stop(e); onOpenDoc(); }}
          className={ACTION_BTN}
          style={{ color: v.muted, background: v.surface }}
          aria-label="Document / PDF"
          data-testid={`library-doc-${it.id}`}
        >
          <FileText className="h-4 w-4" />
        </button>
      )}
      {it.canRename && (
        <button
          onClick={(e) => { stop(e); onRename(); }}
          className={ACTION_BTN}
          style={{ color: v.muted, background: v.surface }}
          aria-label="Rename"
          data-testid={`library-rename-${it.id}`}
        >
          <Pencil className="h-4 w-4" />
        </button>
      )}
      {it.canDelete && (
        <button
          onClick={(e) => { stop(e); onDelete(); }}
          className={ACTION_BTN}
          style={{ color: '#e8615a', background: v.surface }}
          aria-label="Delete"
          data-testid={`library-delete-${it.id}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  if (view === 'grid') {
    return (
      <div
        onPointerDown={startPress}
        onPointerUp={clearPress}
        onPointerLeave={clearPress}
        onPointerCancel={clearPress}
        onClick={handleClick}
        className="rounded-2xl p-3.5 cursor-pointer select-none transition-colors duration-150"
        style={{ background: v.surface, border: `1px solid ${v.border}` }}
        data-testid={`library-card-${it.kind}-${it.id}`}
      >
        <div className="flex items-start justify-between">
          <div className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: v.surfaceElevated, color: it.pinned ? v.accent : v.text }}>
            <it.Icon className="h-5 w-5" strokeWidth={2} />
          </div>
          <button
            onClick={(e) => { stop(e); onToggleReveal(!revealed); }}
            onPointerDown={stop}
            className="h-8 w-8 -mr-1 -mt-1 flex items-center justify-center rounded-full"
            style={{ color: v.muted }}
            aria-label="More actions"
          >
            <ChevronRight className={`h-4 w-4 transition-transform duration-150 ${revealed ? 'rotate-90' : ''}`} />
          </button>
        </div>
        <p className="text-[15px] font-semibold leading-snug mt-3 line-clamp-2" style={{ color: v.text }} data-testid={`library-card-title-${it.id}`}>{it.title}</p>
        <div className="flex items-center gap-1.5 mt-1.5 text-[10.5px]">
          <span className="uppercase tracking-wider font-medium" style={{ color: v.muted }}>{it.studioLabel}</span>
          <span style={{ color: v.muted, opacity: 0.6 }}>&middot;</span>
          <span style={{ color: v.muted, opacity: 0.85 }}>{relTime(it.updated_at)}</span>
          {it.pinned && <Star className="h-3 w-3 ml-auto shrink-0" fill={v.accent} style={{ color: v.accent }} />}
        </div>
        {actions}
      </div>
    );
  }

  return (
    <div
      onPointerDown={startPress}
      onPointerUp={clearPress}
      onPointerLeave={clearPress}
      onPointerCancel={clearPress}
      onClick={handleClick}
      className="rounded-2xl px-3.5 py-3 cursor-pointer select-none transition-colors duration-150"
      style={{ background: v.surface, border: `1px solid ${v.border}` }}
      data-testid={`library-card-${it.kind}-${it.id}`}
    >
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: v.surfaceElevated, color: it.pinned ? v.accent : v.text }}>
          <it.Icon className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold truncate" style={{ color: v.text }} data-testid={`library-card-title-${it.id}`}>{it.title}</p>
          <div className="flex items-center gap-1.5 mt-1 text-[11px]">
            <span className="uppercase tracking-wider font-medium" style={{ color: v.muted }}>{it.studioLabel}</span>
            <span style={{ color: v.muted, opacity: 0.6 }}>&middot;</span>
            <span style={{ color: v.muted, opacity: 0.85 }}>{relTime(it.updated_at)}</span>
          </div>
        </div>
        {it.pinned && <Star className="h-3.5 w-3.5 shrink-0" fill={v.accent} style={{ color: v.accent }} />}
        <button
          onClick={(e) => { stop(e); onToggleReveal(!revealed); }}
          onPointerDown={stop}
          className="h-8 w-8 flex items-center justify-center rounded-full shrink-0"
          style={{ color: v.muted }}
          aria-label="More actions"
        >
          <ChevronRight className={`h-4 w-4 transition-transform duration-150 ${revealed ? 'rotate-90' : ''}`} />
        </button>
      </div>
      {actions}
    </div>
  );
}

export default function PersonalLibraryHome() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [studioFilter, setStudioFilter] = useState('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('pinned'); // pinned | recent | alpha
  const [view, setView] = useState('list'); // list | grid
  const [docItem, setDocItem] = useState(null);
  const [revealedKey, setRevealedKey] = useState(null);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [variantKey, setVariantKey] = useState(() => {
    try { return localStorage.getItem(VARIANT_KEY) || 'metal'; } catch { return 'metal'; }
  });
  const v = VARIANTS[variantKey] || VARIANTS.metal;

  const cycleVariant = () => {
    const next = variantKey === 'metal' ? 'neon' : 'metal';
    setVariantKey(next);
    try { localStorage.setItem(VARIANT_KEY, next); } catch { /* storage unavailable — session-only, fine */ }
  };

  // ── View mode: "cards" (default, previous redesign) vs "explorer"
  // (Windows File Explorer-style directory tree + detail table). ──
  const [viewMode, setViewMode] = useState(() => {
    try { return localStorage.getItem(VIEW_MODE_KEY) || 'cards'; } catch { return 'cards'; }
  });
  const setViewModeAndSave = (next) => {
    setViewMode(next);
    try { localStorage.setItem(VIEW_MODE_KEY, next); } catch { /* storage unavailable — session-only, fine */ }
  };

  // Explorer-only filter/sort state (kept independent of Cards' own
  // studioFilter/pinnedOnly/sortBy so switching views never clobbers them).
  const [explorerFolder, setExplorerFolder] = useState('all'); // 'all' | 'pinned' | studioKey
  const [sortCol, setSortCol] = useState('date'); // name | date | category
  const [sortDir, setSortDir] = useState('desc'); // asc | desc

  const toggleSort = (col) => {
    if (col === sortCol) { setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); return; }
    setSortCol(col);
    setSortDir(col === 'date' ? 'desc' : 'asc');
  };

  const sortIndicator = (col) => {
    if (col !== sortCol) return null;
    return sortDir === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
  };

  const load = async () => {
    setLoading(true);
    const [convsR, faceR, spreadsR, plansR] = await Promise.allSettled([
      ConvAPI.list(),
      FaceAnalysisAPI.get(),
      SpreadsAPI.list(),
      SelfImprovementAPI.listActionPlans(),
    ]);

    const next = [];

    if (convsR.status === 'fulfilled') {
      for (const c of convsR.value.data || []) {
        const studioKey = MODE_TO_STUDIO[c.mode] || 'chat';
        const meta = STUDIO_BY_KEY[studioKey];
        next.push({
          kind: 'conversation',
          id: c.id,
          title: c.title || 'Untitled',
          studioKey,
          studioLabel: meta?.label || 'Chat',
          Icon: meta?.icon || Compass,
          updated_at: c.updated_at || c.created_at,
          pinned: !!c.pinned,
          openPath: `/c/${c.id}`,
          canPin: true,
          canRename: true,
          canDelete: true,
          canDoc: true,
          doc_text: c.doc_text || null,
        });
      }
    } else {
      logSwallowed('PersonalLibraryHome: load conversations', convsR.reason);
    }

    if (faceR.status === 'fulfilled' && faceR.value.data?.summary) {
      const f = faceR.value.data;
      next.push({
        kind: 'face_report',
        id: 'face-report',
        title: 'My Deep Face Report',
        studioKey: 'faceanalysis',
        studioLabel: 'Face Analysis',
        Icon: STUDIO_BY_KEY.faceanalysis?.icon || Compass,
        updated_at: f.updated_at,
        pinned: false,
        openPath: '/studio/faceanalysis',
        canPin: false,
        canRename: false,
        canDelete: false,
      });
    } else if (faceR.status === 'rejected') {
      logSwallowed('PersonalLibraryHome: load face report', faceR.reason);
    }

    if (spreadsR.status === 'fulfilled') {
      for (const s of spreadsR.value.data?.spreads || []) {
        next.push({
          kind: 'tarot_spread',
          id: s.id,
          title: s.name || 'Custom spread',
          studioKey: 'tarot',
          studioLabel: 'Tarot',
          Icon: STUDIO_BY_KEY.tarot?.icon || Compass,
          updated_at: s.created_at,
          pinned: false,
          openPath: '/studio/tarot',
          canPin: false,
          canRename: false,
          canDelete: true,
          deleteFn: () => SpreadsAPI.remove(s.id),
        });
      }
    } else {
      logSwallowed('PersonalLibraryHome: load tarot spreads', spreadsR.reason);
    }

    if (plansR.status === 'fulfilled') {
      for (const p of plansR.value.data?.items || []) {
        next.push({
          kind: 'action_plan',
          id: p.id,
          title: p.title || 'Action plan',
          studioKey: 'selfimprovement',
          studioLabel: 'Self Improvement',
          Icon: STUDIO_BY_KEY.selfimprovement?.icon || Compass,
          updated_at: p.created_at,
          pinned: false,
          openPath: '/studio/selfimprovement',
          canPin: false,
          canRename: false,
          canDelete: true,
          deleteFn: () => SelfImprovementAPI.deleteActionPlan(p.id),
        });
      }
    } else {
      logSwallowed('PersonalLibraryHome: load action plans', plansR.reason);
    }

    setItems(next);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const studioChips = useMemo(() => {
    const seen = new Map();
    for (const it of items) {
      if (!seen.has(it.studioKey)) seen.set(it.studioKey, it.studioLabel);
    }
    return [...seen.entries()];
  }, [items]);

  const pinnedForCarousel = useMemo(() => {
    let list = items.filter((it) => it.pinned);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((it) => it.title.toLowerCase().includes(q));
    }
    return list;
  }, [items, query]);

  const visible = useMemo(() => {
    let list = items;
    if (studioFilter !== 'all') list = list.filter((it) => it.studioKey === studioFilter);
    if (pinnedOnly) list = list.filter((it) => it.pinned);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((it) => it.title.toLowerCase().includes(q));
    }
    const sorted = [...list];
    if (sortBy === 'alpha') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'recent') {
      sorted.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
    } else {
      sorted.sort((a, b) => {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        return (b.updated_at || '').localeCompare(a.updated_at || '');
      });
    }
    return sorted;
  }, [items, studioFilter, pinnedOnly, query, sortBy]);

  const explorerVisible = useMemo(() => {
    let list = items;
    if (explorerFolder === 'pinned') list = list.filter((it) => it.pinned);
    else if (explorerFolder !== 'all') list = list.filter((it) => it.studioKey === explorerFolder);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((it) => it.title.toLowerCase().includes(q));
    }
    const sorted = [...list];
    sorted.sort((a, b) => {
      let cmp = 0;
      if (sortCol === 'name') cmp = a.title.localeCompare(b.title);
      else if (sortCol === 'category') cmp = a.studioLabel.localeCompare(b.studioLabel);
      else cmp = (a.updated_at || '').localeCompare(b.updated_at || '');
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [items, explorerFolder, query, sortCol, sortDir]);

  const togglePin = async (it) => {
    try {
      await ConvAPI.togglePin(it.id, !it.pinned);
      setItems((prev) => prev.map((x) => (x.id === it.id && x.kind === 'conversation' ? { ...x, pinned: !x.pinned } : x)));
    } catch {
      toast.error('Could not update');
    }
  };

  const renameItem = async (it) => {
    const next = window.prompt('Rename', it.title);
    if (!next || !next.trim() || next.trim() === it.title) return;
    try {
      await ConvAPI.rename(it.id, next.trim());
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, title: next.trim() } : x)));
    } catch {
      toast.error('Could not rename');
    }
  };

  const deleteItem = async (it) => {
    try {
      if (it.deleteFn) await it.deleteFn();
      else await ConvAPI.remove(it.id);
      setItems((prev) => prev.filter((x) => !(x.id === it.id && x.kind === it.kind)));
      setRevealedKey(null);
      toast.success('Deleted');
    } catch {
      toast.error('Could not delete');
    }
  };

  const printAsPdf = () => {
    document.body.classList.add('bm-print-themed-only');
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove('bm-print-themed-only'), 500);
    }, 50);
  };

  const SORT_OPTIONS = [
    { key: 'pinned', label: 'Pinned first' },
    { key: 'recent', label: 'Most recent' },
    { key: 'alpha', label: 'Alphabetical' },
  ];

  return (
    <div
      className="min-h-screen relative"
      style={viewMode === 'explorer'
        ? { background: EXPLORER.bg, color: EXPLORER.textPrimary, colorScheme: 'dark' }
        : { background: v.bg, color: v.text, colorScheme: 'dark' }}
      data-testid="library-page"
    >
      {/* subtle micro-texture — kept extremely faint (matte, not decorative) */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 mix-blend-overlay"
        style={{
          opacity: 0.035,
          backgroundImage:
            'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/><feColorMatrix values=\'0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.6 0\'/></filter><rect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/></svg>")',
        }}
      />

      {/* ══════════════════════ CARDS VIEW ══════════════════════ */}
      {viewMode === 'cards' && (
      <>
      {/* ── Header: compact single row, safe-area aware ─────────────── */}
      <div data-print-hide="true" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <header
          className="sticky top-0 z-30 h-14 flex items-center px-4 backdrop-blur-md border-b"
          style={{ borderColor: v.border, background: v.headerBg }}
        >
          <button
            onClick={() => nav('/')}
            className="flex items-center gap-1 text-xs uppercase tracking-[0.14em] font-medium rounded-full h-9 pl-1.5 pr-2.5 -ml-1.5"
            style={{ color: v.muted }}
            data-testid="library-back-button"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
            Studios
          </button>
          <h1 className="font-display-alt absolute left-1/2 -translate-x-1/2 text-lg font-semibold tracking-tight" style={{ color: v.text }}>
            Library
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <ModeToggle mode={viewMode} onChange={setViewModeAndSave} accent={v.accent} accentText={v.accentText} muted={v.muted} surface={v.surfaceElevated} />
            <button
              onClick={printAsPdf}
              className="h-10 w-10 flex items-center justify-center rounded-full shrink-0"
              style={{ color: v.accent }}
              aria-label="Print / Export"
              title="Print / Export"
              data-testid="library-export-button"
            >
              <Printer className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </header>
      </div>

      {/* ── Search ────────────────────────────────────────────────────── */}
      <div data-print-hide="true" className="px-4 pt-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: v.muted }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search everything you've saved…"
            className="w-full h-11 rounded-2xl pl-10 pr-4 text-sm outline-none transition-colors duration-150"
            style={{ background: v.surfaceElevated, color: v.text, border: `1px solid ${v.border}` }}
            data-testid="library-search-input"
          />
        </div>
      </div>

      {/* ── Segmented filter row (horizontally scrollable) + view/sort/variant ── */}
      <div data-print-hide="true" className="flex items-center gap-2 px-4 py-3">
        <div className="flex-1 min-w-0 overflow-x-auto bm-no-scrollbar flex items-center gap-2">
          <button
            onClick={() => setStudioFilter('all')}
            className="shrink-0 h-10 px-3.5 rounded-xl text-xs font-medium transition-colors duration-150"
            style={studioFilter === 'all'
              ? { background: v.accent, color: v.accentText, boxShadow: `0 4px 16px ${v.accent}40` }
              : { background: v.surfaceElevated, color: v.muted, border: `1px solid ${v.border}` }}
            data-testid="library-filter-all"
          >
            All
          </button>
          {studioChips.map(([key, label]) => {
            const Icon = STUDIO_BY_KEY[key]?.icon || Compass;
            const active = studioFilter === key;
            return (
              <button
                key={key}
                onClick={() => setStudioFilter(key)}
                className="shrink-0 h-10 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
                style={active
                  ? { background: v.accent, color: v.accentText, boxShadow: `0 4px 16px ${v.accent}40` }
                  : { background: v.surfaceElevated, color: v.muted, border: `1px solid ${v.border}` }}
                data-testid={`library-filter-${key}`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                {label}
              </button>
            );
          })}
          <button
            onClick={() => setPinnedOnly((p) => !p)}
            className="shrink-0 h-10 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
            style={pinnedOnly
              ? { background: v.accent, color: v.accentText, boxShadow: `0 4px 16px ${v.accent}40` }
              : { background: v.surfaceElevated, color: v.muted, border: `1px solid ${v.border}` }}
            data-testid="library-filter-pinned"
          >
            <Star className="h-3.5 w-3.5" strokeWidth={2} fill={pinnedOnly ? 'currentColor' : 'none'} />
            Pinned
          </button>
        </div>
        <div className="flex items-center gap-1 shrink-0 pl-1">
          <button
            onClick={() => setView((p) => (p === 'grid' ? 'list' : 'grid'))}
            className="h-10 w-10 rounded-full flex items-center justify-center transition-colors duration-150"
            style={{ background: v.surfaceElevated, color: v.muted }}
            aria-label={view === 'grid' ? 'Switch to list view' : 'Switch to grid view'}
            data-testid="library-view-toggle"
          >
            {view === 'grid' ? <ListIcon className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </button>
          <button
            onClick={() => setSortSheetOpen(true)}
            className="h-10 w-10 rounded-full flex items-center justify-center transition-colors duration-150"
            style={{ background: v.surfaceElevated, color: v.muted }}
            aria-label="Sort"
            data-testid="library-sort-button"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
          <button
            onClick={cycleVariant}
            className="h-10 w-10 rounded-full flex items-center justify-center transition-colors duration-150"
            style={{ background: v.surfaceElevated, color: v.accent }}
            aria-label={`Switch look (currently ${v.name})`}
            title={`Look: ${v.name} — tap to switch`}
            data-testid="library-variant-toggle"
          >
            <Palette className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── Pinned carousel — persistent, independent of active filter ── */}
      {!loading && pinnedForCarousel.length > 0 && (
        <div data-print-hide="true" className="pb-1">
          <p className="text-[10px] uppercase tracking-[0.2em] mb-2 px-4" style={{ color: v.muted }}>Pinned</p>
          <div className="flex gap-2.5 overflow-x-auto bm-no-scrollbar px-4 pb-1" data-testid="library-pinned-carousel">
            {pinnedForCarousel.map((it) => (
              <PinnedChip key={`pin-${keyOf(it)}`} it={it} v={v} onOpen={() => nav(it.openPath)} />
            ))}
          </div>
        </div>
      )}

      {/* ── Content ───────────────────────────────────────────────────── */}
      <main className="px-4 pb-28 sm:pb-10 pt-1" data-testid="library-content">
        {loading && (
          <div className={view === 'grid' ? 'grid grid-cols-2 lg:grid-cols-3 gap-3' : 'flex flex-col gap-2.5'} data-testid="library-loading">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 rounded-2xl animate-pulse" style={{ background: v.surface, border: `1px solid ${v.border}` }} />
            ))}
          </div>
        )}

        {!loading && visible.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center" data-testid="library-empty">
            <div className="h-14 w-14 rounded-full flex items-center justify-center mb-4" style={{ background: v.surfaceElevated }}>
              <Inbox className="h-6 w-6" style={{ color: v.muted }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: v.text }}>Nothing here yet</p>
            <p className="text-xs mt-1 max-w-xs" style={{ color: v.muted }}>
              {items.length === 0
                ? "Everything you save across every studio will show up here."
                : 'Nothing matches your current search or filters.'}
            </p>
            {items.length === 0 && (
              <button
                onClick={() => nav('/')}
                className="mt-5 h-11 px-5 rounded-full text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150"
                style={{ background: v.accent, color: v.accentText }}
                data-testid="library-explore-button"
              >
                <Compass className="h-4 w-4" /> Explore studios
              </button>
            )}
          </div>
        )}

        {!loading && visible.length > 0 && (
          <div
            className={view === 'grid' ? 'grid grid-cols-2 lg:grid-cols-3 gap-3' : 'flex flex-col gap-2.5'}
            data-testid="library-items"
          >
            {visible.map((it) => {
              const k = keyOf(it);
              return (
                <ItemRow
                  key={k}
                  it={it}
                  v={v}
                  view={view}
                  revealed={revealedKey === k}
                  onToggleReveal={(open) => setRevealedKey(open ? k : null)}
                  onOpen={() => nav(it.openPath)}
                  onTogglePin={() => togglePin(it)}
                  onOpenDoc={() => setDocItem(it)}
                  onRename={() => renameItem(it)}
                  onDelete={() => deleteItem(it)}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* ── Lightweight bottom action bar — mobile only, safe-area aware ── */}
      <div
        data-print-hide="true"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-center gap-10 backdrop-blur-md border-t"
        style={{ borderColor: v.border, background: v.headerBg, paddingBottom: 'env(safe-area-inset-bottom)' }}
        data-testid="library-bottom-bar"
      >
        <button
          onClick={() => setSortSheetOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2.5 px-6 min-w-[72px]"
          style={{ color: v.muted }}
          data-testid="library-bottom-sort-button"
        >
          <ArrowUpDown className="h-5 w-5" />
          <span className="text-[10px] font-medium uppercase tracking-wider">Sort</span>
        </button>
        <button
          onClick={() => setView((p) => (p === 'grid' ? 'list' : 'grid'))}
          className="flex flex-col items-center gap-0.5 py-2.5 px-6 min-w-[72px]"
          style={{ color: v.muted }}
          data-testid="library-bottom-view-button"
        >
          {view === 'grid' ? <ListIcon className="h-5 w-5" /> : <LayoutGrid className="h-5 w-5" />}
          <span className="text-[10px] font-medium uppercase tracking-wider">View</span>
        </button>
      </div>

      {/* Sort sheet */}
      <Sheet open={sortSheetOpen} onOpenChange={setSortSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl" style={{ background: v.surface, color: v.text, borderColor: v.border }} data-testid="library-sort-sheet">
          <SheetHeader>
            <SheetTitle style={{ color: v.text }}>Sort by</SheetTitle>
          </SheetHeader>
          <div className="py-2 space-y-1">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => { setSortBy(opt.key); setSortSheetOpen(false); }}
                className="w-full h-12 px-3 rounded-xl flex items-center justify-between text-sm font-medium transition-colors duration-150"
                style={{ background: sortBy === opt.key ? v.accentSoft : 'transparent', color: sortBy === opt.key ? v.accent : v.text }}
                data-testid={`library-sort-option-${opt.key}`}
              >
                {opt.label}
                {sortBy === opt.key && <Check className="h-4 w-4" />}
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
      </>
      )}

      {/* ══════════════════════ EXPLORER VIEW ══════════════════════ */}
      {viewMode === 'explorer' && (
      <>
      {/* ── Breadcrumb bar: back + path + mode toggle + export ──────── */}
      <div data-print-hide="true" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <header
          className="sticky top-0 z-30 h-12 flex items-center px-3 gap-1.5 backdrop-blur-md border-b"
          style={{ borderColor: EXPLORER.border, background: EXPLORER.headerBg }}
        >
          <button
            onClick={() => nav('/')}
            className="h-8 w-8 -ml-1 rounded flex items-center justify-center shrink-0"
            style={{ color: EXPLORER.textSecondary }}
            aria-label="Studios"
            data-testid="library-explorer-home-button"
          >
            <Home className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <nav className="flex items-center gap-1 min-w-0 flex-1 text-[13px]" aria-label="Breadcrumb" data-testid="library-breadcrumb">
            <button
              onClick={() => setExplorerFolder('all')}
              className="truncate"
              style={{ color: explorerFolder === 'all' ? EXPLORER.textPrimary : EXPLORER.textSecondary, fontWeight: explorerFolder === 'all' ? 600 : 400 }}
              data-testid="library-breadcrumb-home"
            >
              Library
            </button>
            {explorerFolder !== 'all' && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: EXPLORER.textTertiary }} />
                <span className="truncate font-semibold" style={{ color: EXPLORER.textPrimary }} data-testid="library-breadcrumb-current">
                  {explorerFolder === 'pinned' ? 'Pinned' : (STUDIO_BY_KEY[explorerFolder]?.label || explorerFolder)}
                </span>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2 shrink-0">
            <ModeToggle mode={viewMode} onChange={setViewModeAndSave} accent={EXPLORER.accent} muted={EXPLORER.textSecondary} surface={EXPLORER.panel} />
            <button
              onClick={printAsPdf}
              className="h-8 w-8 flex items-center justify-center rounded shrink-0"
              style={{ color: EXPLORER.accent }}
              aria-label="Print / Export"
              title="Print / Export"
              data-testid="library-explorer-export-button"
            >
              <Printer className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </header>
      </div>

      {/* ── Search ────────────────────────────────────────────────── */}
      <div data-print-hide="true" className="px-3 pt-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5" style={{ color: EXPLORER.textTertiary }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="w-full h-9 rounded-md pl-9 pr-3 text-sm outline-none transition-colors duration-150"
            style={{ background: EXPLORER.panel, color: EXPLORER.textPrimary, border: `1px solid ${EXPLORER.border}` }}
            data-testid="library-explorer-search-input"
          />
        </div>
      </div>

      {/* ── Folder tree — horizontal row of icon tiles ("Quick Access" style) ── */}
      <div data-print-hide="true" className="flex items-center gap-1.5 overflow-x-auto bm-no-scrollbar px-3 py-2.5" style={{ borderBottom: `1px solid ${EXPLORER.border}` }} data-testid="library-folder-tree">
        <FolderTile icon={Home} label="All" active={explorerFolder === 'all'} onClick={() => setExplorerFolder('all')} testId="library-folder-all" />
        <FolderTile icon={Star} label="Pinned" active={explorerFolder === 'pinned'} onClick={() => setExplorerFolder('pinned')} testId="library-folder-pinned" />
        {studioChips.map(([key, label]) => (
          <FolderTile
            key={key}
            icon={STUDIO_BY_KEY[key]?.icon || Compass}
            label={label}
            active={explorerFolder === key}
            onClick={() => setExplorerFolder(key)}
            testId={`library-folder-${key}`}
          />
        ))}
      </div>

      {/* ── Detail view: sortable column header + rows ──────────────── */}
      <div className="px-0 pb-10">
        {!loading && (
          <div
            className="flex items-center px-3 h-9 text-[10px] uppercase tracking-wider font-semibold select-none"
            style={{ color: EXPLORER.textTertiary, borderBottom: `1px solid ${EXPLORER.border}`, background: EXPLORER.panel }}
            data-testid="library-detail-header"
          >
            <button onClick={() => toggleSort('name')} className="flex-1 min-w-0 flex items-center gap-1 text-left" data-testid="library-sort-col-name">
              Name {sortIndicator('name')}
            </button>
            <button onClick={() => toggleSort('date')} className="w-[88px] sm:w-28 shrink-0 flex items-center gap-1 justify-end sm:justify-start" data-testid="library-sort-col-date">
              Date {sortIndicator('date')}
            </button>
            <button onClick={() => toggleSort('category')} className="hidden sm:flex w-32 shrink-0 items-center gap-1" data-testid="library-sort-col-category">
              Category {sortIndicator('category')}
            </button>
            <div className="w-9 shrink-0" />
          </div>
        )}

        {loading && (
          <div className="flex flex-col" data-testid="library-explorer-loading">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-11 animate-pulse" style={{ borderBottom: `1px solid ${EXPLORER.border}`, background: i % 2 ? 'transparent' : EXPLORER.panel }} />
            ))}
          </div>
        )}

        {!loading && explorerVisible.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4" data-testid="library-explorer-empty">
            <div className="h-12 w-12 rounded-md flex items-center justify-center mb-3" style={{ background: EXPLORER.panel, border: `1px solid ${EXPLORER.border}` }}>
              <Inbox className="h-5 w-5" style={{ color: EXPLORER.textSecondary }} />
            </div>
            <p className="text-sm font-semibold" style={{ color: EXPLORER.textPrimary }}>This folder is empty</p>
            <p className="text-xs mt-1 max-w-xs" style={{ color: EXPLORER.textSecondary }}>
              {items.length === 0 ? 'Everything you save across every studio will show up here.' : 'Nothing matches your current search or folder.'}
            </p>
          </div>
        )}

        {!loading && explorerVisible.length > 0 && (
          <div data-testid="library-explorer-rows">
            {explorerVisible.map((it) => (
              <ExplorerRow
                key={keyOf(it)}
                it={it}
                onOpen={() => nav(it.openPath)}
                onTogglePin={() => togglePin(it)}
                onOpenDoc={() => setDocItem(it)}
                onRename={() => renameItem(it)}
                onDelete={() => deleteItem(it)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Status bar — Windows Explorer-style footer ──────────────── */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-between px-3 h-8 text-[10.5px] backdrop-blur-md border-t"
        style={{ background: EXPLORER.headerBg, borderColor: EXPLORER.border, color: EXPLORER.textTertiary, paddingBottom: 'env(safe-area-inset-bottom)' }}
        data-print-hide="true"
        data-testid="library-status-bar"
      >
        <span data-testid="library-status-count">{explorerVisible.length} item{explorerVisible.length === 1 ? '' : 's'}</span>
        <span className="flex items-center gap-1.5">
          <Cloud className="h-3 w-3" />
          Synced &middot; {items.filter((it) => it.pinned).length} pinned
        </span>
      </div>
      </>
      )}

      {docItem && (
        <ConversationDocDialog
          conversationId={docItem.id}
          initialTitle={docItem.title}
          initialDocText={docItem.doc_text}
          open={!!docItem}
          onOpenChange={(open) => { if (!open) setDocItem(null); }}
          onSaved={({ title, doc_text }) => {
            setItems((prev) => prev.map((x) => (
              x.id === docItem.id && x.kind === 'conversation' ? { ...x, title, doc_text } : x
            )));
          }}
        />
      )}
    </div>
  );
}
