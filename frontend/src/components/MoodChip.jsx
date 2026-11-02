import { Minus, Sparkles, Waves, CloudDrizzle, TriangleAlert } from 'lucide-react';
import { useMood } from '@/contexts/MoodContext';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

const ICONS = { Minus, Sparkles, Waves, CloudDrizzle, TriangleAlert };

const MOOD_COPY = {
  neutral: "Reading as even-keel right now — nothing in particular is pulling the mood.",
  joyful: "Picking up genuine warmth/excitement in this conversation, so the hub has brightened a touch.",
  calm: "This conversation has a steady, settled feel, so the hub has eased into cooler, quieter tones.",
  melancholy: "Sensing something heavier in this conversation, so the hub has softened to a gentler, more tender palette.",
  tense: "Picking up urgency or concern here, so the hub has sharpened a little to stay alert with you.",
};

/**
 * Small "Mood Chip" — always visible, shows the Living AI Hub's current
 * read on the conversation (icon + text label, never color alone per
 * design guidelines) and lets the user explain / dampen the effect.
 */
export function MoodChip({ className = '' }) {
  const { mood, meta, reducedMotion, setReducedMotion } = useMood();
  const Icon = ICONS[meta.icon] || Minus;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid="mood-indicator-chip"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] border bg-[hsl(var(--bm-surface-2))] border-[hsl(var(--bm-chat-border))] text-[hsl(var(--foreground))] shadow-sm hover:shadow-md transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-2 ${className}`}
        >
          <Icon className="h-3.5 w-3.5" style={{ color: `hsl(var(--bm-accent))` }} />
          <span data-testid="mood-indicator-label">{meta.label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 text-sm" data-testid="mood-indicator-popover">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="h-4 w-4" style={{ color: `hsl(var(--bm-accent))` }} />
          <span className="font-semibold">{meta.label}</span>
        </div>
        <p className="text-muted-foreground leading-relaxed mb-4" data-testid="mood-indicator-explanation">
          {MOOD_COPY[mood] || MOOD_COPY.neutral}
        </p>
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
          <Label htmlFor="mood-reduced-motion" className="text-xs">Reduce motion &amp; color shifts</Label>
          <Switch
            id="mood-reduced-motion"
            data-testid="mood-reduced-motion-toggle"
            checked={reducedMotion}
            onCheckedChange={setReducedMotion}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default MoodChip;
