/**
 * PersonalLibraryHome — "everything you've ever saved, in one place."
 *
 * Deliberately NOT a chat interface. This is the one studio in the app that
 * is a pure visual gallery/dashboard: a searchable, filterable grid (or
 * list) of clickable project cards aggregated from every other studio —
 * conversations, Tarot spreads, Self-Improvement action plans, and the
 * Face Analysis Deep Report. Clicking a card still opens that item in its
 * native home (e.g. a conversation opens its normal chat thread) — only
 * the BROWSING layer here is non-chat, per explicit design direction.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Search, Star, Trash2, Pencil, LayoutGrid, List as ListIcon,
  Inbox, Compass, FileText,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConversationDocDialog } from '@/components/ConversationDocDialog';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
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

function relTime(iso) {
  if (!iso) return '—';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function studioAccentStyle(studioKey) {
  const accentVar = STUDIO_BY_KEY[studioKey]?.accentVar || 'gold';
  return { color: `hsl(var(--${accentVar}))` };
}

export default function PersonalLibraryHome() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [studioFilter, setStudioFilter] = useState('all');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('pinned'); // pinned | recent | alpha
  const [view, setView] = useState('grid'); // grid | list
  const [docItem, setDocItem] = useState(null);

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
      // pinned first, then most recent within each group
      sorted.sort((a, b) => {
        if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
        return (b.updated_at || '').localeCompare(a.updated_at || '');
      });
    }
    return sorted;
  }, [items, studioFilter, pinnedOnly, query, sortBy]);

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

  const Card_ = ({ it }) => (
    <Card
      className="group relative p-4 rounded-xl border cursor-pointer transition-colors hover:border-[var(--studio-accent,theme(colors.primary.DEFAULT))]"
      style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
      onClick={() => nav(it.openPath)}
      data-testid={`library-card-${it.kind}-${it.id}`}
    >
      <div className="flex items-start gap-3">
        <div
          className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 ring-1 bg-secondary/50"
          style={{ ...studioAccentStyle(it.studioKey), borderColor: 'currentColor' }}
        >
          <it.Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate" data-testid={`library-card-title-${it.id}`}>{it.title}</p>
          <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground">
            <span style={studioAccentStyle(it.studioKey)} className="font-medium">{it.studioLabel}</span>
            <span>·</span>
            <span>{relTime(it.updated_at)}</span>
          </div>
        </div>
        {it.pinned && <Star className="h-3.5 w-3.5 shrink-0 fill-current" style={studioAccentStyle(it.studioKey)} />}
      </div>

      <div className="flex items-center justify-end gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
        {it.canPin && (
          <Button
            size="icon" variant="ghost" className="h-7 w-7"
            onClick={(e) => { e.stopPropagation(); togglePin(it); }}
            aria-label={it.pinned ? 'Unpin' : 'Pin'}
            data-testid={`library-pin-${it.id}`}
          >
            <Star className={`h-3.5 w-3.5 ${it.pinned ? 'fill-current' : ''}`} />
          </Button>
        )}
        {it.canDoc && (
          <Button
            size="icon" variant="ghost" className="h-7 w-7"
            onClick={(e) => { e.stopPropagation(); setDocItem(it); }}
            aria-label="Document / PDF"
            data-testid={`library-doc-${it.id}`}
          >
            <FileText className="h-3.5 w-3.5" />
          </Button>
        )}
        {it.canRename && (
          <Button
            size="icon" variant="ghost" className="h-7 w-7"
            onClick={(e) => { e.stopPropagation(); renameItem(it); }}
            aria-label="Rename"
            data-testid={`library-rename-${it.id}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
        )}
        {it.canDelete && (
          <Button
            size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:bg-destructive/10"
            onClick={(e) => { e.stopPropagation(); deleteItem(it); }}
            aria-label="Delete"
            data-testid={`library-delete-${it.id}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </Card>
  );

  return (
    <ThemedStudioShell slug="library" backTo="/" backLabel="Studios" testId="library-page" hideLibraryButton>
      <div className="space-y-4 mt-2" data-testid="library-content">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search everything you've saved…"
              className="pl-9"
              data-testid="library-search-input"
            />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-44" data-testid="library-sort-select"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pinned" data-testid="library-sort-pinned">Pinned first</SelectItem>
              <SelectItem value="recent" data-testid="library-sort-recent">Most recent</SelectItem>
              <SelectItem value="alpha" data-testid="library-sort-alpha">Alphabetical</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1 shrink-0">
            <Button
              size="icon" variant={view === 'grid' ? 'default' : 'outline'} className="h-9 w-9"
              onClick={() => setView('grid')} aria-label="Grid view" data-testid="library-view-grid"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              size="icon" variant={view === 'list' ? 'default' : 'outline'} className="h-9 w-9"
              onClick={() => setView('list')} aria-label="List view" data-testid="library-view-list"
            >
              <ListIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setStudioFilter('all')}
            className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${studioFilter === 'all' ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50'}`}
            data-testid="library-filter-all"
          >
            All
          </button>
          {studioChips.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setStudioFilter(key)}
              className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${studioFilter === key ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50'}`}
              data-testid={`library-filter-${key}`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setPinnedOnly((v) => !v)}
            className={`px-2.5 py-1 rounded-full text-xs border transition-colors inline-flex items-center gap-1 ${pinnedOnly ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:border-primary/50'}`}
            data-testid="library-filter-pinned"
          >
            <Star className="h-3 w-3" /> Pinned
          </button>
        </div>

        {/* Grid / List */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="library-loading">
            {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        )}

        {!loading && visible.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center" data-testid="library-empty">
            <Inbox className="h-8 w-8 text-muted-foreground mb-3" />
            <p className="text-sm font-medium">Nothing here yet</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs">
              {items.length === 0
                ? "Everything you save across every studio will show up here."
                : 'Nothing matches your current search or filters.'}
            </p>
            {items.length === 0 && (
              <Button className="mt-4 gap-2" onClick={() => nav('/')} data-testid="library-explore-button">
                <Compass className="h-4 w-4" /> Explore studios
              </Button>
            )}
          </div>
        )}

        {!loading && visible.length > 0 && (
          <div
            className={view === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
              : 'flex flex-col gap-2'}
            data-testid="library-items"
          >
            {visible.map((it) => <Card_ key={`${it.kind}-${it.id}`} it={it} />)}
          </div>
        )}
      </div>

      {docItem && (
        <ConversationDocDialog
          conversationId={docItem.id}
          initialTitle={docItem.title}
          initialDocText={docItem.doc_text}
          open={!!docItem}
          onOpenChange={(v) => { if (!v) setDocItem(null); }}
          onSaved={({ title, doc_text }) => {
            setItems((prev) => prev.map((x) => (
              x.id === docItem.id && x.kind === 'conversation' ? { ...x, title, doc_text } : x
            )));
          }}
        />
      )}
    </ThemedStudioShell>
  );
}
