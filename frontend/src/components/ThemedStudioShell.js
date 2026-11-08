/**
 * ThemedStudioShell — wraps a studio sub-page in a "world" defined by a theme.
 *
 * What it does:
 *   - Applies the theme's surface / text / accent colors as inline CSS
 *     custom properties on the wrapper, so child components that read
 *     `var(--studio-accent)` / `var(--studio-surface)` etc. auto-theme.
 *   - Renders a dramatic header (`hero.kind` controls the visual treatment).
 *   - Fades + slides the content in on mount (subtle, ~280ms).
 *   - Provides a sticky, prominent "Back to Studios" link and an optional
 *     sub-nav slot.
 *   - Provides a per-studio "Library" — a slide-over listing every saved
 *     interaction that belongs to the current studio, with quick open,
 *     markdown export, and delete.
 *
 * Usage:
 *   <ThemedStudioShell slug="tarot/pull" backTo="/studio/tarot" subnav={...}>
 *     <YourTabContent />
 *   </ThemedStudioShell>
 */
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Library as LibraryIcon, FileDown, Trash2, Printer, Gift, BrainCircuit } from 'lucide-react';
import { getTheme, studioKeyForSlug, hexToHslTriple } from '@/lib/studio-themes';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { ConvAPI } from '@/lib/api';
import MagicalBackground from '@/components/MagicalBackground';
import { StudioEnvironment } from '@/components/studio/StudioEnvironment';
import ShareAppButton from '@/components/ShareAppButton';
import WhatIRememberRail from '@/components/WhatIRememberRail';
import { MoodChip } from '@/components/MoodChip';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

function formatLibDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function downloadMd(id, title) {
  fetch(ConvAPI.exportUrl(id), { credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) throw new Error('Download failed');
      return r.blob();
    })
    .then((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(title || 'conversation').replace(/[^\w-]+/g, '_').slice(0, 60)}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    })
    .catch(() => toast.error('Download failed'));
}

