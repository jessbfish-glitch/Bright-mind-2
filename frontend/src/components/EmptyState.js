import {
  Sparkles, MessageSquare, Image as ImageIcon, FileText, HeartHandshake, BookOpen, Feather,
  Megaphone, Film,
} from 'lucide-react';
import { Card } from '@/components/ui/card';

const SUGGESTIONS = [
  {
    title: 'Plan my day',
    desc: 'Help me prioritize 5 tasks I have for today.',
    icon: <MessageSquare className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--gold))]',
    mode: 'chat',
    text: 'Help me plan my day. I have 5 tasks and need a clear priority order with rough time estimates.',
  },
  {
    title: 'Open today\u2019s journal',
    desc: 'Write, dictate, or photograph the day — then be witnessed.',
    icon: <BookOpen className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-lime))]',
    mode: 'journal',
    text: '',
  },
  {
    title: 'Start a story',
    desc: 'Fiction or memoir — prose in your voice plus illustration prompts.',
    icon: <Feather className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-red))]',
    mode: 'story',
    text: '',
  },
  {
    title: 'Write an ad',
    desc: 'Headlines, scripts, or a full campaign concept with visual direction.',
    icon: <Megaphone className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-red))]',
    mode: 'ad',
    text: '',
  },
  {
    title: 'Design a music video',
    desc: 'Treatment, timed shot list, and AI-ready video prompts for any song.',
    icon: <Film className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-red))]',
    mode: 'music_video',
    text: '',
  },
  {
    title: 'Analyze a conversation',
    desc: 'Paste a chat or email — get a psychological breakdown and how to respond.',
    icon: <HeartHandshake className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-teal))]',
    mode: 'analyze',
    text: '',
  },
  {
    title: 'Generate an image',
    desc: 'A cozy reading nook in watercolor style.',
    icon: <Sparkles className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--gold-bright))]',
    mode: 'image',
    text: 'A cozy reading nook with a soft cushion, warm lamp, and books, watercolor style, pastel colors',
  },
  {
    title: 'Explain this image',
    desc: 'Upload a photo and ask anything about it.',
    icon: <ImageIcon className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-lime))]',
    mode: 'vision',
    text: 'Describe everything you see in this image.',
  },
  {
    title: 'Summarize a PDF',
    desc: 'Drop a PDF and get the key points.',
    icon: <FileText className="h-4 w-4" />,
    color: 'border-l-[hsl(var(--pop-teal))]',
    mode: 'pdf',
    text: 'Summarize this document and list the 5 most important points.',
  },
];

export default function EmptyState({ onPick, userName }) {
  return (
    <div className="min-h-full flex flex-col items-center justify-center px-4 py-10">
      <div className="relative bm-hero-glow bm-noise w-full max-w-3xl rounded-3xl p-8 sm:p-10 text-center overflow-hidden border border-[hsl(var(--gold))]/30">
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border border-[hsl(var(--gold))]/40 text-[11px] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] mb-4 tracking-[0.16em] uppercase">
            <Sparkles className="h-3 w-3" />
            <span>Free · Multi-modal · Private</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight mb-3 leading-tight">
            Hello{userName ? `, ${userName}` : ''} — <span className="bm-gold-text italic">what shall we explore?</span>
          </h1>
          <p className="text-muted-foreground text-base max-w-xl mx-auto">
            Chat, analyze a conversation, write an ad, design a music video, generate an image, study a picture, or summarize a PDF. Pick a starter, or just type below.
          </p>
        </div>
      </div>

      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6" data-testid="empty-state-prompt-grid">
        {SUGGESTIONS.map((s) => (
          <Card
            key={s.title}
            onClick={() => onPick(s)}
            className={`group cursor-pointer rounded-2xl border border-border bg-card p-4 hover:shadow-md hover:-translate-y-[1px] transition-[box-shadow,transform] duration-200 border-l-4 ${s.color}`}
            data-testid="prompt-suggestion-card"
          >
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-secondary border border-border flex items-center justify-center text-foreground shrink-0">
                {s.icon}
              </div>
              <div className="min-w-0">
                <div className="font-medium">{s.title}</div>
                <div className="text-sm text-muted-foreground line-clamp-2">{s.desc}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
