import { useState, useEffect } from 'react';
import { Wand2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { SongwritingAPI } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * SongwritingTransformBar
 * Appears above the composer when mode === 'songwriting'. Lets the user
 * apply a one-click transform to the previous turn (modernize / shorten /
 * different era / different genre / etc.). The chosen transform is sent
 * alongside the next text turn.
 *
 * Props:
 *  - value: current transformation_id (or null)
 *  - onChange: (id|null) => void
 *  - disabled?: boolean
 */
export default function SongwritingTransformBar({ value, onChange, disabled = false }) {
  const [opts, setOpts] = useState(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    SongwritingAPI.options()
      .then(({ data }) => { if (alive) setOpts(data); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const xforms = opts?.transformations || [];
  const active = xforms.find((x) => x.id === value);

  return (
    <div
      className="mx-auto max-w-3xl px-4 pb-2"
      data-testid="songwriting-transform-bar"
    >
      <div className="flex items-center flex-wrap gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 text-muted-foreground mr-1">
          <Wand2 className="h-3 w-3" />
          <span className="font-medium">Transform:</span>
        </span>

        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled || !opts}
              data-testid="songwriting-transform-pick"
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                active
                  ? 'bg-[hsl(var(--pop-red))] text-white border-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/90'
                  : 'bg-background text-foreground border-border hover:bg-muted'
              )}
            >
              {active ? active.label : 'Pick a transform…'}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72 p-1" align="start">
            <div className="max-h-72 overflow-y-auto">
              {xforms.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => { onChange(x.id); setPopoverOpen(false); }}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-md hover:bg-muted text-sm transition-colors',
                    value === x.id && 'bg-[hsl(var(--pop-red))]/10'
                  )}
                  data-testid={`songwriting-transform-option-${x.id}`}
                >
                  <div className="font-medium leading-tight">{x.label}</div>
                  <div className="text-[11px] text-muted-foreground leading-snug mt-0.5 line-clamp-2">
                    {x.prompt}
                  </div>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {active && (
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            data-testid="songwriting-transform-clear"
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Clear transform"
          >
            <X className="h-3 w-3" /> clear
          </button>
        )}
      </div>
      {active && (
        <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
          {active.prompt}
        </p>
      )}
    </div>
  );
}