export function ThemedStudioShell({
  slug,
  children,
  backTo = '/',
  backLabel = 'Studios',
  subnav,
  testId,
  hideLibraryButton = false,
  onPrint,
}) {
  const t = getTheme(slug);
  const nav = useNavigate();

  const studioKey = studioKeyForSlug(slug);
  const studioMeta = studioKey ? STUDIO_BY_KEY[studioKey] : null;

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryConvs, setLibraryConvs] = useState([]);
  const [rememberOpen, setRememberOpen] = useState(false);

  const openLibrary = async () => {
    setLibraryOpen(true);
    setLibraryLoading(true);
    try {
      const { data } = await ConvAPI.list();
      const modes = studioMeta?.convModes || [];
      const filtered = (data || []).filter((c) => modes.includes(c.mode || 'chat'));
      filtered.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
      setLibraryConvs(filtered);
    } catch {
      toast.error('Could not load your library');
    } finally {
      setLibraryLoading(false);
    }
  };

  const deleteFromLibrary = async (id) => {
    try {
      await ConvAPI.remove(id);
      setLibraryConvs((prev) => prev.filter((c) => c.id !== id));
      toast.success('Deleted');
    } catch {
      toast.error('Could not delete');
    }
  };

  const printAsPdf = () => {
    if (onPrint) { onPrint(); return; }
    document.body.classList.add('bm-print-themed-only');
    setTimeout(() => {
      window.print();
      setTimeout(() => document.body.classList.remove('bm-print-themed-only'), 500);
    }, 50);
  };

  // CSS custom properties that scope this page's "world".
  // Children components can read these via `style={{ background: 'var(--studio-accent)' }}`.
  //
  // We ALSO scope shadcn's semantic tokens (--card, --muted-foreground, etc.)
  // to this studio's own theme. Without this, components built with plain
  // shadcn classes (Card, CardDescription, Badge, Select, ...) fall back to
  // the SITE-WIDE light/dark toggle instead of the per-studio theme — which
  // is what caused low-contrast / unreadable text in dark-mode studios
  // whenever the site-wide preference was "light" (medium-gray text on a
  // near-black custom studio background). Scoping these as inline CSS
  // variables on this wrapper fixes it for every studio that uses this
  // shell, not just Self Improvement.
  const cssVars = {
    '--studio-accent':  t.accent,
    '--studio-accent2': t.accent2,
    '--studio-surface': t.surface,
    '--studio-text':    t.text,
    '--studio-muted':   t.muted,
    '--studio-border':  t.border,
    '--background':           hexToHslTriple(t.surface),
    '--foreground':           hexToHslTriple(t.text),
    '--card':                 hexToHslTriple(t.surface),
    '--card-foreground':      hexToHslTriple(t.text),
    '--popover':              hexToHslTriple(t.surface),
    '--popover-foreground':   hexToHslTriple(t.text),
    '--muted':                hexToHslTriple(t.border),
    '--muted-foreground':     hexToHslTriple(t.muted),
    '--secondary':            hexToHslTriple(t.border),
    '--secondary-foreground': hexToHslTriple(t.text),
    '--accent':               hexToHslTriple(t.border),
    '--accent-foreground':    hexToHslTriple(t.text),
    '--border':               hexToHslTriple(t.border),
    '--input':                hexToHslTriple(t.border),
    '--ring':                 hexToHslTriple(t.accent),
  };

  return (
    <div
      className="min-h-screen relative"
      style={{
        ...cssVars,
        background: 'transparent',
        color: t.text,
        colorScheme: t.mode,
      }}
      data-testid={testId || `themed-${slug.replace('/', '-')}`}
    >
      {/* L0 — fixed per-studio environmental background (Lux Autumnal redesign).
          Deliberately FIXED per studio (not per room, not mood-driven). */}
      <StudioEnvironment studioKey={studioKey} />
      {/* Global magical CSS — applies shine/glow to any element with the class */}
      <style>{`
        /* Shine-sweep + lift on hover for prompt/project cards */
        .magical-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          transition: transform 0.35s cubic-bezier(0.2,0.7,0.2,1),
                      box-shadow 0.35s ease,
                      border-color 0.35s ease;
        }
        .magical-card::before {
          content: "";
          position: absolute;
          top: 0; left: -160%;
          width: 55%; height: 100%;
          background: linear-gradient(
            110deg,
            transparent 0%,
            ${t.accent}44 45%,
            ${t.accent}aa 50%,
            ${t.accent}44 55%,
            transparent 100%
          );
          transform: skewX(-18deg);
          transition: left 0.9s cubic-bezier(0.2,0.7,0.2,1);
          pointer-events: none;
          z-index: 1;
        }
        .magical-card:hover::before { left: 160%; }
        .magical-card:hover {
          transform: translateY(-4px) scale(1.01);
          box-shadow:
            0 20px 44px ${t.accent}55,
            0 0 0 1px ${t.accent}88 inset,
            0 0 60px ${t.accent2}33;
          border-color: ${t.accent} !important;
        }
        /* Pulsing gradient glow buttons */
        .magical-btn {
          position: relative;
          overflow: hidden;
          background-image: linear-gradient(120deg, ${t.accent}, ${t.accent2}, ${t.accent}) !important;
          background-size: 220% 100% !important;
          animation: magical-btn-shift 6s ease-in-out infinite;
          box-shadow: 0 8px 24px ${t.accent}55, 0 0 30px ${t.accent2}44;
          transition: transform 0.25s ease, box-shadow 0.35s ease, filter 0.25s ease;
          border: none !important;
        }
        .magical-btn:hover {
          transform: translateY(-2px) scale(1.03);
          filter: brightness(1.1) saturate(1.2);
          box-shadow: 0 14px 40px ${t.accent}88, 0 0 60px ${t.accent2}88;
        }
        @keyframes magical-btn-shift {
          0%, 100% { background-position: 0% 50%; }
          50%      { background-position: 100% 50%; }
        }
        /* Glowing pill / label */
        .magical-pill {
          box-shadow: 0 0 20px ${t.accent}44;
        }
        @media (prefers-reduced-motion: reduce) {
          .magical-card, .magical-btn { animation: none; }
          .magical-card::before { display: none; }
        }
      `}</style>
      {/* Magical ambient background — twinkles, planets, paper, notes … */}
      <MagicalBackground
        family={t.studioFamily || 'default'}
        accent={t.accent}
        accent2={t.accent2}
      />
      {/* Film-grain texture overlay — subtle, high-end magazine feel */}
      {t.grain > 0 && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 mix-blend-overlay"
          style={{
            opacity: t.grain,
            backgroundImage:
              'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/><feColorMatrix values=\'0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.6 0\'/></filter><rect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/></svg>")',
            zIndex: 1,
          }}
        />
      )}
      {/* Sticky header: back nav + library + subnav — light glass per re-theme */}
      <header
        data-print-hide="true"
        className="h-14 sticky top-0 z-30 flex items-center px-3 sm:px-8 border-b border-[rgba(20,26,42,0.08)] backdrop-blur-[14px] backdrop-saturate-[1.35] bg-white/80"
      >
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] rounded-full pl-2.5 pr-3.5 h-9 sm:h-auto sm:py-1.5 border font-medium hover:opacity-100 opacity-85 transition-opacity whitespace-nowrap min-w-0"
          style={{ color: t.accent, borderColor: `${t.accent}44`, background: `${t.accent}12` }}
          data-testid="themed-back-link"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate max-w-[34vw] sm:max-w-none">{backLabel}</span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <MoodChip className="hidden sm:inline-flex" />
          <ShareAppButton
            variant="outline"
            size="sm"
            className="h-9 sm:h-7 rounded-full px-3 text-[11px] uppercase tracking-[0.18em] gap-1.5 border"
            iconClassName="h-3.5 w-3.5"
            showLabel
            testId="themed-share-app"
          />
          {(studioMeta || subnav) && (
            <>
              <button
                onClick={printAsPdf}
                className="inline-flex items-center gap-1.5 rounded-full px-3 h-9 sm:h-7 text-[11px] uppercase tracking-[0.18em] border transition-opacity hover:opacity-100 opacity-80"
                style={{ color: t.accent, borderColor: `${t.accent}44`, background: `${t.accent}12` }}
                data-testid="themed-pdf-button"
                title="Print / Save as PDF"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                onClick={() => setRememberOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-3 h-9 sm:h-7 text-[11px] uppercase tracking-[0.18em] border transition-opacity hover:opacity-100 opacity-80"
                style={{ color: t.accent, borderColor: `${t.accent}44`, background: `${t.accent}12` }}
                data-testid="themed-remember-button"
                title="What I remember about you"
              >
                <BrainCircuit className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Remember</span>
              </button>
              {studioMeta && !hideLibraryButton && (
                <button
                  onClick={openLibrary}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 h-9 sm:h-7 text-[11px] uppercase tracking-[0.18em] border transition-opacity hover:opacity-100 opacity-80"
                  style={{ color: t.accent, borderColor: `${t.accent}44`, background: `${t.accent}12` }}
                  data-testid="themed-library-button"
                >
                  <LibraryIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Library</span>
                </button>
              )}
              {subnav}
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <ThemedHero theme={t} />

      {/* Animated body — wrapped in the re-theme's light "workspace frame"
          glass panel so existing page content (unchanged) reads clearly
          over the new cream + jewel-wash environment. */}
      <motion.main
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}
        className="max-w-6xl mx-auto px-3 sm:px-5 pb-24 relative"
        style={{ zIndex: 2 }}
      >
        <div
          className="rounded-[32px] border border-[rgba(20,26,42,0.08)] bg-white/60 backdrop-blur-[14px] backdrop-saturate-[1.35] shadow-[0_18px_60px_rgba(20,26,42,0.10)] px-2 py-4 sm:px-6 sm:py-7"
          data-testid="themed-workspace-frame"
        >
          {children}
        </div>
      </motion.main>

      {/* Per-studio interaction library */}
      <Sheet open={libraryOpen} onOpenChange={setLibraryOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col" data-testid="studio-library-sheet">
          <SheetHeader className="p-4 border-b border-border">
            <SheetTitle>{studioMeta?.label || 'Library'} · Interactions</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {libraryLoading && <p className="text-sm text-muted-foreground p-4">Loading…</p>}
            {!libraryLoading && libraryConvs.length === 0 && (
              <p className="text-sm text-muted-foreground p-4">Nothing saved here yet — start a project in this studio and it will show up here automatically.</p>
            )}
            {!libraryLoading && libraryConvs.map((c) => (
              <div key={c.id} className="rounded-xl border border-border p-3 flex items-start justify-between gap-2" data-testid="library-item">
                <button
                  className="text-left flex-1 min-w-0"
                  onClick={() => { setLibraryOpen(false); nav(`/c/${c.id}`); }}
                  data-testid="library-item-open"
                >
                  <div className="text-sm font-medium line-clamp-1">{c.title || 'Untitled'}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{formatLibDate(c.updated_at)}</div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => downloadMd(c.id, c.title)}
                    title="Download markdown"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-secondary"
                    data-testid="library-item-export"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteFromLibrary(c.id)}
                    title="Delete"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-destructive/10 text-destructive"
                    data-testid="library-item-delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-border text-[11px] text-muted-foreground">
            Open any item to view or edit it, then use “Print / Save as PDF” from the ⋮ menu to export.
          </div>
        </SheetContent>
      </Sheet>

      {/* "What I Remember" rail — global memory summary, available from every studio */}
      <Sheet open={rememberOpen} onOpenChange={setRememberOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col" data-testid="themed-remember-sheet">
          <SheetHeader>
            <SheetTitle className="font-display text-2xl">What I remember</SheetTitle>
          </SheetHeader>
          <div className="flex-1 min-h-0 mt-4">
            <WhatIRememberRail onNavigate={() => setRememberOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ThemedHero({ theme: t }) {
  const k = t.hero?.kind;
  const glyph = t.hero?.glyph || '◆';
  const label = t.hero?.label || t.label;

  // All variants share base classes; we change typography / glyph weight per kind.
  const isDark = t.mode === 'dark';

  // Oversized-serif treatment for poetry: huge ¶ glyph as backdrop.
  if (k === 'oversized-serif') {
    const content = (
      <>
        <div
          aria-hidden
          className="pointer-events-none absolute right-0 top-0 select-none leading-none"
          style={{
            fontFamily: 'Playfair Display, serif',
            fontSize: 'clamp(14rem, 30vw, 28rem)',
            color: t.accent,
            opacity: 0.06,
            transform: 'translateY(-15%)',
          }}
        >
          {glyph}
        </div>
        <HeroLabel label={label} accent={t.accent} muted={t.muted} />
        <HeroTitle title={t.label} subtitle={t.subtitle} text={t.text} muted={t.muted} accent={t.accent} serif />
      </>
    );
    if (isDark) {
      // Same frosted-glass contrast fix as the generic dark branch below —
      // this room's light hero text needs a dark backdrop to stay legible
      // on the new light cream canvas.
      return (
        <section data-print-hide="true" className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-6 overflow-hidden">
          <div
            className="relative overflow-hidden rounded-[28px] border border-[rgba(20,26,42,0.08)] backdrop-blur-[16px] backdrop-saturate-[1.3] px-5 sm:px-7 py-6 sm:py-7"
            style={{ background: `linear-gradient(135deg, ${t.surface}cc 0%, ${t.surface}aa 100%)` }}
          >
            {content}
          </div>
        </section>
      );
    }
    return (
      <section data-print-hide="true" className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-6 overflow-hidden">
        {content}
      </section>
    );
  }

  // Dark-mode room themes (cosmos / cinema / record-label / visualizer /
  // spotlight) were designed with light hero text for a dark backdrop.
  // The new cream + jewel environment is light everywhere, so these heroes
  // now sit inside a frosted-glass strip — keeps every room's identity
  // intact while guaranteeing the title stays legible on the light canvas.
  if (isDark) {
    return (
      <section data-print-hide="true" className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10 pb-6">
        <div
          className="rounded-[28px] border border-[rgba(20,26,42,0.08)] bg-white/[0.08] backdrop-blur-[16px] backdrop-saturate-[1.3] px-5 sm:px-7 py-6 sm:py-7"
          style={{ background: `linear-gradient(135deg, ${t.surface}cc 0%, ${t.surface}aa 100%)` }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div
              className="h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0 ring-1"
              style={{
                background: `${t.accent}18`,
                color: t.accent,
                borderColor: `${t.accent}44`,
                boxShadow: `0 0 28px ${t.accent}20`,
              }}
            >
              {glyph}
            </div>
            <HeroLabel label={label} accent={t.accent} muted={t.muted} compact />
          </div>
          <HeroTitle title={t.label} subtitle={t.subtitle} text={t.text} muted={t.muted} accent={t.accent} />
        </div>
      </section>
    );
  }

  // Light-mode treatments — editorial, meditative, intimate, poster — share a clean layout,
  // on a light frosted strip so the dark title stays readable over the jewel wash.
  return (
    <section data-print-hide="true" className="relative max-w-6xl mx-auto px-3 sm:px-8 pt-6 sm:pt-10 pb-6">
      <div className="rounded-[28px] border border-[rgba(20,26,42,0.08)] bg-white/80 backdrop-blur-[16px] px-5 sm:px-7 py-6 sm:py-7 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
      <div className="flex items-center gap-3 mb-5">
        <div
          className="h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0 ring-1"
          style={{
            background: `${t.accent}10`,
            color: t.accent,
            borderColor: `${t.accent}33`,
          }}
        >
          {glyph}
        </div>
        <HeroLabel label={label} accent={t.accent} muted={t.muted} compact />
      </div>
      <HeroTitle title={t.label} subtitle={t.subtitle} text={t.text} muted={t.muted} accent={t.accent} />
      </div>
    </section>
  );
}

function HeroLabel({ label, accent, muted, compact }) {
  return (
    <div
      className={`inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] font-medium ${compact ? '' : 'mb-4'}`}
      style={{ color: accent }}
    >
      <span>{label}</span>
      <span style={{ color: muted }}>·</span>
      <span style={{ color: muted }} className="font-normal">brightmind</span>
    </div>
  );
}

function HeroTitle({ title, subtitle, text, muted, accent, serif }) {
  // Compute a second accent by shifting hue; we blend accent → text → accent for
  // the animated gradient shimmer.  Fallback works even when accent2 is missing.
  return (
    <div className="max-w-3xl">
      <h1
        className={`tracking-tight leading-[1.05] font-bold themed-hero-shimmer ${serif ? '' : ''}`}
        style={{
          fontFamily: serif ? 'Playfair Display, serif' : undefined,
          fontSize: 'clamp(2rem, 5.5vw, 3.75rem)',
          backgroundImage: `linear-gradient(110deg, ${accent} 0%, ${text} 30%, ${accent} 50%, ${text} 70%, ${accent} 100%)`,
          backgroundSize: '250% 100%',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          color: text,
          filter: `drop-shadow(0 4px 20px ${accent}44)`,
        }}
      >
        {title}
      </h1>
      <p
        className="mt-3 text-base sm:text-lg leading-relaxed"
        style={{ color: muted }}
      >
        {subtitle}
      </p>
      <div
        aria-hidden
        className="mt-5 h-[2px] themed-hero-rule"
        style={{
          background: `linear-gradient(90deg, ${accent} 0%, ${accent}00 80%)`,
          boxShadow: `0 0 12px ${accent}66`,
        }}
      />
      <style>{`
        @keyframes themed-hero-shimmer {
          0%   { background-position: 0% 50%; }
          100% { background-position: -250% 50%; }
        }
        .themed-hero-shimmer {
          animation: themed-hero-shimmer 8s linear infinite;
        }
        @keyframes themed-hero-rule-glow {
          0%, 100% { opacity: 0.7; }
          50%      { opacity: 1; }
        }
        .themed-hero-rule { animation: themed-hero-rule-glow 3.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .themed-hero-shimmer, .themed-hero-rule { animation: none; }
        }
      `}</style>
    </div>
  );
}

export default ThemedStudioShell;
