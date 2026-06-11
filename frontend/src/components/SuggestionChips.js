import { useMemo } from 'react';
import { Lightbulb, ChevronRight } from 'lucide-react';

/* Row of clickable follow-up suggestions shown below an assistant message.
   Click → fills the composer with the suggestion text (does NOT auto-send). */
export default function SuggestionChips({ suggestions = [], mode, onPick }) {
  const visible = useMemo(() => suggestions.filter(Boolean).slice(0, 10), [suggestions]);
  if (!visible.length) return null;

  // Mode-aware accent for the chip ring
  const accentClass = {
    chat:        'border-[hsl(var(--gold))]/35 hover:bg-[hsl(var(--gold))]/10 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]',
    journal:     'border-[hsl(var(--pop-lime))]/40 hover:bg-[hsl(var(--pop-lime))]/10 text-[hsl(var(--pop-lime))]',
    vision:      'border-[hsl(var(--pop-lime))]/40 hover:bg-[hsl(var(--pop-lime))]/10 text-[hsl(var(--pop-lime))]',
    story:       'border-[hsl(var(--pop-red))]/40 hover:bg-[hsl(var(--pop-red))]/10 text-[hsl(var(--pop-red))]',
    ad:          'border-[hsl(var(--pop-red))]/40 hover:bg-[hsl(var(--pop-red))]/10 text-[hsl(var(--pop-red))]',
    music_video: 'border-[hsl(var(--pop-red))]/40 hover:bg-[hsl(var(--pop-red))]/10 text-[hsl(var(--pop-red))]',
    analyze:     'border-[hsl(var(--pop-teal))]/40 hover:bg-[hsl(var(--pop-teal))]/10 text-[hsl(var(--pop-teal))]',
    pdf:         'border-[hsl(var(--pop-teal))]/40 hover:bg-[hsl(var(--pop-teal))]/10 text-[hsl(var(--pop-teal))]',
    image:       'border-[hsl(var(--gold-bright))]/40 hover:bg-[hsl(var(--gold-bright))]/10 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]',
  }[mode] || 'border-border hover:bg-secondary text-foreground';

  return (
    <div className="mt-3 -ml-1 sm:ml-0" data-testid="suggestion-chips">
      <div className="flex items-center gap-1.5 mb-1.5 text-[11px] tracking-[0.14em] uppercase text-muted-foreground px-1">
        <Lightbulb className="h-3 w-3" />
        <span>What now?</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((s, i) => (
          <button
            key={`${i}-${s.slice(0, 12)}`}
            type="button"
            onClick={() => onPick && onPick(s)}
            className={`group inline-flex items-center gap-1.5 max-w-full text-left rounded-full border bg-card px-3 py-1.5 text-xs leading-snug transition-colors ${accentClass}`}
            data-testid="suggestion-chip"
          >
            <span className="truncate">{s}</span>
            <ChevronRight className="h-3 w-3 opacity-50 group-hover:opacity-100 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
