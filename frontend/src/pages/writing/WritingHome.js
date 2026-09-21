/**
 * WritingHome — Writing Studio landing.  Themed "world doors" that skip
 * straight into a fresh chat (no "prompt library" click-through):
 *   Journal, Fiction, Memoir, Article → create a project + land in /c/:id.
 *   Poetry keeps its own bespoke generator page (not chat-based).
 *   Book Builder opens the manuscript-assembly workspace (not a plain chat).
 * Mirrors the Tarot/Songwriting landing pattern.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Feather, BookOpen, ScrollText, PenLine, Newspaper, Loader2, Library, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_THEMES } from '@/lib/studio-themes';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { startProject } from '@/lib/startProject';

const WRITING = STUDIO_BY_KEY['writing'];
const SUB = (key) => WRITING.subModes.find((s) => s.key === key);

const DOORS = [
  { slug: 'journal',       subModeKey: 'journal', Icon: BookOpen },
  { slug: 'story/fiction', subModeKey: 'fiction', Icon: Feather },
  { slug: 'story/memoir',  subModeKey: 'memoir',  Icon: ScrollText },
  { slug: 'story/article', subModeKey: 'article', Icon: Newspaper },
  { slug: 'songwriting/poetry', to: '/studio/writing/poetry', Icon: PenLine,
    override: { label: 'Poetry', subtitle: 'Write poetry by form and style — sonnets, free verse, haiku, and more.' } },
  { slug: 'journal', to: '/studio/writing/book-builder', Icon: Library,
    override: { label: 'Book Builder', subtitle: 'Combine journal entries, chapters, and articles into one illustrated book.' } },
  { slug: 'selfimprovement/gtky', to: '/studio/selfimprovement/gtky', Icon: Users,
    override: { label: 'Getting to Know You', subtitle: 'Compile documents, photos, and past chats about someone into a timeline and memoir.' } },
];

// We reuse the journal palette for the landing surface (warm, inviting).
const HOME_THEME_SLUG = 'journal';

export default function WritingHome() {
  const nav = useNavigate();
  const [creating, setCreating] = useState(false);

  const openDoor = async (d) => {
    if (creating) return;
    if (!d.subModeKey) { nav(d.to); return; }
    setCreating(true);
    try {
      await startProject(nav, SUB(d.subModeKey), WRITING.label);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
      setCreating(false);
    }
  };

  return (
    <ThemedStudioShell
      slug={HOME_THEME_SLUG}
      backTo="/"
      backLabel="Studios"
      testId="writing-home"
    >
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {DOORS.map((d, i) => {
          const t = STUDIO_THEMES[d.slug];
          const label = d.override?.label ?? t.label;
          const subtitle = d.override?.subtitle ?? t.subtitle;
          const doorId = (d.override?.label || t.label).toLowerCase().replace(/\s+/g, '-');
          return (
            <motion.button
              key={doorId}
              onClick={() => openDoor(d)}
              disabled={creating}
              data-testid={`writing-door-${doorId}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
              whileHover={{ y: -3 }}
              className="group relative text-left rounded-2xl border overflow-hidden p-5 transition-shadow disabled:opacity-60"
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
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <d.Icon className="h-4 w-4" />}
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
        Seven rooms, one studio.
      </div>
    </ThemedStudioShell>
  );
}
