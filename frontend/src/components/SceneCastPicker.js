import { useMemo } from 'react';
import { Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * SceneCastPicker
 * Lets the user limit which characters are "on stage" for the next story turn.
 * Empty selection = no scoping (default; full cast is active).
 *
 * Props
 *  - cast: [{ id, name, role }]
 *  - value: string[]  (selected character ids)
 *  - onChange: (ids: string[]) => void
 *  - disabled?: boolean
 */
export default function SceneCastPicker({ cast = [], value = [], onChange, disabled = false }) {
  const ids = useMemo(() => new Set(value || []), [value]);
  if (!cast || cast.length === 0) return null;

  const toggle = (id) => {
    if (disabled) return;
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(Array.from(next));
  };

  const clearAll = () => {
    if (disabled) return;
    onChange([]);
  };

  const limited = ids.size > 0 && ids.size < cast.length;

  return (
    <div
      className="mx-auto max-w-3xl px-4 pb-2"
      data-testid="scene-cast-picker"
    >
      <div className="flex items-center flex-wrap gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 text-muted-foreground mr-1">
          <Users className="h-3 w-3" />
          <span className="font-medium">Scene cast:</span>
        </span>
        {cast.map((c) => {
          const selected = ids.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggle(c.id)}
              disabled={disabled}
              data-testid={`scene-cast-chip-${c.id}`}
              data-selected={selected ? 'true' : 'false'}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                selected
                  ? 'bg-[hsl(var(--pop-red))] text-white border-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/90'
                  : 'bg-background text-foreground border-border hover:bg-muted'
              )}
            >
              {c.name || 'Unnamed'}
            </button>
          );
        })}
        {limited && (
          <button
            type="button"
            onClick={clearAll}
            disabled={disabled}
            data-testid="scene-cast-clear"
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Clear scope (full cast on stage)"
          >
            <X className="h-3 w-3" /> all on stage
          </button>
        )}
      </div>
      {limited && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          AI will only feature the highlighted characters this turn. Others can be mentioned but won&apos;t appear on stage.
        </p>
      )}
    </div>
  );
}
