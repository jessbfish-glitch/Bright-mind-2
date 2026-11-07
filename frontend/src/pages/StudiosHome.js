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

  // Crisp Cinematic Cream + Jewel Tones re-theme — the Hub sits on its own
  // calm sapphire+teal wash (see lib/studioEnvironments.js HUB_ENVIRONMENT).
  // All body copy uses the fixed ink/muted-ink pair regardless of the
  // light/dark toggle, since the canvas itself is now always light.
  const ENV_TEXT = '#141A2A';
  const ENV_MUTED = 'rgba(20,26,42,0.62)';
  const SAPPHIRE = '#2563EB';

  return (
    <div className="flex h-screen overflow-hidden relative" style={{ background: 'transparent' }}>
      <StudioEnvironment studioKey={null} />
      <WelcomeModal />
      {/* Desktop sidebar */}
      <div className="hidden lg:block w-72 shrink-0 border-r border-[rgba(20,26,42,0.08)] bg-white/40 backdrop-blur-[14px] relative z-10">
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
          className="relative h-14 shrink-0 bm-brand-border bg-white/60 backdrop-blur-[14px] backdrop-saturate-[1.35] flex items-center px-4 sm:px-6 gap-3"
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
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[rgba(37,99,235,0.25)] bg-white/60 text-[11px] mb-5 tracking-[0.18em] uppercase font-medium"
              style={{ color: SAPPHIRE }}
            >
              <Sparkles className="h-3 w-3" />
              <span>Hello{user?.name ? `, ${user.name}` : ''}</span>
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] mb-3"
              style={{ color: ENV_TEXT }}
            >
              Pick your <span className="italic" style={{ color: SAPPHIRE }}>studio</span>.
            </h1>
            <p className="text-base sm:text-lg max-w-2xl" style={{ color: ENV_MUTED }}>
              Every studio is a focused workspace with its own prompt library and project history. Tap one to begin or continue.
            </p>
            <div className="mt-3 text-xs" style={{ color: ENV_MUTED }} data-testid="studios-projects-count">
              {totalProjects} project{totalProjects === 1 ? '' : 's'} across all studios.
            </div>
          </section>

          {/* Continue where you left off */}
          {hasContinueItems && (
            <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-6" data-testid="continue-strip">
              <h2 className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: ENV_MUTED }}>Continue where you left off</h2>
              <div className="flex gap-3 overflow-x-auto pb-1 bm-scroll">
                {recentConvs.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => nav(`/c/${c.id}`)}
                    className="shrink-0 w-56 text-left rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/60 backdrop-blur-[14px] p-3.5 hover:border-[rgba(37,99,235,0.35)] hover:-translate-y-[1px] transition-[transform,border-color] duration-200"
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
                    className="shrink-0 w-56 text-left rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/60 backdrop-blur-[14px] p-3.5 hover:border-[rgba(37,99,235,0.35)] hover:-translate-y-[1px] transition-[transform,border-color] duration-200"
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
                    className="shrink-0 w-56 text-left rounded-2xl border border-[rgba(20,26,42,0.10)] bg-white/60 backdrop-blur-[14px] p-3.5 hover:border-[rgba(37,99,235,0.35)] hover:-translate-y-[1px] transition-[transform,border-color] duration-200"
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

          {/* Studio cards — sprawling bento grid of hyper-rounded tiles.
              Studios with a `photo` get a premium full-bleed photographic
              card (dark scrim for legibility, like a Spotify/Calm category
              tile); the rest keep the bold jewel-tone gradient + 3D emblem
              badge treatment. Images are requested pre-sized (w=900,q=70)
              to keep data transfer light. */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6" data-testid="studios-grid">
            {STUDIOS.map((s) => {
              const Icon = s.icon;
              const st = stats[s.key] || { count: 0, last: null, totalPrompts: 0 };
              const env = getStudioEnvironment(s.key);
              const hasPhoto = !!s.photo;
              const textColor = hasPhoto ? '#FFFFFF' : ENV_TEXT;
              const mutedColor = hasPhoto ? 'rgba(255,255,255,0.80)' : ENV_MUTED;
              const baseShadow = hasPhoto
                ? `0 16px 40px rgba(10,8,16,0.32)`
                : `inset 0 1px 0 rgba(255,255,255,0.75), 0 16px 40px rgba(20,26,42,0.14)`;
              const hoverShadow = hasPhoto
                ? `0 28px 64px rgba(10,8,16,0.42), 0 0 0 1px ${env.accent}90, 0 0 50px ${env.accent}4d`
                : `inset 0 1px 0 rgba(255,255,255,0.85), 0 28px 64px rgba(20,26,42,0.22), 0 0 0 1px ${env.accent}70, 0 0 44px ${env.accent}38`;
              const background = hasPhoto
                ? [
                    `linear-gradient(180deg, rgba(10,8,16,0.08) 0%, rgba(10,8,16,0.42) 48%, rgba(10,8,16,0.88) 100%)`,
                    `linear-gradient(180deg, ${env.accent}22 0%, transparent 35%)`,
                    `url(${s.photo})`,
                  ].join(', ')
                : [
                    `radial-gradient(130% 115% at 100% 100%, ${env.accent}66 0%, transparent 56%)`,
                    `radial-gradient(110% 100% at 0% 0%, ${env.accent2}3d 0%, transparent 50%)`,
                    `linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(255,251,243,0.95) 100%)`,
                  ].join(', ');
              return (
                <button
                  key={s.key}
                  onClick={() => nav(`/studio/${s.key}`)}
                  className={`group relative text-left rounded-[32px] border backdrop-blur-[14px] backdrop-saturate-[1.35] p-5 sm:p-6 overflow-hidden bm-living-card bm-gloss-sparkle transition-[transform,box-shadow,border-color] duration-200 ease-out will-change-transform ${hasPhoto ? 'min-h-[260px] flex flex-col justify-end border-white/15' : 'border-[rgba(20,26,42,0.10)]'} ${s.shimmer ? 'lg:col-span-2' : ''}`}
                  style={{
                    color: textColor,
                    background,
                    backgroundSize: hasPhoto ? 'cover, cover, cover' : undefined,
                    backgroundPosition: hasPhoto ? 'center, center, center' : undefined,
                    boxShadow: baseShadow,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = hasPhoto ? `${env.accent}aa` : `${env.accent}80`;
                    e.currentTarget.style.boxShadow = hoverShadow;
                  }}
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    const px = (e.clientX - r.left) / r.width - 0.5;
                    const py = (e.clientY - r.top) / r.height - 0.5;
                    e.currentTarget.style.transform = `perspective(1000px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg) translateY(-4px) scale(1.012)`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = hasPhoto ? 'rgba(255,255,255,0.15)' : 'rgba(20,26,42,0.10)';
                    e.currentTarget.style.boxShadow = baseShadow;
                    e.currentTarget.style.transform = '';
                  }}
                  data-testid={`studio-card-${s.key}`}
                >
                  <div className={`flex items-start justify-between gap-3 mb-3 ${hasPhoto ? 'absolute top-5 sm:top-6 left-5 sm:left-6 right-5 sm:right-6' : ''}`}>
                    <span
                      className="relative h-14 w-14 shrink-0 rounded-2xl flex items-center justify-center overflow-hidden"
                      style={{
                        background: hasPhoto ? 'rgba(10,8,16,0.45)' : 'linear-gradient(155deg, #20222e 0%, #0a0b11 100%)',
                        backdropFilter: hasPhoto ? 'blur(10px)' : undefined,
                        border: hasPhoto ? '1px solid rgba(255,255,255,0.22)' : undefined,
                        boxShadow: `inset 0 1px 1px rgba(255,255,255,0.20), inset 0 -3px 8px rgba(0,0,0,0.55), 0 10px 26px ${env.accent}4d`,
                      }}
                    >
                      <span
                        className="absolute inset-0"
                        style={{ background: `radial-gradient(circle at 32% 22%, ${env.accent}66, transparent 62%)` }}
                        aria-hidden="true"
                      />
                      <Icon className="h-6 w-6 relative" style={{ color: hasPhoto ? '#FFFFFF' : env.accent, filter: `drop-shadow(0 0 7px ${env.accent}b3)` }} />
                    </span>
                    <ArrowUpRight className="h-4 w-4 opacity-70 group-hover:opacity-100 transition-opacity" style={{ color: hasPhoto ? '#FFFFFF' : ENV_MUTED }} />
                  </div>
                  <div className={hasPhoto ? 'relative' : ''}>
                    <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight leading-tight" style={{ color: textColor, textShadow: hasPhoto ? '0 2px 10px rgba(0,0,0,0.45)' : undefined }}>{s.label}</div>
                    <div className="text-[11px] tracking-[0.14em] uppercase mt-0.5 font-semibold" style={{ color: hasPhoto ? '#FFFFFF' : env.accent, opacity: hasPhoto ? 0.85 : 1 }}>{s.tagline}</div>
                    <p className="text-sm mt-2 leading-snug" style={{ color: mutedColor }}>{s.description}</p>

                    {s.bullets && s.bullets.length > 0 && (
                      <ul className="mt-3 space-y-1" data-testid={`studio-card-${s.key}-bullets`}>
                        {s.bullets.slice(0, 3).map((b, i) => (
                          <li key={i} className="text-[11.5px] flex items-start gap-1.5 leading-snug" style={{ color: mutedColor }}>
                            <span className="mt-[5px] h-1 w-1 rounded-full shrink-0" style={{ background: env.accent }} />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-4 flex items-center gap-3 flex-wrap text-xs">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border"
                        style={hasPhoto
                          ? { background: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(8px)' }
                          : { background: 'rgba(20,26,42,0.05)', borderColor: 'rgba(20,26,42,0.08)' }}
                        data-testid={`studio-card-${s.key}-prompt-count`}
                      >
                        <span className="font-semibold" style={{ color: textColor }}>{st.totalPrompts}</span>
                        <span style={{ color: mutedColor }}>prompts</span>
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border"
                        style={hasPhoto
                          ? { background: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(8px)' }
                          : { background: 'rgba(20,26,42,0.05)', borderColor: 'rgba(20,26,42,0.08)' }}
                        data-testid={`studio-card-${s.key}-project-count`}
                      >
                        <History className="h-3 w-3" style={{ color: mutedColor }} />
                        <span className="font-semibold" style={{ color: textColor }}>{st.count}</span>
                        <span style={{ color: mutedColor }}>project{st.count === 1 ? '' : 's'}</span>
                      </span>
                      {st.last && (
                        <span style={{ color: mutedColor }}>last touched {formatRel(st.last)}</span>
                      )}
                    </div>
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
