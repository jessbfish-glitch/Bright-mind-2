/**
 * WritingHome — Writing Studio landing.  Three themed "world doors" linking to:
 *   /studio/writing/journal
 *   /studio/writing/fiction
 *   /studio/writing/memoir
 *
 * Mirrors the Tarot/Songwriting landing pattern.
 */
import { useNavigate } from 'react-router-dom';
import { Feather, BookOpen, ScrollText, PenLine } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';

const DOORS = [
  { slug: 'journal',       to: '/studio/writing/journal', Icon: BookOpen },
  { slug: 'story/fiction', to: '/studio/writing/fiction', Icon: Feather },
  { slug: 'story/memoir',  to: '/studio/writing/memoir',  Icon: ScrollText },
  { slug: 'songwriting/poetry', to: '/studio/writing/poetry', Icon: PenLine,
    override: { label: 'Poetry', subtitle: 'Write poetry by form and style — sonnets, free verse, haiku, and more.' } },
];

// We reuse the journal palette for the landing surface (warm, inviting).
const HOME_THEME_SLUG = 'journal';

export default function WritingHome() {
  const nav = useNavigate();
  return (
    <ThemedStudioShell
      slug={HOME_THEME_SLUG}
      backTo="/"
      backLabel="Studios"
      testId="writing-home"
    >
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          const label = d.override?.label ?? t.label;
          const subtitle = d.override?.subtitle ?? t.subtitle;
          return (
            <motion.button
              key={d.slug}
              onClick={() => nav(d.to)}
              data-testid={`writing-door-${d.slug.replace('/', '-')}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ y: -3 }}
              className="group relative text-left rounded-2xl border overflow-hidden p-5 transition-shadow"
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
                    <d.Icon className="h-4 w-4" />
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
      <div className="mt-10 text-xs uppercase tracking-[0.22em]" style={{ color: STUDIO_THEMES[HOME_THEME_SLUG].muted }}>
        <Feather className="inline h-3 w-3 mr-1.5" />
        Four rooms, one studio.
      </div>
    </ThemedStudioShell>
  );
}
