/**
 * WelcomeModal — a one-time, cheeky-but-warm intro shown the first time
 * someone lands on Studios Home. Explains what BrightMind actually does in
 * plain terms and offers a couple of "start here" shortcuts.
 *
 * Persistence: a simple localStorage flag (`bm_welcome_seen`). Good enough
 * for a first pass — if we later want it to follow the user cross-device,
 * we can mirror the flag onto the user document server-side.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles, MessageCircle, ImageIcon, HeartHandshake, BookOpen, ArrowRight,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const SEEN_KEY = 'bm_welcome_seen';

const STARTERS = [
  { key: 'chat', label: 'Chat', desc: 'Ask anything — like a smart friend who never gets tired of your questions.', Icon: MessageCircle, to: '/studio/chat' },
  { key: 'imagine', label: 'Imagine', desc: 'Describe a picture. Get a picture.', Icon: ImageIcon, to: '/studio/imagine' },
  { key: 'analyze', label: 'Analyze', desc: 'Paste a confusing text thread. Get the subtext decoded.', Icon: HeartHandshake, to: '/studio/analysis' },
  { key: 'journal', label: 'Journal', desc: 'Think out loud, in a space that\u2019s only yours.', Icon: BookOpen, to: '/studio/writing' },
];

export default function WelcomeModal() {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(SEEN_KEY)) setOpen(true);
    } catch { /* localStorage unavailable — skip silently */ }
  }, []);

  const dismiss = () => {
    try { localStorage.setItem(SEEN_KEY, 'true'); } catch { /* ignore */ }
    setOpen(false);
  };

  const goTo = (to) => {
    dismiss();
    nav(to);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) dismiss(); }}>
      <DialogContent
        className="max-w-lg w-[94vw] p-0 overflow-hidden gap-0"
        data-testid="welcome-modal"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="px-6 pt-6 pb-5 bm-gold-shimmer-bg">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] font-semibold text-black/70">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Okay, real talk</span>
          </div>
          <DialogHeader className="mt-2 text-left">
            <DialogTitle className="font-display text-2xl sm:text-3xl font-bold text-black">
              Welcome to BrightMind
            </DialogTitle>
            <DialogDescription className="text-black/75 text-sm sm:text-[15px] leading-snug mt-1">
              You're looking at one app quietly standing in for a whole stack of subscriptions — a
              writing partner, an image generator, a relationship-decoder, a tarot reader, and more.
              Same real AI underneath, all remembering your context, all yours.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6 py-5">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium mb-3">
            Where people usually start
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="welcome-modal-starters">
            {STARTERS.map((s) => (
              <button
                key={s.key}
                onClick={() => goTo(s.to)}
                data-testid={`welcome-modal-starter-${s.key}`}
                className="group text-left rounded-xl border border-border p-3 hover:border-[hsl(var(--gold))]/60 hover:bg-secondary/60 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1">
                  <s.Icon className="h-3.5 w-3.5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
                  <span className="text-sm font-semibold">{s.label}</span>
                  <ArrowRight className="h-3 w-3 ml-auto opacity-0 group-hover:opacity-60 transition-opacity" />
                </div>
                <p className="text-xs text-muted-foreground leading-snug">{s.desc}</p>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mt-5">
            <p className="text-xs text-muted-foreground">
              Every studio keeps its own history — nothing gets mixed up.
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={dismiss}
              className="text-xs text-muted-foreground hover:text-foreground"
              data-testid="welcome-modal-dismiss"
            >
              I'll poke around myself
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
