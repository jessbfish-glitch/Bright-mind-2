/**
 * SongwritingHome — landing page for the Music Studio (formerly "Songwriting
 * Studio"). Four world-doors: Lyrics, AI Music, Music Video, and Notation —
 * everything music-related lives here in one place.
 */
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Mic2, Wand2, Music, Film } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';
import { ConvAPI } from '@/lib/api';

const DOORS = [
  { slug: 'songwriting/lyrics', to: '/studio/songwriting/lyrics', Icon: Mic2 },
  { slug: 'songwriting/lyrics', to: '/studio/songwriting/music',  Icon: Wand2,
    override: { label: 'AI Music', subtitle: 'Turn your lyrics into a full song \u2014 pick genre, instruments, vocals, even your own voice.' } },
  { slug: 'music_video', kind: 'music_video', Icon: Film,
    override: { label: 'Music Video', subtitle: 'Build a director\u2019s treatment and AI-ready shot list for any song.' } },
  { slug: 'songwriting/notation', to: '/studio/songwriting/notation', Icon: Music },
];

export default function SongwritingHome() {
  const nav = useNavigate();
  const enterDoor = async (d) => {
    if (d.kind === 'music_video') {
      try {
        const { data: conv } = await ConvAPI.create('Music Video', 'music_video');
        nav(`/c/${conv.id}`);
      } catch (e) {
        toast.error(e?.response?.data?.detail || 'Could not start a new music video project');
      }
      return;
    }
    nav(d.to);
  };
  return (
    <ThemedStudioShell slug="songwriting/lyrics" backTo="/" backLabel="Studios" testId="songwriting-home">
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          const label = d.override?.label ?? t.label;
          const subtitle = d.override?.subtitle ?? t.subtitle;
          const doorKey = d.kind || d.to.split('/').pop();
          return (
            <motion.button
              key={doorKey}
              onClick={() => enterDoor(d)}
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
