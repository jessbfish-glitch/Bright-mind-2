/**
 * StudioPromptsAndProjects — reusable "prompt grid + project history" body.
 *
 * Used by:
 *   - The generic StudioPage (single-sub-mode studios like Chat, Ad, MV,
 *     Imagine — tab switcher hidden).
 *   - The dedicated themed sub-pages for Writing (journal/fiction/memoir)
 *     and Analysis (analyze/vision/pdf) where the sub-mode is locked.
 *
 * It assumes it's rendered inside a `ThemedStudioShell` so the surrounding
 * CSS custom properties (`--studio-accent`, `--studio-surface`, …) and the
 * passed-in theme object are available.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Search, Plus, Clock, ArrowUpRight, Send, X, Check, Sparkles } from 'lucide-react';
import { ConvAPI } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useRemembered } from '@/lib/useRemembered';

function formatRel(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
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

export default function StudioPromptsAndProjects({ studio, subMode, theme }) {
  const nav = useNavigate();
  const [convs, setConvs] = useState([]);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);

  // Multi-select prompt composer: users toggle prompt cards + add their own
  // text and send them all together as one message.
  const [selected, setSelected] = useState(() => new Set());
  const [customText, setCustomText] = useState('');

  useEffect(() => {
    ConvAPI.list().then(({ data }) => setConvs(data || [])).catch(() => {});
  }, []);

  // Reset selection whenever the studio sub-mode changes (e.g. tab switch).
  useEffect(() => {
    setSelected(new Set());
    setCustomText('');
  }, [subMode?.key]);

  const togglePrompt = (p) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p); else next.add(p);
      return next;
    });
  };
  const removeSelected = (p) => setSelected((prev) => {
    const next = new Set(prev); next.delete(p); return next;
  });
  const clearAll = () => { setSelected(new Set()); setCustomText(''); };

  const composed = useMemo(() => {
    const parts = Array.from(selected);
    const own = customText.trim();
    if (own) parts.push(own);
    return parts.join('\n\n');
  }, [selected, customText]);
  const hasContent = selected.size > 0 || customText.trim().length > 0;

  const filteredPrompts = useMemo(() => {
    const list = subMode?.prompts || [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((p) => p.toLowerCase().includes(q));
  }, [subMode, query]);

  // One personalized prompt, built from memory seeds, prepended to the
  // static grid — so returning to any studio doesn't feel totally blank
  // once there's history anywhere in the app. Only shown while not
  // searching, and only one at a time to avoid crowding the static ideas.
  const { seeds } = useRemembered();
  const personalizedPrompt = useMemo(() => {
    if (!seeds) return null;
    if (seeds.person) return `Something about ${seeds.person} I want to think through:`;
    if (seeds.activeGoal) return `An update on this goal: "${seeds.activeGoal.title}" —`;
    if (seeds.activePattern) return `Thinking about this pattern again: "${seeds.activePattern.content}"`;
    return null;
  }, [seeds]);
  const displayPrompts = query.trim()
    ? filteredPrompts
    : (personalizedPrompt ? [personalizedPrompt, ...(subMode?.prompts || [])] : (subMode?.prompts || []));

  // When the sub-mode locks a single conversation mode (e.g. journal -> 'journal',
  // fiction -> 'story' with genre 'fiction'), filter projects accordingly.
  const projects = useMemo(() => {
    if (!studio) return [];
    const owned = convs.filter((c) => {
      // If sub-mode has a genre, projects must match BOTH mode + genre.
      if (subMode?.genre) {
        return c.mode === subMode.mode && (c.genre || null) === subMode.genre;
      }
      if (subMode?.mode) {
        return c.mode === subMode.mode;
      }
      return studio.convModes.includes(c.mode || 'chat');
    });
    return [...owned].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  }, [convs, studio, subMode]);

  const startWithPrompt = async (promptText) => {
    if (creating || !subMode) return;
    setCreating(true);
    try {
      const titleSeed = (promptText || subMode.label || studio.label).split('\n')[0].slice(0, 60);
      const { data: conv } = await ConvAPI.create(titleSeed, subMode.mode);
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({
        mode: subMode.mode,
        genre: subMode.genre || null,
        prompt: promptText || '',
      }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
    } finally {
      setCreating(false);
    }
  };

  const cardBg = theme?.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.6)';

  return (
    <div className="mt-4">
      <style>{`
        .magical-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }
        .magical-card::before {
          content: "";
          position: absolute;
          top: 0; left: -140%;
          width: 60%; height: 100%;
          background: linear-gradient(
            110deg,
            transparent 0%,
            var(--mc-shine) 45%,
            var(--mc-shine-b) 50%,
            var(--mc-shine) 55%,
            transparent 100%
          );
          transform: skewX(-18deg);
          transition: left 0.9s cubic-bezier(0.2, 0.7, 0.2, 1);
          pointer-events: none;
          z-index: 1;
        }
        .magical-card:hover::before { left: 140%; }
        .magical-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 32px var(--mc-glow), 0 0 0 1px var(--mc-accent) inset;
        }
        .magical-btn {
          position: relative;
          overflow: hidden;
        }
        .magical-btn::after {
          content: "";
          position: absolute; inset: 0;
          background: radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.35), transparent 55%);
          opacity: 0;
          transition: opacity 0.3s ease;
          pointer-events: none;
        }
        .magical-btn:hover::after { opacity: 1; }
        .magical-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 28px var(--mc-accent);
        }
      `}</style>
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
          onClick={() => startWithPrompt('')}
          disabled={creating}
          variant="outline"
          className="h-10 ml-auto gap-1.5 border"
          style={{ borderColor: `${theme?.accent}55`, color: theme?.accent, background: 'transparent' }}
          data-testid="studio-start-fresh-button"
        >
          <Plus className="h-4 w-4" /> Blank
        </Button>
      </div>

      {/* Multi-prompt composer — stack prompts + add your own, send together */}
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
            onClick={() => hasContent && startWithPrompt(composed)}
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
              {subMode?.prompts?.length || 0}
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
            data-testid={`studio-prompts-grid-${subMode?.key}`}
          >
            {(query.trim() ? filteredPrompts : displayPrompts).map((p) => {
              const isSelected = selected.has(p);
              const isPersonalized = !query.trim() && p === personalizedPrompt;
              return (
                <button
                  key={p}
                  onClick={() => togglePrompt(p)}
                  disabled={creating}
                  className="magical-card group text-left rounded-2xl p-4"
                  style={{
                    background: isSelected
                      ? `${theme?.accent}18`
                      : cardBg,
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
                    <span className="text-sm leading-snug font-medium flex-1">
                      {isPersonalized && (
                        <span
                          className="inline-flex items-center gap-1 mr-1.5 align-middle text-[9px] font-semibold tracking-wide uppercase rounded-full px-1.5 py-0.5"
                          style={{ background: `${theme?.accent}22`, color: theme?.accent }}
                        >
                          <Sparkles className="h-2.5 w-2.5" /> For you
                        </span>
                      )}
                      {p}
                    </span>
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
                  background: cardBg,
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
    </div>
  );
}
