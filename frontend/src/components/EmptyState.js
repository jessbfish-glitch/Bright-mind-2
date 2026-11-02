import { useState } from 'react';
import {
  Sparkles, MessageSquare, Image as ImageIcon, FileText, HeartHandshake, BookOpen, Feather,
  Megaphone, Film, CalendarCheck, X, ArrowRight, Target, Brain, Users,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckinsAPI } from '@/lib/api';
import { useRemembered } from '@/lib/useRemembered';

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
  const { checkins: allCheckins, seeds, loading: memoryLoading } = useRemembered();
  const [dismissed, setDismissed] = useState([]);
  const checkins = (allCheckins || [])
    .filter((c) => c.status === 'open' && !dismissed.includes(c.id))
    .slice(0, 2);

  const dismissCheckin = async (id) => {
    setDismissed((prev) => [...prev, id]);
    try { await CheckinsAPI.setStatus(id, 'dismissed'); } catch { /* local removal still stands */ }
  };

  const askAboutCheckin = (c) => {
    onPick({ mode: 'chat', text: `Can we pick back up on this: ${c.content}` });
  };

  // Personalized starters built from what the app remembers — a seeded
  // "continue" prompt so a brand-new chat doesn't feel like a totally blank
  // slate once there's history anywhere in the app. Falls back to nothing
  // (just the static grid below) if there's no memory yet.
  const personalized = [];
  if (!memoryLoading && seeds) {
    if (seeds.activeGoal) {
      personalized.push({
        title: `Continue: ${seeds.activeGoal.title}`,
        desc: 'Pick up on a goal you\u2019re already tracking.',
        icon: <Target className="h-4 w-4" />,
        color: 'border-l-[hsl(var(--pop-teal))]',
        mode: 'chat',
        text: `Let's continue working on this goal: "${seeds.activeGoal.title}". What's the next concrete step?`,
        personalized: true,
      });
    }
    if (seeds.activePattern) {
      personalized.push({
        title: 'Talk through a pattern it noticed',
        desc: seeds.activePattern.content,
        icon: <Brain className="h-4 w-4" />,
        color: 'border-l-[hsl(var(--gold))]',
        mode: 'chat',
        text: `About this pattern you noticed: "${seeds.activePattern.content}" — can we talk through it?`,
        personalized: true,
      });
    }
    if (seeds.person && personalized.length < 2) {
      personalized.push({
        title: `Catch up on ${seeds.person}`,
        desc: 'Keep building the picture of someone you\u2019ve talked about.',
        icon: <Users className="h-4 w-4" />,
        color: 'border-l-[hsl(var(--pop-red))]',
        mode: 'chat',
        text: `I want to talk about ${seeds.person} again — here's what's new:`,
        personalized: true,
      });
    }
  }
  const starters = [...personalized.slice(0, 2), ...SUGGESTIONS];

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-4 py-10">
      {checkins.length > 0 && (
        <div className="w-full max-w-3xl mb-5 space-y-2" data-testid="checkin-banner">
          {checkins.map((c) => (
            <div
              key={c.id}
              className="flex items-start gap-3 rounded-2xl border border-[hsl(var(--pop-teal))]/35 bg-[hsl(var(--pop-teal))]/8 px-4 py-3"
              data-testid={`checkin-banner-item-${c.id}`}
            >
              <CalendarCheck className="h-4 w-4 mt-0.5 shrink-0 text-[hsl(var(--pop-teal))]" />
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-0.5">Pick up where you left off</p>
                <p className="text-sm truncate">{c.content}</p>
              </div>
              <button
                onClick={() => askAboutCheckin(c)}
                className="shrink-0 inline-flex items-center gap-1 text-xs font-medium rounded-full px-2.5 py-1 hover:bg-background/70 text-[hsl(var(--pop-teal))]"
                data-testid={`checkin-banner-ask-${c.id}`}
              >
                Ask about this <ArrowRight className="h-3 w-3" />
              </button>
              <button
                onClick={() => dismissCheckin(c.id)}
                className="shrink-0 h-6 w-6 inline-flex items-center justify-center rounded-full hover:bg-background/70 text-muted-foreground"
                aria-label="Dismiss" data-testid={`checkin-banner-dismiss-${c.id}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="relative bm-hero-glow bm-alive bm-noise w-full max-w-3xl rounded-3xl p-8 sm:p-10 text-center overflow-hidden border border-[hsl(var(--gold))]/30">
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
        {starters.map((s) => (
          <Card
            key={s.title}
            onClick={() => onPick(s)}
            className={`group cursor-pointer rounded-2xl border border-border bg-card p-4 hover:shadow-md hover:-translate-y-[1px] transition-[box-shadow,transform] duration-200 border-l-4 ${s.color}`}
            data-testid={s.personalized ? 'prompt-suggestion-card-personalized' : 'prompt-suggestion-card'}
          >
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-xl bg-secondary border border-border flex items-center justify-center text-foreground shrink-0">
                {s.icon}
              </div>
              <div className="min-w-0">
                <div className="font-medium flex items-center gap-1.5">
                  {s.title}
                  {s.personalized && (
                    <Badge variant="outline" className="text-[9px] h-4 px-1.5 font-normal tracking-wide uppercase">For you</Badge>
                  )}
                </div>
                <div className="text-sm text-muted-foreground line-clamp-2">{s.desc}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
