import { useState, useEffect, useMemo } from 'react';
import { Wand2, X, Plus, Check } from 'lucide-react';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { SongwritingAPI } from '@/lib/api';
import { cn } from '@/lib/utils';

/**
 * SongwritingTransformBar — multi-select
 *
 * Appears above the composer when mode === 'songwriting'. Lets the user
 * stack MULTIPLE one-click transforms onto the next turn (modernize +
 * shorten + swap era, all at once). Each selected transform becomes a
 * chip; clicking the "+ Transform" chip opens a popover where any number
 * of transforms can be toggled without closing.
 *
 * Props:
 *  - values: string[]  currently selected transform IDs
 *  - onChange: (ids: string[]) => void
 *  - disabled?: boolean
 *
 * Backward compat: if `value` (singular string) is passed, it's coerced
 * to a one-item array so old callers still render correctly.
 */
export default function SongwritingTransformBar({ values, value, onChange, disabled = false }) {
  const [opts, setOpts] = useState(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  // Coerce legacy `value` prop to an array so single-value callers still work.
  const active = useMemo(() => {
    if (Array.isArray(values)) return values.filter(Boolean);
    if (typeof value === 'string' && value) return [value];
    return [];
  }, [values, value]);

  useEffect(() => {
    let alive = true;
    SongwritingAPI.options()
      .then(({ data }) => { if (alive) setOpts(data); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const xforms = useMemo(() => opts?.transformations || [], [opts]);
  const byId = useMemo(
    () => Object.fromEntries(xforms.map((x) => [x.id, x])),
    [xforms],
  );
  const activeXforms = active.map((id) => byId[id]).filter(Boolean);

  const toggle = (id) => {
    if (!id) return;
    const set = new Set(active);
    if (set.has(id)) set.delete(id); else set.add(id);
    onChange(Array.from(set));
  };

  const clearAll = () => onChange([]);

  return (
    <div
      className="mx-auto max-w-3xl px-4 pb-2"
      data-testid="songwriting-transform-bar"
    >
      <div className="flex items-center flex-wrap gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 text-muted-foreground mr-1">
          <Wand2 className="h-3 w-3" />
          <span className="font-medium">
            {activeXforms.length > 1 ? 'Stacked transforms:' : 'Transform:'}
          </span>
        </span>

        {/* Selected transforms — one pill per active id */}
        {activeXforms.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => toggle(x.id)}
            disabled={disabled}
            data-testid={`songwriting-transform-active-${x.id}`}
            title={x.prompt}
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 transition-colors',
              'bg-[hsl(var(--pop-red))] text-white border-[hsl(var(--pop-red))]',
              'hover:bg-[hsl(var(--pop-red))]/85',
              'disabled:opacity-60 disabled:cursor-not-allowed',
            )}
          >
            <span className="max-w-[10rem] truncate">{x.label}</span>
            <X className="h-3 w-3 shrink-0 opacity-90" />
          </button>
        ))}

        {/* Add-transform popover (stays open — multi-select) */}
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
                'bg-background text-foreground border-dashed border-[hsl(var(--pop-red))]/60 hover:bg-[hsl(var(--pop-red))]/10',
              )}
            >
              <Plus className="h-3 w-3" />
              {activeXforms.length === 0 ? 'Pick transforms…' : 'Add another'}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-1" align="start" onOpenAutoFocus={(e) => e.preventDefault()}>
            <div className="px-2 pt-1.5 pb-1 text-[10px] uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Click any to stack — they all apply to the next turn</span>
              {activeXforms.length > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-[10px] uppercase tracking-wider hover:text-foreground"
                  data-testid="songwriting-transform-clear-all"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="max-h-72 overflow-y-auto">
              {xforms.map((x) => {
                const on = active.includes(x.id);
                return (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => toggle(x.id)}
                    aria-pressed={on}
                    className={cn(
                      'w-full text-left px-3 py-2 rounded-md text-sm transition-colors border border-transparent',
                      on
                        ? 'bg-[hsl(var(--pop-red))]/12 border-[hsl(var(--pop-red))]/40'
                        : 'hover:bg-muted',
                    )}
                    data-testid={`songwriting-transform-option-${x.id}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium leading-tight">{x.label}</div>
                        <div className="text-[11px] text-muted-foreground leading-snug mt-0.5 line-clamp-2">
                          {x.prompt}
                        </div>
                      </div>
                      {on ? (
                        <span className="shrink-0 mt-0.5 inline-flex items-center justify-center h-4 w-4 rounded-full bg-[hsl(var(--pop-red))] text-white">
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      ) : (
                        <Plus className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-40" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {activeXforms.length > 0 && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          {activeXforms.length} transform{activeXforms.length === 1 ? '' : 's'} will be applied together to the next turn.
        </p>
      )}
    </div>
  );
}
