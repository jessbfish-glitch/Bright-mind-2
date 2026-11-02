import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowUpRight, History, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { ConvAPI, BookBuilderAPI, CheckinsAPI } from '@/lib/api';
import { STUDIOS } from '@/lib/studios';
import { Button } from '@/components/ui/button';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Menu, LogOut } from 'lucide-react';
import WelcomeModal from '@/components/WelcomeModal';
import SettingsDrawer from '@/components/SettingsDrawer';
import { MoodChip } from '@/components/MoodChip';

function formatRel(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff/86400)}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function StudiosHome() {
  const { user, logout } = useAuth();
  const { settings } = useAppSettings();
  const nav = useNavigate();
  const [convs, setConvs] = useState([]);
  const [bookProjects, setBookProjects] = useState([]);
  const [latestCheckin, setLatestCheckin] = useState(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Mount-only fetches for the "continue where you left off" strip — all
  // three use endpoints that already exist elsewhere in the app.
  useEffect(() => {
    ConvAPI.list().then(({ data }) => setConvs(data || [])).catch(() => {});
    BookBuilderAPI.list().then(({ data }) => setBookProjects(data || [])).catch(() => {});
    CheckinsAPI.list().then(({ data }) => setLatestCheckin((data || [])[0] || null)).catch(() => {});
  }, []);

  const recentConvs = useMemo(
    () => [...convs].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '')).slice(0, 3),
    [convs]
  );
  const lastBookProject = useMemo(
    () => [...bookProjects].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))[0] || null,
    [bookProjects]
  );
  const hasContinueItems = recentConvs.length > 0 || lastBookProject || latestCheckin;

  const stats = useMemo(() => {
    const map = {};
    for (const s of STUDIOS) {
      const owned = convs.filter((c) => s.convModes.includes(c.mode || 'chat'));
      map[s.key] = {
        count: owned.length,
        last: owned[0]?.updated_at || null,
        totalPrompts: s.subModes.reduce((n, sm) => n + sm.prompts.length, 0),
      };
    }
    return map;
  }, [convs]);

  const totalProjects = convs.length;

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <WelcomeModal />
      {/* Desktop sidebar */}
      <div className="hidden lg:block w-72 shrink-0 border-r border-border">
        <Sidebar
          user={user}
          conversations={convs}
          activeId={null}
          onNewChat={() => nav('/')}
          onSelect={(c) => nav(`/c/${c.id}`)}
          onRename={() => {}}
          onDelete={() => {}}
          onOpenSettings={() => setSettingsOpen(true)}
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
            onOpenSettings={() => { setMobileSidebarOpen(false); setSettingsOpen(true); }}
            variant="mobile"
          />
        </SheetContent>
      </Sheet>

      <SettingsDrawer open={settingsOpen} onOpenChange={setSettingsOpen} onLogout={logout} />

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Lightweight top bar */}
        <header className="h-14 shrink-0 border-b border-border bg-card/80 backdrop-blur flex items-center px-4 sm:px-6 gap-3">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-secondary"
            aria-label="Open menu"
            data-testid="open-mobile-sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg flex items-center justify-center bg-white/95 overflow-hidden">
              <img src="/logo-icon.png" alt="" className="h-6 w-6 object-contain" data-testid="studios-home-logo" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">{settings?.app_name || 'BrightMind'}</div>
              <div className="text-[10px] text-muted-foreground tracking-[0.14em] uppercase">Studios</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <MoodChip className="hidden sm:inline-flex" />
            <Button variant="ghost" size="sm" onClick={logout} className="text-xs text-muted-foreground hover:text-foreground gap-1" data-testid="studios-logout-button">
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bm-scroll" data-testid="studios-home">
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border-2 border-[hsl(var(--gold))]/50 text-[11px] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] mb-5 tracking-[0.18em] uppercase font-medium">
              <Sparkles className="h-3 w-3" />
              <span>Hello{user?.name ? `, ${user.name}` : ''}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] mb-3">
              Pick your <span className="bm-gold-text italic">studio</span>.
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg max-w-2xl">
              Every studio is a focused workspace with its own prompt library and project history. Tap one to begin or continue.
            </p>
            <div className="mt-3 text-xs text-muted-foreground" data-testid="studios-projects-count">
              {totalProjects} project{totalProjects === 1 ? '' : 's'} across all studios.
            </div>
          </section>

          {/* Continue where you left off */}
          {hasContinueItems && (
            <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-6" data-testid="continue-strip">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">Continue where you left off</h2>
              <div className="flex gap-3 overflow-x-auto pb-1 bm-scroll">
                {recentConvs.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => nav(`/c/${c.id}`)}
                    className="shrink-0 w-56 text-left rounded-2xl border border-border bg-card p-3.5 hover:border-[hsl(var(--gold))]/50 hover:-translate-y-[1px] transition-all"
                    data-testid={`continue-conv-${c.id}`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      <History className="h-3 w-3" /> Conversation
                    </div>
                    <div className="text-sm font-medium truncate">{c.title || 'Untitled conversation'}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">{formatRel(c.updated_at)}</div>
                  </button>
                ))}
                {lastBookProject && (
                  <button
                    onClick={() => nav(`/studio/writing/book-builder/${lastBookProject.id}`)}
                    className="shrink-0 w-56 text-left rounded-2xl border border-border bg-card p-3.5 hover:border-[hsl(var(--gold))]/50 hover:-translate-y-[1px] transition-all"
                    data-testid="continue-book-project"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      <History className="h-3 w-3" /> Book project
                    </div>
                    <div className="text-sm font-medium truncate">{lastBookProject.title || 'Untitled book'}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">{formatRel(lastBookProject.updated_at)}</div>
                  </button>
                )}
                {latestCheckin && (
                  <button
                    onClick={() => nav('/checkins')}
                    className="shrink-0 w-56 text-left rounded-2xl border border-border bg-card p-3.5 hover:border-[hsl(var(--gold))]/50 hover:-translate-y-[1px] transition-all"
                    data-testid="continue-checkin"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      <History className="h-3 w-3" /> Latest check-in
                    </div>
                    <div className="text-sm font-medium truncate">{latestCheckin.content || 'Check-in'}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">{formatRel(latestCheckin.created_at)}</div>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Studio cards */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="studios-grid">
            {STUDIOS.map((s) => {
              const Icon = s.icon;
              const st = stats[s.key] || { count: 0, last: null, totalPrompts: 0 };
              const accentBg = s.shimmer
                ? 'bm-gold-shimmer-bg text-black'
                : `bg-[hsl(var(--${s.accentVar}))] text-white`;
              const accentBorder = `border-[hsl(var(--${s.accentVar}))]/40 hover:border-[hsl(var(--${s.accentVar}))]`;
              return (
                <button
                  key={s.key}
                  onClick={() => nav(`/studio/${s.key}`)}
                  className={`group relative text-left rounded-3xl border-2 ${accentBorder} bg-card p-5 sm:p-6 transition-all hover:-translate-y-[3px] hover:shadow-xl overflow-hidden bm-living-card bm-gloss-sparkle`}
                  data-testid={`studio-card-${s.key}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className={`h-12 w-12 shrink-0 rounded-2xl ${accentBg} ring-1 ring-black/10 flex items-center justify-center shadow-md`}>
                      <Icon className={`h-5 w-5 ${s.shimmer ? '' : ''}`} />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight leading-tight">{s.label}</div>
                  <div className={`text-[11px] tracking-[0.14em] uppercase mt-0.5 font-medium ${s.shimmer ? 'text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]' : `text-[hsl(var(--${s.accentVar}))]`}`}>{s.tagline}</div>
                  <p className="text-sm text-muted-foreground mt-2 leading-snug">{s.description}</p>

                  {s.bullets && s.bullets.length > 0 && (
                    <ul className="mt-3 space-y-1" data-testid={`studio-card-${s.key}-bullets`}>
                      {s.bullets.slice(0, 3).map((b, i) => (
                        <li key={i} className="text-[11.5px] text-muted-foreground flex items-start gap-1.5 leading-snug">
                          <span className={`mt-[5px] h-1 w-1 rounded-full shrink-0 ${s.shimmer ? 'bg-[hsl(var(--gold))]' : `bg-[hsl(var(--${s.accentVar}))]`}`} />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 flex items-center gap-3 flex-wrap text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 border border-border" data-testid={`studio-card-${s.key}-prompt-count`}>
                      <span className="font-semibold">{st.totalPrompts}</span>
                      <span className="text-muted-foreground">prompts</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 border border-border" data-testid={`studio-card-${s.key}-project-count`}>
                      <History className="h-3 w-3 text-muted-foreground" />
                      <span className="font-semibold">{st.count}</span>
                      <span className="text-muted-foreground">project{st.count === 1 ? '' : 's'}</span>
                    </span>
                    {st.last && (
                      <span className="text-muted-foreground">last touched {formatRel(st.last)}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </section>
        </div>
      </main>
    </div>
  );
}
