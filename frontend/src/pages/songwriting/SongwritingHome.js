/**
 * SongwritingHome — landing page for the Songwriting Studio. Two world-doors:
 * Poetry and Lyrics, each linking into its own themed sub-page.
 */
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Pencil, Mic2, Wand2, Music } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';

const DOORS = [
  { slug: 'songwriting/poetry', to: '/studio/songwriting/poetry', Icon: Pencil },
  { slug: 'songwriting/lyrics', to: '/studio/songwriting/lyrics', Icon: Mic2 },
  { slug: 'songwriting/lyrics', to: '/studio/songwriting/music',  Icon: Wand2,
    override: { label: 'AI Music', subtitle: 'Turn your lyrics into a full song \u2014 pick genre, instruments, vocals, even your own voice.' } },
  { slug: 'songwriting/notation', to: '/studio/songwriting/notation', Icon: Music },
];

export default function SongwritingHome() {
  const nav = useNavigate();
  return (
    <ThemedStudioShell slug="songwriting/poetry" backTo="/" backLabel="Studios" testId="songwriting-home">
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          const label = d.override?.label ?? t.label;
          const subtitle = d.override?.subtitle ?? t.subtitle;
          const doorKey = d.to.split('/').pop();
          return (
            <motion.button
              key={d.to}
              onClick={() => nav(d.to)}
              data-testid={`songwriting-door-${doorKey}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: i * 0.06, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ y: -3 }}
              className="magical-card group relative text-left rounded-2xl border overflow-hidden p-6"
              style={{
                background: t.mode === 'dark' ? '#0a0a0a' : '#ffffff',
                borderColor: t.border,
                color: t.text,
                minHeight: 240,
              }}
            >
              <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ background: t.bg }} />
              <div className="relative">
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="h-11 w-11 rounded-full flex items-center justify-center ring-1"
                    style={{ background: `${t.accent}18`, color: t.accent, borderColor: `${t.accent}44` }}
                  >
                    <d.Icon className="h-4 w-4" />
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: t.muted }}>
                    Enter
                  </div>
                </div>
                <div className="font-display text-3xl font-bold" style={{ color: t.text }}>{label}</div>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: t.muted }}>{subtitle}</p>
                <div aria-hidden className="mt-5 h-px"
                     style={{ background: `linear-gradient(90deg, ${t.accent}aa 0%, ${t.accent}00 75%)` }} />
              </div>
            </motion.button>
          );
        })}
      </div>
    </ThemedStudioShell>
  );
}
