import { useEffect, useMemo, useState } from 'react';
import { StudioDeck } from '@/components/hub/StudioDeck';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowUpRight, History, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppSettings } from '@/contexts/AppSettingsContext';
import { AuthAPI, ConvAPI, BookBuilderAPI, CheckinsAPI } from '@/lib/api';
import { toast } from 'sonner';
import { friendlyError } from '@/lib/friendlyError';
import { STUDIOS } from '@/lib/studios';
import { Button } from '@/components/ui/button';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Menu, LogOut } from 'lucide-react';
import WelcomeModal from '@/components/WelcomeModal';
import SettingsDrawer from '@/components/SettingsDrawer';
import { MoodChip } from '@/components/MoodChip';
import BrandBorderSparkles from '@/components/BrandBorderSparkles';
import { StudioEnvironment } from '@/components/studio/StudioEnvironment';
import { getStudioEnvironment } from '@/lib/studioEnvironments';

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
      const owned = convs
        .filter((c) => s.convModes.includes(c.mode || 'chat'))
        .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
      map[s.key] = {
        count: owned.length,
        last: owned[0]?.updated_at || null,
        latest: owned[0] ? { id: owned[0].id, title: owned[0].title || 'Untitled' } : null,
        recent: owned.slice(0, 3).map((c) => ({ id: c.id, title: c.title || 'Untitled', updated_at: c.updated_at })),
        totalPrompts: s.subModes.reduce((n, sm) => n + sm.prompts.length, 0),
      };
    }
    return map;
  }, [convs]);

  // Studio card order, saved on the account.
  const [order, setOrder] = useState(() => user?.studio_order || []);
  useEffect(() => { if (user?.studio_order) setOrder(user.studio_order); }, [user?.studio_order]);
  const orderedStudios = useMemo(() => {
    const idx = (k) => { const i = order.indexOf(k); return i < 0 ? 999 : i; };
    return STUDIOS.map((s, i) => ({ s, i })).sort((a, b) => idx(a.s.key) - idx(b.s.key) || a.i - b.i).map((x) => x.s);
  }, [order]);
  const saveOrder = (keys) => {
    setOrder(keys);
    AuthAPI.saveStudioOrder(keys).catch((e) => toast.error(friendlyError(e, "I couldn't save your card order. Please try again.")));
  };

  const totalProjects = convs.length;

  // Crisp Cinematic Cream + Jewel Tones re-theme — the Hub sits on its own
  // calm sapphire+teal wash (see lib/studioEnvironments.js HUB_ENVIRONMENT).
  // All body copy uses the fixed ink/muted-ink pair regardless of the
  // light/dark toggle, since the canvas itself is now always light.
  const ENV_TEXT = '#141A2A';
  const ENV_MUTED = 'rgba(20,26,42,0.62)';
  // Hero + section labels sit directly on the dark hub wash — light ink for contrast.
  const HERO_TEXT = '#F7F4EE';
  const HERO_MUTED = 'rgba(247,244,238,0.82)';
  const SAPPHIRE = '#2563EB';

  return (
    <div className="flex h-screen overflow-hidden relative" style={{ background: 'transparent' }}>
      <StudioEnvironment studioKey={null} />
      <WelcomeModal />
      {/* Desktop sidebar */}
      <div className="hidden lg:block w-72 shrink-0 border-r border-[rgba(20,26,42,0.08)] bg-white/90 backdrop-blur-[14px] relative z-10">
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

      <main className="flex-1 min-w-0 flex flex-col overflow-hidden relative z-10">
        {/* Lightweight top bar — light frosted glass per re-theme */}
        <header
          className="relative h-14 shrink-0 bm-brand-border bg-white/90 backdrop-blur-[14px] backdrop-saturate-[1.35] flex items-center px-4 sm:px-6 gap-3"
          style={{ color: ENV_TEXT }}
        >
          <BrandBorderSparkles />
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-full hover:bg-[rgba(20,26,42,0.06)]"
            aria-label="Open menu"
            data-testid="open-mobile-sidebar"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl flex items-center justify-center bg-white overflow-hidden ring-1 ring-[rgba(20,26,42,0.08)]">
              <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-6 w-6 object-contain" data-testid="studios-home-logo" />
            </span>
            <div>
              <div className="text-sm font-semibold leading-tight">{settings?.app_name || 'BrightMind'}</div>
              <div className="text-[10px] tracking-[0.14em] uppercase" style={{ color: ENV_MUTED }}>Studios</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <MoodChip className="hidden sm:inline-flex" />
            <Button
              variant="ghost" size="sm" onClick={logout}
              className="text-xs gap-1 hover:bg-[rgba(20,26,42,0.06)]"
              style={{ color: ENV_MUTED }}
              data-testid="studios-logout-button"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bm-scroll" data-testid="studios-home">
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-6">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[rgba(37,99,235,0.25)] bg-white/90 text-[11px] mb-5 tracking-[0.18em] uppercase font-medium"
              style={{ color: SAPPHIRE }}
            >
              <Sparkles className="h-3 w-3" />
              <span>Hello{user?.name ? `, ${user.name}` : ''}</span>
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] mb-3"
              style={{ color: HERO_TEXT, textShadow: '0 2px 18px rgba(0,0,0,0.45)' }}
              data-testid="studios-hero-title"
            >
              Pick your <span className="italic" style={{ color: '#8EC5FF' }}>studio</span>.
            </h1>
            <p className="text-base sm:text-lg max-w-2xl" style={{ color: HERO_MUTED, textShadow: '0 1px 12px rgba(0,0,0,0.5)' }} data-testid="studios-hero-subtitle">
              Every studio is a focused workspace with its own prompt library and project history. Tap one to begin or continue.
            </p>
            <div className="mt-3 text-xs" style={{ color: HERO_MUTED }} data-testid="studios-projects-count">
              {totalProjects} project{totalProjects === 1 ? '' : 's'} across all studios.
            </div>
          </section>

          {/* Continue where you left off */}
          {hasContinueItems && (
            <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-6" data-testid="continue-strip">
              <h2 className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: HERO_MUTED }}>Continue where you left off</h2>
              <div className="flex gap-3 overflow-x-auto pb-1 bm-scroll">
                {recentConvs.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => nav(`/c/${c.id}`)}
                    className="shrink-0 w-56 text-left rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/90 backdrop-blur-[14px] p-3.5 hover:border-[rgba(37,99,235,0.35)] hover:-translate-y-[1px] transition-[transform,border-color] duration-200"
                    style={{ color: ENV_TEXT }}
                    data-testid={`continue-conv-${c.id}`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider mb-1" style={{ color: ENV_MUTED }}>
                      <History className="h-3 w-3" /> Conversation
                    </div>
                    <div className="text-sm font-medium truncate">{c.title || 'Untitled conversation'}</div>
                    <div className="text-[11px] mt-1" style={{ color: ENV_MUTED }}>{formatRel(c.updated_at)}</div>
                  </button>
                ))}
                {lastBookProject && (
                  <button
                    onClick={() => nav(`/studio/writing/book-builder/${lastBookProject.id}`)}
                    className="shrink-0 w-56 text-left rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/90 backdrop-blur-[14px] p-3.5 hover:border-[rgba(37,99,235,0.35)] hover:-translate-y-[1px] transition-[transform,border-color] duration-200"
                    style={{ color: ENV_TEXT }}
                    data-testid="continue-book-project"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider mb-1" style={{ color: ENV_MUTED }}>
                      <History className="h-3 w-3" /> Book project
                    </div>
                    <div className="text-sm font-medium truncate">{lastBookProject.title || 'Untitled book'}</div>
                    <div className="text-[11px] mt-1" style={{ color: ENV_MUTED }}>{formatRel(lastBookProject.updated_at)}</div>
                  </button>
                )}
                {latestCheckin && (
                  <button
                    onClick={() => nav('/checkins')}
                    className="shrink-0 w-56 text-left rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/90 backdrop-blur-[14px] p-3.5 hover:border-[rgba(37,99,235,0.35)] hover:-translate-y-[1px] transition-[transform,border-color] duration-200"
                    style={{ color: ENV_TEXT }}
                    data-testid="continue-checkin"
                  >
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider mb-1" style={{ color: ENV_MUTED }}>
                      <History className="h-3 w-3" /> Latest check-in
                    </div>
                    <div className="text-sm font-medium truncate">{latestCheckin.content || 'Check-in'}</div>
                    <div className="text-[11px] mt-1" style={{ color: ENV_MUTED }}>{formatRel(latestCheckin.created_at)}</div>
                  </button>
                )}
              </div>
            </section>
          )}

          <StudioDeck studios={orderedStudios} stats={stats} onReorder={saveOrder} />
        </div>
      </main>
    </div>
  );
}
