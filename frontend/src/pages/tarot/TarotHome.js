/**
 * TarotHome — the landing page for Tarot Studio.  Replaces the tab-based
 * TarotStudio shell.  Renders five themed "world doors" — each links to its
 * own themed sub-page at /studio/tarot/{slug}.
 */
import { useNavigate } from 'react-router-dom';
import { Moon, BookOpen, Wand2, Hand, Star, PawPrint, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';

const DOORS = [
  { slug: 'tarot/learn',     to: '/studio/tarot/learn',     Icon: BookOpen },
  { slug: 'tarot/pull',      to: '/studio/tarot/pull',      Icon: Wand2 },
  { slug: 'tarot/interpret', to: '/studio/tarot/interpret', Icon: Hand },
  { slug: 'tarot/chart',     to: '/studio/tarot/chart',     Icon: Star },
  { slug: 'tarot/quiz',      to: '/studio/tarot/quiz',      Icon: PawPrint },
  { slug: 'tarot/custom',    to: '/studio/tarot/custom',    Icon: Sparkles },
];

// We re-use a custom "landing" theme for the Tarot home itself — the
// composite of all five worlds, presented as a vestibule.
const HOME_THEME_SLUG = 'tarot/learn';

export default function TarotHome() {
  const nav = useNavigate();
  return (
    <ThemedStudioShell
      slug={HOME_THEME_SLUG}
      backTo="/"
      backLabel="Studios"
      testId="tarot-home"
    >
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          return (
            <motion.button
              key={d.slug}
              onClick={() => nav(d.to)}
              data-testid={`tarot-door-${d.slug.split('/')[1]}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.04, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ y: -3 }}
              className="group relative text-left rounded-2xl border overflow-hidden p-5 transition-shadow"
              style={{
                background: t.mode === 'dark' ? '#0d1220' : '#ffffff',
                borderColor: t.border,
                color: t.text,
                minHeight: 200,
              }}
            >
              {/* World tint */}
              <div
                aria-hidden
                className="absolute inset-0 opacity-90 pointer-events-none"
                style={{ background: t.bg }}
              />
              {/* Content */}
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
                    <d.Icon className="h-4 w-4" />
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: t.muted }}>
                    Enter
                  </div>
                </div>
                <div className="font-display text-2xl font-bold" style={{ color: t.text }}>
                  {t.label}
                </div>
                <p className="mt-1.5 text-sm leading-snug" style={{ color: t.muted }}>
                  {t.subtitle}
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
      <div className="mt-10 text-xs uppercase tracking-[0.22em]" style={{ color: STUDIO_THEMES[HOME_THEME_SLUG].muted }}>
        <Moon className="inline h-3 w-3 mr-1.5" />
        Five rooms, one studio.
      </div>
    </ThemedStudioShell>
  );
}
