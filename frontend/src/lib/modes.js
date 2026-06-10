/* Each mode has its own vibrant pop on a crisp B&W canvas.
   Gold is reserved for Chat & Imagine (the "headline" modes) using
   the shimmering gold gradient. Everything else is a saturated solid. */

import {
  MessageSquare, BookOpen, Feather, HeartHandshake, Eye, FileText, Sparkles,
} from 'lucide-react';

export const MODES = [
  {
    key: 'chat',
    label: 'Chat',
    short: 'Ask anything',
    icon: MessageSquare,
    accent: 'gold',
    cls: {
      idle:  'border-[hsl(var(--gold))]/40 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] hover:bg-[hsl(var(--gold))]/10',
      active:'bm-gold-shimmer-bg border-transparent text-black ring-1 ring-black/10 shadow-md shadow-[hsl(var(--gold))]/40',
      dot:   'bg-[hsl(var(--gold))]',
    },
  },
  {
    key: 'journal',
    label: 'Journal',
    short: 'Reflect on the day',
    icon: BookOpen,
    accent: 'pink',
    cls: {
      idle:  'border-[hsl(var(--pop-pink))]/45 text-[hsl(var(--pop-pink))] hover:bg-[hsl(var(--pop-pink))]/12',
      active:'bg-[hsl(var(--pop-pink))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-pink))]/45',
      dot:   'bg-[hsl(var(--pop-pink))]',
    },
  },
  {
    key: 'story',
    label: 'Story',
    short: 'Fiction & memoir',
    icon: Feather,
    accent: 'red',
    cls: {
      idle:  'border-[hsl(var(--pop-red))]/45 text-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/12',
      active:'bg-[hsl(var(--pop-red))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-red))]/45',
      dot:   'bg-[hsl(var(--pop-red))]',
    },
  },
  {
    key: 'analyze',
    label: 'Analyze',
    short: 'Dissect a chat or email',
    icon: HeartHandshake,
    accent: 'violet',
    cls: {
      idle:  'border-[hsl(var(--pop-violet))]/45 text-[hsl(var(--pop-violet))] hover:bg-[hsl(var(--pop-violet))]/12',
      active:'bg-[hsl(var(--pop-violet))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-violet))]/45',
      dot:   'bg-[hsl(var(--pop-violet))]',
    },
  },
  {
    key: 'vision',
    label: 'Vision',
    short: 'Analyze an image',
    icon: Eye,
    accent: 'lime',
    cls: {
      idle:  'border-[hsl(var(--pop-lime))]/45 text-[hsl(var(--pop-lime))] hover:bg-[hsl(var(--pop-lime))]/14',
      active:'bg-[hsl(var(--pop-lime))] border-transparent text-black shadow-md shadow-[hsl(var(--pop-lime))]/45',
      dot:   'bg-[hsl(var(--pop-lime))]',
    },
  },
  {
    key: 'pdf',
    label: 'PDF',
    short: 'Read a document',
    icon: FileText,
    accent: 'cyan',
    cls: {
      idle:  'border-[hsl(var(--pop-cyan))]/45 text-[hsl(var(--pop-cyan))] hover:bg-[hsl(var(--pop-cyan))]/12',
      active:'bg-[hsl(var(--pop-cyan))] border-transparent text-white shadow-md shadow-[hsl(var(--pop-cyan))]/45',
      dot:   'bg-[hsl(var(--pop-cyan))]',
    },
  },
  {
    key: 'image',
    label: 'Imagine',
    short: 'Generate an image',
    icon: Sparkles,
    accent: 'gold-bright',
    cls: {
      idle:  'border-[hsl(var(--gold-bright))]/50 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] hover:bg-[hsl(var(--gold-bright))]/14',
      active:'bm-gold-shimmer-bg border-transparent text-black ring-1 ring-black/10 shadow-md shadow-[hsl(var(--gold-bright))]/40',
      dot:   'bg-[hsl(var(--gold-bright))]',
    },
  },
];

export const MODE_BY_KEY = Object.fromEntries(MODES.map((m) => [m.key, m]));
