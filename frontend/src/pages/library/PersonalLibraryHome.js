/**
 * PersonalLibraryHome — "everything you've ever saved, in one place."
 *
 * Windows File Explorer-style desktop-class layout: deep-teal/slate
 * monochrome with a gold accent for active/selected states (kept cohesive
 * with the rest of BrightMind, which uses gold as its one site-wide
 * accent), and a layered dark-jewel-toned teal background for depth.
 * Breadcrumb bar at top, a horizontal "folder tree" row of Quick-Access-
 * style tiles (studios as folders, plus All/Pinned), a sortable
 * Name/Date/Category detail table (Category column hidden on phones —
 * Name + Date only), a kebab per-row menu for actions
 * (Pin/Doc/Rename/Delete — single click opens the item like a double-click
 * would in a real file explorer), and a Windows-style status bar fixed to
 * the bottom (item count + pinned/sync status).
 *
 * Deliberately NOT a chat interface — this is the one studio that's a pure
 * visual gallery/dashboard aggregated from every other studio. Clicking an
 * item still opens it in its native home (e.g. a conversation opens its
 * normal chat thread) — only the BROWSING layer here is custom.
 *
 * Dev notes:
 *   - Font: brief asked for Inter/Segoe UI; neither is in this project's
 *     approved font list, so UI text uses Figtree (already the app's body
 *     font) — same clean, data-dense feel, same visual family.
 *   - Safe-area aware: header/status-bar padding respects
 *     env(safe-area-inset-top/bottom) for notched devices + PWA standalone.
 *   - Motion: color/opacity transitions use 150ms ease-out. Nothing
 *     animates `transition-all`.
 *   - Touch targets: Explorer intentionally uses denser 36/32px controls
 *     (desktop-class density, per brief), with a kebab-menu fallback so
 *     touch users don't need precision taps on tiny targets.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Search, Star, Trash2, Pencil, Inbox, Compass, FileText, ChevronRight,
  Printer, Home, MoreVertical, Cloud, ChevronUp, ChevronDown,
} from 'lucide-react';
import { ConversationDocDialog } from '@/components/ConversationDocDialog';
import { Button } from '@/components/ui/button';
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

// ── Palette — deep teal/slate monochrome, with a bright gold accent for
// active/selected states so it stays cohesive with the rest of BrightMind
// (which uses gold as its one site-wide accent), and a layered dark-
// jewel-toned teal background (two soft teal glows over a near-black
// base) for depth/dimensionality instead of one flat color.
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

// ── Folder tree tile (horizontal row — Windows Quick-Access style). ──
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

// ── Detail view row — single click opens, kebab menu for actions
// (Windows context-menu equivalent). ──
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

export default function PersonalLibraryHome() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [docItem, setDocItem] = useState(null);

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

  return (
    <div
      className="min-h-screen relative"
      style={{ background: EXPLORER.bg, color: EXPLORER.textPrimary, colorScheme: 'dark' }}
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

      {/* ── Breadcrumb bar: back + path + export ────────────────────── */}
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
            aria-label="Search your library"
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
            {explorerFolder === 'pinned' && items.length > 0 ? (
              <>
                <p className="text-sm font-semibold" style={{ color: EXPLORER.textPrimary }} data-testid="library-empty-pinned-title">
                  Nothing pinned yet — pin an item to find it here
                </p>
                <Button
                  size="sm" variant="outline" className="mt-3"
                  onClick={() => setExplorerFolder('all')}
                  data-testid="library-empty-clear-filter"
                >
                  Clear filter
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold" style={{ color: EXPLORER.textPrimary }}>This folder is empty</p>
                <p className="text-xs mt-1 max-w-xs" style={{ color: EXPLORER.textSecondary }}>
                  {items.length === 0 ? 'Everything you save across every studio will show up here.' : 'Nothing matches your current search or folder.'}
                </p>
                {(explorerFolder !== 'all' || query.trim()) && (
                  <Button
                    size="sm" variant="outline" className="mt-3"
                    onClick={() => { setExplorerFolder('all'); setQuery(''); }}
                    data-testid="library-empty-clear-filter"
                  >
                    Clear filter
                  </Button>
                )}
              </>
            )}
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
