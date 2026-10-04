/**
 * SkinStudioHome — themed landing with 4 doors: My Skin / My Products /
 * My Routine / Face Insights. Skin Studio used to live inside Shopping
 * ("My Skin") — it's now a top-level studio so it can grow its own
 * product shelf, routine tracker, and a direct link into Face Analysis
 * results.
 */
import { useNavigate } from 'react-router-dom';
import { Sparkles, Package, Clock, ScanFace } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';

const DOORS = [
  { slug: 'skinstudio/plan',     to: '/studio/skinstudio/plan',     Icon: Sparkles },
  { slug: 'skinstudio/products', to: '/studio/skinstudio/products', Icon: Package },
  { slug: 'skinstudio/routine',  to: '/studio/skinstudio/routine',  Icon: Clock },
  { slug: 'skinstudio/results',  to: '/studio/skinstudio/results',  Icon: ScanFace },
];

export default function SkinStudioHome() {
  const nav = useNavigate();
  return (
    <ThemedStudioShell slug="skinstudio" backTo="/" backLabel="Studios" testId="skinstudio-home">
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          return (
            <motion.button
              key={d.slug}
              onClick={() => nav(d.to)}
              data-testid={`skin-door-${d.slug.split('/')[1]}`}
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
              </div>
            </motion.button>
          );
        })}
      </div>
    </ThemedStudioShell>
  );
}
