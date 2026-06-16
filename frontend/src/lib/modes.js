/* Tight, modern palette: black/white base + shimmering gold + deep lime + deep red + a touch of teal.
   No bright rainbow.

   Color assignment (10 modes, 4 accent groups):
     - Chat, Imagine  → GOLD (shimmer)
     - Journal, Vision → DEEP LIME (calm, generative)
     - Story, Ad, Music Video, Tarot → DEEP RED (creative output, punchy)
     - Analyze, PDF → DEEP TEAL (analytical; teal used sparingly)
*/

import {
  MessageSquare, BookOpen, Feather, HeartHandshake, Eye, FileText, Sparkles,
  Megaphone, Film, Moon, Music,
} from 'lucide-react';

const GOLD = {
  idle:  'border-[hsl(var(--gold))]/40 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] hover:bg-[hsl(var(--gold))]/10',
  active:'bm-gold-shimmer-bg border-transparent text-black ring-1 ring-black/10 shadow-md shadow-[hsl(var(--gold))]/40',
  dot:   'bg-[hsl(var(--gold))]',
};
const GOLD_BRIGHT = {
  idle:  'border-[hsl(var(--gold-bright))]/50 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] hover:bg-[hsl(var(--gold-bright))]/14',
  active:'bm-gold-shimmer-bg border-transparent text-black ring-1 ring-black/10 shadow-md shadow-[hsl(var(--gold-bright))]/40',
  dot:   'bg-[hsl(var(--gold-bright))]',
};
const LIME = {
  idle:  'border-[hsl(var(--pop-lime))]/45 text-[hsl(var(--pop-lime))] hover:bg-[hsl(var(--pop-lime))]/12',
  active:'bg-[hsl(var(--pop-lime))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-lime))]/40',
  dot:   'bg-[hsl(var(--pop-lime))]',
};
const RED = {
  idle:  'border-[hsl(var(--pop-red))]/45 text-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/12',
  active:'bg-[hsl(var(--pop-red))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-red))]/45',
  dot:   'bg-[hsl(var(--pop-red))]',
};
const TEAL = {
  idle:  'border-[hsl(var(--pop-teal))]/45 text-[hsl(var(--pop-teal))] hover:bg-[hsl(var(--pop-teal))]/12',
  active:'bg-[hsl(var(--pop-teal))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-teal))]/40',
  dot:   'bg-[hsl(var(--pop-teal))]',
};

export const MODES = [
  { key: 'chat',        label: 'Chat',        short: 'Ask anything',             icon: MessageSquare,   accent: 'gold',  cls: GOLD },
  { key: 'journal',     label: 'Journal',     short: 'Reflect on the day',       icon: BookOpen,        accent: 'lime',  cls: LIME },
  { key: 'story',       label: 'Story',       short: 'Fiction & memoir',         icon: Feather,         accent: 'red',   cls: RED },
  { key: 'analyze',     label: 'Analyze',     short: 'Dissect a chat or email',  icon: HeartHandshake,  accent: 'teal',  cls: TEAL },
  { key: 'ad',          label: 'Ad Gen',      short: 'Headlines, scripts, copy', icon: Megaphone,       accent: 'red',   cls: RED },
  { key: 'music_video', label: 'Music Video', short: 'Treatments & shot lists',  icon: Film,            accent: 'red',   cls: RED },
  { key: 'vision',      label: 'Vision',      short: 'Analyze an image',         icon: Eye,             accent: 'lime',  cls: LIME },
  { key: 'pdf',         label: 'PDF',         short: 'Read a document',          icon: FileText,        accent: 'teal',  cls: TEAL },
  { key: 'image',       label: 'Imagine',     short: 'Generate an image',        icon: Sparkles,        accent: 'gold',  cls: GOLD_BRIGHT },
  { key: 'tarot',       label: 'Tarot',       short: 'Learn & read the cards',   icon: Moon,            accent: 'red',   cls: RED },
  { key: 'songwriting', label: 'Songwriting', short: 'Poetry & lyrics studio',   icon: Music,           accent: 'red',   cls: RED },
];

export const MODE_BY_KEY = Object.fromEntries(MODES.map((m) => [m.key, m]));
