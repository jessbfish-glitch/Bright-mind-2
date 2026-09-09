/**
 * StudioPage — generic landing page for studios that don't have a dedicated
 * route (tarot/songwriting have their own).
 *
 * Now wraps its content in `ThemedStudioShell`, so each studio (and each
 * sub-mode within a multi-sub-mode studio like Writing or Analysis) gets
 * its own themed "world".  Switching tabs swaps the theme/animation.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Search, Plus, Clock, ArrowUpRight, LogOut, Send, X, Check, Users,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ConvAPI } from '@/lib/api';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { getStudioThemeSlug, getTheme } from '@/lib/studio-themes';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import ContactsPanel from '@/components/ContactsPanel';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

function formatRel(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff/86400)}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatAbsolute(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
    });
  } catch { return ''; }
}

export default function StudioPage() {
  const { key } = useParams();
  const studio = STUDIO_BY_KEY[key];
  const { logout } = useAuth();
  const nav = useNavigate();
  const [convs, setConvs] = useState([]);
  const [tab, setTab] = useState(studio?.subModes?.[0]?.key || 'chat');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  // Multi-prompt composer state (stacks prompts + own text, sends together)
  const [selected, setSelected] = useState(() => new Set());
  const [customText, setCustomText] = useState('');

  useEffect(() => {
    ConvAPI.list().then(({ data }) => setConvs(data || [])).catch(() => {});
  }, []);

  // Reset selection when the studio tab changes.
  useEffect(() => {
    setSelected(new Set());
    setCustomText('');
  }, [tab]);

  const togglePrompt = (p) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(p)) next.delete(p); else next.add(p);
    return next;
  });
  const removeSelected = (p) => setSelected((prev) => {
    const next = new Set(prev); next.delete(p); return next;
  });
  const clearAll = () => { setSelected(new Set()); setCustomText(''); };

  // Hooks MUST run unconditionally (no early returns before them).
  const hasPeopleTab = studio?.key === 'analysis';
  const isPeopleTab = hasPeopleTab && tab === 'people';
  const activeSub = studio && !isPeopleTab
    ? (studio.subModes.find((s) => s.key === tab) || studio.subModes[0])
    : null;
  const filteredPrompts = useMemo(() => {
    const list = activeSub?.prompts || [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((p) => p.toLowerCase().includes(q));
  }, [activeSub, query]);

  const projects = useMemo(() => {
    if (!studio) return [];
    const owned = convs.filter((c) => studio.convModes.includes(c.mode || 'chat'));
    return [...owned].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  }, [convs, studio]);

  // Compute themed slug AFTER all hooks are declared, so the
  // ThemedStudioShell wrapper sees the correct theme for the active tab.
  const themeSlug = getStudioThemeSlug(studio?.key, isPeopleTab ? 'analyze' : tab);
  const theme = themeSlug ? getTheme(themeSlug) : null;

  // Composed message = selected prompts (in click order) + custom text
  const composed = useMemo(() => {
    const parts = Array.from(selected);
    const own = customText.trim();
    if (own) parts.push(own);
    return parts.join('\n\n');
  }, [selected, customText]);
  const hasContent = selected.size > 0 || customText.trim().length > 0;

  if (!studio) {
    return (
      <div className="min-h-screen flex items-center justify-center text-foreground">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Unknown studio.</p>
          <Link to="/" className="text-sm underline">Back to Studios</Link>
        </div>
      </div>
    );
  }

  const startWithPrompt = async (sub, promptText) => {
    if (creating) return;
    setCreating(true);
    try {
      const titleSeed = (promptText || sub.label || studio.label).split('\n')[0].slice(0, 60);
      const { data: conv } = await ConvAPI.create(titleSeed, sub.mode);
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({
        mode: sub.mode,
        genre: sub.genre || null,
        prompt: promptText || '',
      }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
    } finally {
      setCreating(false);
    }
  };

  // Subnav rendered into the ThemedStudioShell's sticky header.
  // It hosts the studio sub-mode tabs (if more than one) + a logout button.
  const subnav = (
    <div className="flex items-center gap-1.5">
      {studio.subModes.length > 1 && (
        <div className="hidden sm:flex items-center gap-1 mr-2">
          {studio.subModes.map((sm) => {
            const active = sm.key === tab;
            const SIcon = sm.icon;
            return (
              <button
                key={sm.key}
                onClick={() => setTab(sm.key)}
                data-testid={`studio-tab-${sm.key}`}
                className="inline-flex items-center gap-1.5 rounded-full px-3 h-7 text-[11px] uppercase tracking-[0.18em] transition-opacity"
                style={{
                  background:  active ? `${theme?.accent ?? '#888'}26` : 'transparent',
                  color:       active ? theme?.accent : theme?.muted,
                  border:      `1px solid ${active ? `${theme?.accent ?? '#888'}55` : 'transparent'}`,
                }}
              >
                {SIcon && <SIcon className="h-3 w-3" />}
                <span>{sm.label}</span>
              </button>
            );
          })}
          {hasPeopleTab && (
            <button
              onClick={() => setTab('people')}
              data-testid="studio-tab-people"
              className="inline-flex items-center gap-1.5 rounded-full px-3 h-7 text-[11px] uppercase tracking-[0.18em] transition-opacity"
              style={{
                background:  isPeopleTab ? `${theme?.accent ?? '#888'}26` : 'transparent',
                color:       isPeopleTab ? theme?.accent : theme?.muted,
                border:      `1px solid ${isPeopleTab ? `${theme?.accent ?? '#888'}55` : 'transparent'}`,
              }}
            >
              <Users className="h-3 w-3" />
              <span>People</span>
            </button>
          )}
        </div>
      )}
      <button
        onClick={logout}
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 h-7 text-[11px] uppercase tracking-[0.18em] opacity-70 hover:opacity-100 transition-opacity"
        style={{ color: theme?.muted ?? '#999' }}
        data-testid="studio-logout"
      >
        <LogOut className="h-3 w-3" />
        <span className="hidden sm:inline">Logout</span>
      </button>
    </div>
  );

  // Mobile sub-mode pills (rendered above the content body when there are
  // multiple subModes — desktop versions live in the header subnav above).
  const mobileSubmodes = studio.subModes.length > 1 && (
    <div className="sm:hidden flex flex-wrap gap-1.5 mb-5">
      {studio.subModes.map((sm) => {
        const active = sm.key === tab;
        const SIcon = sm.icon;
        return (
          <button
            key={sm.key}
            onClick={() => setTab(sm.key)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-[11px] uppercase tracking-[0.18em] transition-opacity"
            style={{
              background:  active ? `${theme?.accent ?? '#888'}26` : 'transparent',
              color:       active ? theme?.accent : theme?.muted,
              border:      `1px solid ${active ? `${theme?.accent ?? '#888'}55` : (theme?.border ?? '#ccc')}`,
            }}
          >
            {SIcon && <SIcon className="h-3.5 w-3.5" />}
            <span>{sm.label}</span>
          </button>
        );
      })}
      {hasPeopleTab && (
        <button
          onClick={() => setTab('people')}
          className="inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-[11px] uppercase tracking-[0.18em] transition-opacity"
          style={{
            background:  isPeopleTab ? `${theme?.accent ?? '#888'}26` : 'transparent',
            color:       isPeopleTab ? theme?.accent : theme?.muted,
            border:      `1px solid ${isPeopleTab ? `${theme?.accent ?? '#888'}55` : (theme?.border ?? '#ccc')}`,
          }}
        >
          <Users className="h-3.5 w-3.5" />
          <span>People</span>
        </button>
      )}
    </div>
  );

  const body = isPeopleTab ? (
    <div className="mt-4" data-testid="studio-people-body">
      {mobileSubmodes}
      <ContactsPanel theme={theme} />
    </div>
  ) : (
    <AnimatePresence mode="wait">
      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
        className="mt-4"
      >
        {mobileSubmodes}

        {/* Search + Start fresh */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search
              className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: theme?.muted }}
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prompts in this studio…"
              className="pl-8 h-10 border-0"
              style={{
                background: theme?.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                color: theme?.text,
              }}
              data-testid="studio-prompt-search"
            />
          </div>
          <Button
            onClick={() => startWithPrompt(activeSub, '')}
            disabled={creating}
            variant="outline"
            className="h-10 ml-auto gap-1.5 border"
            style={{ borderColor: `${theme?.accent}55`, color: theme?.accent, background: 'transparent' }}
            data-testid="studio-start-fresh-button"
          >
            <Plus className="h-4 w-4" /> Blank
          </Button>
        </div>

        {/* Multi-prompt composer */}
        <div
          className="mb-6 rounded-2xl p-4"
          style={{
            background: theme?.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.55)',
            border: `1px solid ${theme?.accent}55`,
            boxShadow: hasContent ? `0 0 24px ${theme?.accent}33` : 'none',
            backdropFilter: 'blur(6px)',
          }}
          data-testid="studio-composer"
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-[10px] tracking-[0.22em] uppercase font-semibold"
              style={{ color: theme?.accent }}
            >
              Compose · {selected.size} selected
            </span>
            {hasContent && (
              <button
                onClick={clearAll}
                className="text-[10px] uppercase tracking-wider opacity-70 hover:opacity-100"
                style={{ color: theme?.muted }}
                data-testid="studio-composer-clear"
              >
                Clear
              </button>
            )}
          </div>
          {selected.size > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {Array.from(selected).map((p) => (
                <span
                  key={p}
                  className="inline-flex items-start gap-1.5 rounded-full pl-3 pr-1.5 py-1 text-xs leading-snug max-w-full"
                  style={{
                    background: `${theme?.accent}22`,
                    color: theme?.text,
                    border: `1px solid ${theme?.accent}55`,
                  }}
                  data-testid="studio-composer-chip"
                >
                  <span className="line-clamp-2">{p}</span>
                  <button
                    onClick={() => removeSelected(p)}
                    className="shrink-0 rounded-full h-4 w-4 inline-flex items-center justify-center hover:opacity-100 opacity-70"
                    aria-label="Remove"
                    style={{ background: `${theme?.accent}44`, color: theme?.text }}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <Textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder={selected.size > 0
              ? 'Add your own words to combine with the selected prompts…'
              : 'Tap prompts below to stack them — and/or write your own here.'}
            rows={3}
            className="w-full resize-y border-0 bg-transparent text-sm"
            style={{ color: theme?.text }}
            data-testid="studio-composer-text"
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-[10px]" style={{ color: theme?.muted }}>
              {hasContent ? 'Send combined message to a new project.' : 'Nothing selected yet.'}
            </span>
            <Button
              onClick={() => hasContent && startWithPrompt(activeSub, composed)}
              disabled={creating || !hasContent}
              className="magical-btn h-10 gap-1.5 border-0 text-white font-semibold px-5"
              data-testid="studio-composer-send"
            >
              <Send className="h-4 w-4" /> Send
            </Button>
          </div>
        </div>

        {/* Prompts grid */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] tracking-[0.22em] uppercase font-medium" style={{ color: theme?.muted }}>
              Prompt ideas
              <span
                className="ml-2 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ background: `${theme?.accent}22`, color: theme?.accent }}
              >
                {activeSub?.prompts?.length || 0}
              </span>
            </h2>
            {query.trim() && (
              <span className="text-[11px]" style={{ color: theme?.muted }}>
                {filteredPrompts.length} match{filteredPrompts.length === 1 ? '' : 'es'}
              </span>
            )}
          </div>
          {filteredPrompts.length === 0 ? (
            <div
              className="rounded-2xl p-8 text-center text-sm border border-dashed"
              style={{ borderColor: theme?.border, color: theme?.muted }}
            >
              No prompts matched.
            </div>
          ) : (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
              data-testid={`studio-prompts-grid-${activeSub?.key}`}
            >
              {(query.trim() ? filteredPrompts : activeSub.prompts).map((p) => {
                const isSelected = selected.has(p);
                return (
                  <button
                    key={p}
                    onClick={() => togglePrompt(p)}
                    disabled={creating}
                    className="magical-card group text-left rounded-2xl p-4"
                    style={{
                      background: isSelected
                        ? `${theme?.accent}18`
                        : theme?.mode === 'dark'
                          ? 'rgba(255,255,255,0.03)'
                          : 'rgba(255,255,255,0.6)',
                      border: `1px solid ${isSelected ? theme?.accent : theme?.border}`,
                      borderLeft: `4px solid ${theme?.accent}`,
                      color: theme?.text,
                      backdropFilter: 'blur(4px)',
                      boxShadow: isSelected ? `0 0 20px ${theme?.accent}44` : undefined,
                    }}
                    data-testid="studio-prompt-card"
                    aria-pressed={isSelected}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm leading-snug font-medium flex-1">{p}</span>
                      {isSelected ? (
                        <span
                          className="inline-flex items-center justify-center rounded-full h-4 w-4 shrink-0 mt-0.5"
                          style={{ background: theme?.accent, color: theme?.mode === 'dark' ? theme?.surface : '#fff' }}
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      ) : (
                        <Plus
                          className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-50 group-hover:opacity-100 transition-opacity"
                          style={{ color: theme?.accent }}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Projects (history) */}
        <section className="mt-10" data-testid="studio-projects-section">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] tracking-[0.22em] uppercase font-medium" style={{ color: theme?.muted }}>
              Your projects
              <span
                className="ml-2 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ background: `${theme?.accent}22`, color: theme?.accent }}
              >
                {projects.length}
              </span>
            </h2>
          </div>
          {projects.length === 0 ? (
            <div
              className="rounded-2xl p-8 text-center text-sm border border-dashed"
              style={{ borderColor: theme?.border, color: theme?.muted }}
            >
              Nothing here yet. Tap a prompt above to begin — your work will save here automatically.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {projects.map((c) => (
                <button
                  key={c.id}
                  onClick={() => nav(`/c/${c.id}`)}
                  className="magical-card group text-left rounded-2xl p-4"
                  style={{
                    background: theme?.mode === 'dark'
                      ? 'rgba(255,255,255,0.03)'
                      : 'rgba(255,255,255,0.6)',
                    border: `1px solid ${theme?.border}`,
                    color: theme?.text,
                    backdropFilter: 'blur(4px)',
                  }}
                  data-testid="studio-project-card"
                  title={c.title || 'Untitled'}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="font-semibold text-sm leading-snug line-clamp-2 flex-1">
                      {c.title || 'Untitled'}
                    </span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-50 group-hover:opacity-100"
                      style={{ color: theme?.accent }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme?.muted }}>
                    <Clock className="h-3 w-3" />
                    <span>last touched</span>
                    <span title={formatAbsolute(c.updated_at)} className="font-semibold" style={{ color: theme?.text }}>
                      {formatRel(c.updated_at)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </motion.div>
    </AnimatePresence>
  );

  // Studios that have a registered theme render inside the ThemedStudioShell.
  // Studios without one fall back to a minimal layout.
  if (themeSlug && theme) {
    return (
      <ThemedStudioShell
        slug={themeSlug}
        backTo="/"
        backLabel="Studios"
        subnav={subnav}
        testId={`studio-page-${studio.key}`}
      >
        {body}
      </ThemedStudioShell>
    );
  }

  // Fallback (should not happen — every studio key has a theme).
  return (
    <div className="min-h-screen p-6">
      <Link to="/" className="text-sm underline">Back to Studios</Link>
      <h1 className="text-3xl font-bold mt-4">{studio.label}</h1>
      {body}
    </div>
  );
}
