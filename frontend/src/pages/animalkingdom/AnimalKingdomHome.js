/**
 * AnimalKingdomHome — themed landing. Three doors: Pets / Wildlife / Community.
 * Cheap: mirrors AnalysisHome's structure, uses existing ThemedStudioShell + STUDIO_THEMES.
 */
import { useNavigate } from 'react-router-dom';
import { PawPrint, Trees, HeartHandshake } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';

const DOORS = [
  { slug: 'animalkingdom/pets',      to: '/studio/animalkingdom/pets',      Icon: PawPrint },
  { slug: 'animalkingdom/wildlife',  to: '/studio/animalkingdom/wildlife',  Icon: Trees },
  { slug: 'animalkingdom/community', to: '/studio/animalkingdom/community', Icon: HeartHandshake },
];

export default function AnimalKingdomHome() {
  const nav = useNavigate();
  return (
    <ThemedStudioShell slug="animalkingdom" backTo="/" backLabel="Studios" testId="animalkingdom-home">
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          return (
            <motion.button
              key={d.slug}
              onClick={() => nav(d.to)}
              data-testid={`ak-door-${d.slug.split('/')[1]}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ y: -3 }}
              className="group relative text-left rounded-2xl border overflow-hidden p-5 transition-shadow magical-card"
              style={{
                background: t.mode === 'dark' ? '#0d1220' : '#ffffff',
                borderColor: t.border,
                color: t.text,
                minHeight: 200,
              }}
            >
              <div aria-hidden className="absolute inset-0 opacity-90 pointer-events-none" style={{ background: t.bg }} />
              <div className="relative">
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center ring-1"
                    style={{ background: `${t.accent}18`, color: t.accent, borderColor: `${t.accent}44` }}
                  >
                    <d.Icon className="h-4 w-4" />
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.22em]" style={{ color: t.muted }}>Enter</div>
                </div>
                <div className="font-display text-2xl font-bold" style={{ color: t.text }}>{t.label}</div>
                <p className="mt-1.5 text-sm leading-snug" style={{ color: t.muted }}>{t.subtitle}</p>
                <div aria-hidden className="mt-4 h-px" style={{ background: `linear-gradient(90deg, ${t.accent}aa 0%, ${t.accent}00 75%)` }} />
              </div>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-10 text-xs uppercase tracking-[0.22em]" style={{ color: STUDIO_THEMES['animalkingdom'].muted }}>
        <PawPrint className="inline h-3 w-3 mr-1.5" />
        Three rooms, one kingdom.
      </div>
    </ThemedStudioShell>
  );
}
