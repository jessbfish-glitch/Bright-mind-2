import { useMemo, useState } from 'react';
import { Lightbulb, ChevronRight, ChevronDown } from 'lucide-react';

/* Row of clickable follow-up suggestions shown below an assistant message.
   - Shows up to MAX (default 20) suggestions.
   - Collapses to the first INITIAL (default 8) with a "Show all (N)" toggle.
   - Click → fills the composer with the suggestion text (does NOT auto-send). */
const INITIAL = 8;
const MAX = 20;

export default function SuggestionChips({ suggestions = [], mode, onPick }) {
  const all = useMemo(() => suggestions.filter(Boolean).slice(0, MAX), [suggestions]);
  const [expanded, setExpanded] = useState(false);
  if (!all.length) return null;
  const visible = expanded ? all : all.slice(0, INITIAL);
  const hasMore = all.length > INITIAL;

  // Mode-aware accent for the chip ring (tight palette only)
  const accentClass = {
    chat:        'border-2 border-[hsl(var(--gold))]/40 hover:bg-[hsl(var(--gold))]/12 hover:border-[hsl(var(--gold))] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]',
    journal:     'border-2 border-[hsl(var(--pop-lime))]/40 hover:bg-[hsl(var(--pop-lime))]/12 hover:border-[hsl(var(--pop-lime))] text-[hsl(var(--pop-lime))]',
    vision:      'border-2 border-[hsl(var(--pop-lime))]/40 hover:bg-[hsl(var(--pop-lime))]/12 hover:border-[hsl(var(--pop-lime))] text-[hsl(var(--pop-lime))]',
    story:       'border-2 border-[hsl(var(--pop-red))]/40 hover:bg-[hsl(var(--pop-red))]/12 hover:border-[hsl(var(--pop-red))] text-[hsl(var(--pop-red))]',
    ad:          'border-2 border-[hsl(var(--pop-red))]/40 hover:bg-[hsl(var(--pop-red))]/12 hover:border-[hsl(var(--pop-red))] text-[hsl(var(--pop-red))]',
    music_video: 'border-2 border-[hsl(var(--pop-red))]/40 hover:bg-[hsl(var(--pop-red))]/12 hover:border-[hsl(var(--pop-red))] text-[hsl(var(--pop-red))]',
    analyze:     'border-2 border-[hsl(var(--pop-teal))]/40 hover:bg-[hsl(var(--pop-teal))]/12 hover:border-[hsl(var(--pop-teal))] text-[hsl(var(--pop-teal))]',
    pdf:         'border-2 border-[hsl(var(--pop-teal))]/40 hover:bg-[hsl(var(--pop-teal))]/12 hover:border-[hsl(var(--pop-teal))] text-[hsl(var(--pop-teal))]',
    image:       'border-2 border-[hsl(var(--gold-bright))]/40 hover:bg-[hsl(var(--gold-bright))]/12 hover:border-[hsl(var(--gold-bright))] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]',
  }[mode] || 'border-2 border-border hover:bg-secondary text-foreground';

  return (
    <div className="mt-3 -ml-1 sm:ml-0" data-testid="suggestion-chips">
      <div className="flex items-center justify-between gap-2 mb-2 text-[11px] tracking-[0.18em] uppercase text-muted-foreground px-1 font-semibold">
        <div className="inline-flex items-center gap-1.5">
          <Lightbulb className="h-3 w-3" />
          <span>What now?</span>
          <span className="inline-flex items-center justify-center rounded-full bg-secondary px-1.5 text-foreground text-[10px] font-bold border border-border">
            {all.length}
          </span>
        </div>
        {hasMore && (
          <button
            type="button"
            onClick={() => setExpanded((x) => !x)}
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground tracking-normal normal-case font-medium"
            data-testid="suggestions-toggle-expand"
          >
            {expanded ? 'Show fewer' : `Show all (${all.length})`}
            <ChevronDown className={`h-3 w-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((s, i) => (
          <button
            key={`${i}-${s.slice(0, 12)}`}
            type="button"
            onClick={() => onPick && onPick(s)}
            className={`group inline-flex items-center gap-1.5 max-w-full text-left rounded-2xl bg-card px-3 py-2 text-xs leading-snug transition-colors font-medium ${accentClass}`}
            data-testid="suggestion-chip"
          >
            <span className="whitespace-normal break-words flex-1">{s}</span>
            <ChevronRight className="h-3 w-3 opacity-50 group-hover:opacity-100 shrink-0 mt-0.5" />
          </button>
        ))}
      </div>
    </div>
  );
}
