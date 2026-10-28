/**
 * WritingHome — Writing Studio landing.  Themed "world doors" that skip
 * straight into a fresh chat (no "prompt library" click-through):
 *   Journal, Fiction, Memoir, Article → create a project + land in /c/:id.
 *   Poetry keeps its own bespoke generator page (not chat-based).
 *   Book Builder opens the manuscript-assembly workspace (not a plain chat).
 * Mirrors the Tarot/Songwriting landing pattern.
 *
 * Below the doors sits a simple, glanceable "Continue Writing" list — a
 * non-chat browsing layer (same philosophy as Personal Library) that merges
 * writing conversations (journal/fiction/memoir/article) with Book Builder
 * manuscripts, sortable by Recent or A–Z, so returning writers don't have
 * to start a new door every time to find what they were working on.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Feather, BookOpen, ScrollText, PenLine, Newspaper, Loader2, Library, Users,
  Search, Clock, ArrowDownAZ, Inbox,
} from 'lucide-react';
import { motion } from 'framer-motion';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { startProject } from '@/lib/startProject';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ConvAPI, BookBuilderAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

const WRITING = STUDIO_BY_KEY['writing'];
const SUB = (key) => WRITING.subModes.find((s) => s.key === key);

const DOORS = [
  { slug: 'journal',       subModeKey: 'journal', Icon: BookOpen },
  { slug: 'story/fiction', subModeKey: 'fiction', Icon: Feather },
  { slug: 'story/memoir',  subModeKey: 'memoir',  Icon: ScrollText },
  { slug: 'story/article', subModeKey: 'article', Icon: Newspaper },
  { slug: 'songwriting/poetry', to: '/studio/writing/poetry', Icon: PenLine,
    override: { label: 'Poetry', subtitle: 'Write poetry by form and style — sonnets, free verse, haiku, and more.' } },
  { slug: 'journal', to: '/studio/writing/book-builder', Icon: Library,
    override: { label: 'Book Builder', subtitle: 'Combine journal entries, chapters, and articles into one illustrated book.' } },
  { slug: 'selfimprovement/gtky', to: '/studio/selfimprovement/gtky', Icon: Users,
    override: { label: 'Getting to Know You', subtitle: 'Compile documents, photos, and past chats about someone into a timeline and memoir.' } },
];

// We reuse the journal palette for the landing surface (warm, inviting).
const HOME_THEME_SLUG = 'journal';

// Type metadata for the "Continue Writing" list — icon + label per kind.
const TYPE_META = {
  journal: { label: 'Journal', Icon: BookOpen },
  fiction: { label: 'Fiction', Icon: Feather },
  memoir:  { label: 'Memoir',  Icon: ScrollText },
  article: { label: 'Article', Icon: Newspaper },
  book:    { label: 'Book Builder', Icon: Library },
};

function relTime(iso) {
  if (!iso) return '—';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function ContinueWritingRow({ item, accent, onOpen }) {
  const meta = TYPE_META[item.kind] || TYPE_META.journal;
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      data-testid={`writing-continue-row-${item.kind}-${item.id}`}
      className="group w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-black/[0.03]"
      style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
    >
      <div
        className="h-9 w-9 shrink-0 rounded-full flex items-center justify-center ring-1"
        style={{ background: `${accent}18`, color: accent, borderColor: `${accent}44` }}
      >
        <meta.Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate" data-testid={`writing-continue-title-${item.id}`}>{item.title}</p>
        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground">
          <span style={{ color: accent }} className="font-medium">{meta.label}</span>
          <span>·</span>
          <span>{relTime(item.updated_at)}</span>
        </div>
      </div>
    </button>
  );
}

function ContinueWritingSection({ theme }) {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'alpha'

  useEffect(() => {
    (async () => {
      const [convsR, booksR] = await Promise.allSettled([ConvAPI.list(), BookBuilderAPI.list()]);
      const next = [];

      if (convsR.status === 'fulfilled') {
        for (const c of convsR.value.data || []) {
          if (c.mode !== 'journal' && c.mode !== 'story') continue;
          const kind = c.mode === 'journal' ? 'journal' : (c.genre || 'fiction');
          next.push({
            kind,
            id: c.id,
            title: c.title || 'Untitled',
            updated_at: c.updated_at || c.created_at,
            openPath: `/c/${c.id}`,
          });
        }
      } else {
        logSwallowed('WritingHome: load conversations', convsR.reason);
      }

      if (booksR.status === 'fulfilled') {
        for (const b of booksR.value.data || []) {
          next.push({
            kind: 'book',
            id: b.id,
            title: b.title || 'Untitled Book',
            updated_at: b.updated_at || b.created_at,
            openPath: `/studio/writing/book-builder/${b.id}`,
          });
        }
      } else {
        logSwallowed('WritingHome: load book projects', booksR.reason);
      }

      setItems(next);
      setLoading(false);
    })();
  }, []);

  const visible = useMemo(() => {
    let list = items;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((it) => it.title.toLowerCase().includes(q));
    }
    const sorted = [...list];
    if (sortBy === 'alpha') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else sorted.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
    return sorted;
  }, [items, query, sortBy]);

  return (
    <div className="mt-10" data-testid="writing-continue-section">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h2 className="font-display text-lg font-semibold" style={{ color: theme.text }}>Continue Writing</h2>
        {items.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm" variant={sortBy === 'recent' ? 'default' : 'outline'} className="h-8 gap-1.5"
              onClick={() => setSortBy('recent')} data-testid="writing-sort-recent"
            >
              <Clock className="h-3.5 w-3.5" /> Recent
            </Button>
            <Button
              size="sm" variant={sortBy === 'alpha' ? 'default' : 'outline'} className="h-8 gap-1.5"
              onClick={() => setSortBy('alpha')} data-testid="writing-sort-alpha"
            >
              <ArrowDownAZ className="h-3.5 w-3.5" /> A–Z
            </Button>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your journals, stories, and books…"
            aria-label="Search your writing"
            className="pl-9"
            data-testid="writing-continue-search"
          />
        </div>
      )}

      {loading && (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div
          className="rounded-2xl border-2 border-dashed p-8 text-center"
          style={{ borderColor: theme.border }}
          data-testid="writing-continue-empty"
        >
          <Inbox className="h-7 w-7 mx-auto mb-2" style={{ color: theme.muted }} />
          <p className="text-sm font-medium" style={{ color: theme.text }}>Nothing to continue yet</p>
          <p className="text-xs mt-1" style={{ color: theme.muted }}>
            Open any door above to start your first journal entry, story, or book.
          </p>
        </div>
      )}

      {!loading && items.length > 0 && visible.length === 0 && (
        <p className="text-sm text-center py-6" style={{ color: theme.muted }} data-testid="writing-continue-no-match">
          Nothing matches your search.
        </p>
      )}

      {!loading && visible.length > 0 && (
        <div className="space-y-2" data-testid="writing-continue-list">
          {visible.map((it) => (
            <ContinueWritingRow
              key={`${it.kind}-${it.id}`}
              item={it}
              accent={theme.accent}
              onOpen={(i) => nav(i.openPath)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function WritingHome() {
  const nav = useNavigate();
  const [creating, setCreating] = useState(false);

  const openDoor = async (d) => {
    if (creating) return;
    if (!d.subModeKey) { nav(d.to); return; }
    setCreating(true);
    try {
      await startProject(nav, SUB(d.subModeKey), WRITING.label);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
      setCreating(false);
    }
  };

  const homeTheme = STUDIO_THEMES[HOME_THEME_SLUG];

  return (
    <ThemedStudioShell
      slug={HOME_THEME_SLUG}
      backTo="/"
      backLabel="Studios"
      testId="writing-home"
    >
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          const label = d.override?.label ?? t.label;
          const subtitle = d.override?.subtitle ?? t.subtitle;
          const doorId = (d.override?.label || t.label).toLowerCase().replace(/\s+/g, '-');
          return (
            <motion.button
              key={doorId}
              onClick={() => openDoor(d)}
              disabled={creating}
              data-testid={`writing-door-${doorId}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ y: -3 }}
              className="group relative text-left rounded-2xl border overflow-hidden p-5 transition-shadow disabled:opacity-60"
              style={{
                background: t.mode === 'dark' ? '#0d1220' : '#ffffff',
                borderColor: t.border,
                color: t.text,
                minHeight: 200,
              }}
            >
              <div
                aria-hidden
                className="absolute inset-0 opacity-90 pointer-events-none"
                style={{ background: t.bg }}
              />
              <div className="relative">
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center ring-1"
                    style={{
                      background: `${t.accent}18`,
                      color: t.accent,
                      borderColor: `${t.accent}44`,
                    }}
                  >
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <d.Icon className="h-4 w-4" />}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: t.muted }}>
                    Enter
                  </div>
                </div>
                <div className="font-display text-2xl font-bold" style={{ color: t.text }}>
                  {label}
                </div>
                <p className="mt-1.5 text-sm leading-snug" style={{ color: t.muted }}>
                  {subtitle}
                </p>
                <div
                  aria-hidden
                  className="mt-4 h-px"
                  style={{ background: `linear-gradient(90deg, ${t.accent}aa 0%, ${t.accent}00 75%)` }}
                />
              </div>
            </motion.button>
          );
        })}
      </div>

      <ContinueWritingSection theme={homeTheme} />

      <div className="mt-8 text-xs uppercase tracking-[0.22em]" style={{ color: homeTheme.muted }}>
        <Feather className="inline h-3 w-3 mr-1.5" />
        Seven rooms, one studio.
      </div>
    </ThemedStudioShell>
  );
}
