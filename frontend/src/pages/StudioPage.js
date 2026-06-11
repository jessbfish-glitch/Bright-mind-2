import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft, Sparkles, Search, Plus, Clock, ArrowUpRight, Menu, LogOut, ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { ConvAPI } from '@/lib/api';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import Sidebar from '@/components/Sidebar';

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
  const { user, logout } = useAuth();
  const { settings } = useAppSettings();
  const nav = useNavigate();
  const [convs, setConvs] = useState([]);
  const [tab, setTab] = useState(studio?.subModes?.[0]?.key || 'chat');
  const [query, setQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    ConvAPI.list().then(({ data }) => setConvs(data || [])).catch(() => {});
  }, []);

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

  const activeSub = studio.subModes.find((s) => s.key === tab) || studio.subModes[0];
  const filteredPrompts = useMemo(() => {
    const list = activeSub?.prompts || [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((p) => p.toLowerCase().includes(q));
  }, [activeSub, query]);

  // Projects = conversations whose mode belongs to THIS studio, sorted by updated_at desc.
  // For the Writing studio, also filter by sub-mode genre when applicable.
  const projects = useMemo(() => {
    const owned = convs.filter((c) => studio.convModes.includes(c.mode || 'chat'));
    // sort by updated_at desc
    return [...owned].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  }, [convs, studio]);

  const startWithPrompt = async (sub, promptText) => {
    if (creating) return;
    setCreating(true);
    try {
      const titleSeed = (promptText || sub.label || studio.label).split('\n')[0].slice(0, 60);
      const { data: conv } = await ConvAPI.create(titleSeed);
      // Stash the starting mode + genre + prompt for the chat page to pick up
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

  const accentVar = studio.accentVar;
  const heroBg = studio.shimmer
    ? 'bm-gold-shimmer-bg text-black'
    : `bg-[hsl(var(--${accentVar}))] text-white`;
  const heroBorder = `border-[hsl(var(--${accentVar}))]`;
  const StudioIcon = studio.icon;

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <div className="hidden lg:block w-72 shrink-0 border-r border-border">
        <Sidebar
          user={user}
          conversations={convs}
          activeId={null}
          onNewChat={() => nav('/')}
          onSelect={(c) => nav(`/c/${c.id}`)}
          onRename={() => {}}
          onDelete={() => {}}
          onOpenSettings={() => {}}
        />
      </div>

      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="p-0 w-72">
          <Sidebar
            user={user}
            conversations={convs}
            activeId={null}
            onNewChat={() => { setMobileSidebarOpen(false); nav('/'); }}
            onSelect={(c) => { setMobileSidebarOpen(false); nav(`/c/${c.id}`); }}
            onRename={() => {}}
            onDelete={() => {}}
            onOpenSettings={() => {}}
            variant="mobile"
          />
        </SheetContent>
      </Sheet>

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden" data-testid={`studio-page-${studio.key}`}>
        {/* Top bar */}
        <header className="h-14 shrink-0 border-b border-border bg-card/80 backdrop-blur flex items-center px-4 sm:px-6 gap-2">
          <button onClick={() => setMobileSidebarOpen(true)}
                  className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-secondary"
                  aria-label="Open menu">
            <Menu className="h-4 w-4" />
          </button>
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground rounded-md px-2 py-1" data-testid="studio-back-to-home">
            <ArrowLeft className="h-3.5 w-3.5" /> Studios
          </Link>
          <ChevronRight className="h-3 w-3 text-muted-foreground" />
          <span className="text-sm font-medium">{studio.label}</span>
          <Button variant="ghost" size="sm" onClick={logout} className="ml-auto text-xs text-muted-foreground hover:text-foreground gap-1">
            <LogOut className="h-3.5 w-3.5" /> Logout
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto bm-scroll">
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-4">
            <div className="flex items-start gap-4">
              <span className={`h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-3xl ${heroBg} ring-1 ring-black/10 flex items-center justify-center shadow-lg`}>
                <StudioIcon className="h-7 w-7" />
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight" data-testid="studio-title">{studio.label}</h1>
                <div className={`text-[11px] tracking-[0.18em] uppercase font-medium mt-1 ${studio.shimmer ? 'text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]' : `text-[hsl(var(--${accentVar}))]`}`}>
                  {studio.tagline}
                </div>
                <p className="text-muted-foreground text-base mt-2 max-w-2xl">{studio.description}</p>
              </div>
            </div>
          </section>

          {/* Tabs (sub-modes) + Search + Start fresh */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-3 pb-2">
            <Tabs value={tab} onValueChange={setTab}>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                {studio.subModes.length > 1 ? (
                  <TabsList className="h-10 p-1">
                    {studio.subModes.map((sm) => {
                      const SIcon = sm.icon;
                      return (
                        <TabsTrigger key={sm.key} value={sm.key} className="text-xs gap-1.5 px-3" data-testid={`studio-tab-${sm.key}`}>
                          {SIcon && <SIcon className="h-3.5 w-3.5" />}
                          <span>{sm.label}</span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                ) : <div />}
                <div className="relative flex-1 min-w-[180px] max-w-md">
                  <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input value={query} onChange={(e) => setQuery(e.target.value)}
                         placeholder="Search prompts in this studio…"
                         className="pl-8 h-10" data-testid="studio-prompt-search" />
                </div>
                <Button onClick={() => startWithPrompt(activeSub, '')}
                        disabled={creating}
                        className={`h-10 ml-auto gap-1.5 ${studio.shimmer ? 'bm-gold-shimmer-bg text-black' : `bg-[hsl(var(--${accentVar}))] text-white hover:opacity-90`}`}
                        data-testid="studio-start-fresh-button">
                  <Plus className="h-4 w-4" /> Start fresh
                </Button>
              </div>

              {studio.subModes.map((sm) => (
                <TabsContent key={sm.key} value={sm.key} className="mt-0 space-y-6">
                  {/* Prompts grid */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-xs tracking-[0.18em] uppercase font-semibold text-muted-foreground">
                        Prompt ideas
                        <span className="ml-2 inline-flex items-center justify-center rounded-full bg-secondary px-2 py-0.5 text-foreground text-[10px] font-bold">
                          {sm.prompts.length}
                        </span>
                      </h2>
                      {query.trim() && (
                        <span className="text-[11px] text-muted-foreground">{filteredPrompts.length} match{filteredPrompts.length === 1 ? '' : 'es'}</span>
                      )}
                    </div>
                    {filteredPrompts.length === 0 ? (
                      <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                        No prompts matched.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid={`studio-prompts-grid-${sm.key}`}>
                        {(query.trim() ? filteredPrompts : sm.prompts).map((p, i) => (
                          <button
                            key={i}
                            onClick={() => startWithPrompt(sm, p)}
                            disabled={creating}
                            className={`group text-left rounded-2xl border-2 bg-card p-4 transition-all hover:-translate-y-[1px] hover:shadow-md border-l-[6px] border-l-[hsl(var(--${accentVar}))] border-y-border border-r-border hover:border-[hsl(var(--${accentVar}))]/60`}
                            data-testid="studio-prompt-card"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-sm leading-snug font-medium text-foreground flex-1">{p}</span>
                              <ArrowUpRight className={`h-3.5 w-3.5 text-muted-foreground group-hover:text-[hsl(var(--${accentVar}))] shrink-0 mt-0.5`} />
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </section>

          {/* Projects (history) */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-2 pb-12" data-testid="studio-projects-section">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs tracking-[0.18em] uppercase font-semibold text-muted-foreground">
                Your projects
                <span className="ml-2 inline-flex items-center justify-center rounded-full bg-secondary px-2 py-0.5 text-foreground text-[10px] font-bold">
                  {projects.length}
                </span>
              </h2>
            </div>
            {projects.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Nothing here yet. Tap a prompt above to begin — your work will save here automatically.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {projects.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => nav(`/c/${c.id}`)}
                    className={`group text-left rounded-2xl border-2 border-border bg-card p-4 transition-all hover:-translate-y-[1px] hover:shadow-md hover:border-[hsl(var(--${accentVar}))]/50`}
                    data-testid="studio-project-card"
                    title={c.title || 'Untitled'}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="font-semibold text-sm leading-snug line-clamp-2 flex-1 text-foreground">{c.title || 'Untitled'}</span>
                      <ArrowUpRight className={`h-3.5 w-3.5 text-muted-foreground group-hover:text-[hsl(var(--${accentVar}))] shrink-0 mt-0.5`} />
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span className="font-medium">last touched</span>
                      <span title={formatAbsolute(c.updated_at)} className="text-foreground font-semibold">{formatRel(c.updated_at)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
