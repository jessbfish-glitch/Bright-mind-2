import { useState } from 'react';
import { Scissors, Replace, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Plain-code fixes for a single piece; each one opens a preview before anything is saved.
export function PieceActions({ part, units, lumberSizes, busy, onPreview }) {
  const [open, setOpen] = useState('');
  const len = Math.max(...part.size);
  const [length, setLength] = useState(String(len));
  const [nominal, setNominal] = useState(lumberSizes[0] || '');

  const btn = (key, label, Icon) => (
    <Button size="sm" variant={open === key ? 'default' : 'outline'} disabled={busy} onClick={() => (key === 'remove' ? onPreview({ action: 'remove' }, `Remove ${part.name}`) : setOpen((o) => (o === key ? '' : key)))} className="h-8 gap-1.5 rounded-full" data-testid={`workshop-action-${key}`}>
      <Icon className="h-3.5 w-3.5" /> {label}
    </Button>
  );

  return (
    <div className="space-y-2" data-testid="workshop-piece-actions">
      <div className="flex flex-wrap gap-1.5">
        {btn('shorten', 'I cut this too short', Scissors)}
        {btn('swap', 'Swap for a board I have', Replace)}
        {btn('remove', 'Remove piece', Trash2)}
      </div>
      {open === 'shorten' && (
        <div className="flex items-end gap-2">
          <label className="flex flex-col text-[10px] text-muted-foreground">Actual length ({units})
            <input type="number" min="0.1" step="0.125" inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} className="w-24 h-8 rounded-md border border-border bg-background px-1.5 text-sm text-foreground" data-testid="workshop-shorten-input" />
          </label>
          <Button size="sm" className="h-8 rounded-full" disabled={busy || !(parseFloat(length) > 0) || parseFloat(length) >= len} onClick={() => onPreview({ action: 'shorten', length: parseFloat(length) }, `${part.name} cut to ${length} ${units}`)} data-testid="workshop-shorten-preview">Show what changes</Button>
        </div>
      )}
      {open === 'swap' && (lumberSizes.length ? (
        <div className="flex items-end gap-2">
          <label className="flex flex-col text-[10px] text-muted-foreground">Board from My lumber
            <select value={nominal} onChange={(e) => setNominal(e.target.value)} className="h-8 rounded-md border border-border bg-background px-1.5 text-sm text-foreground" data-testid="workshop-swap-select">
              {lumberSizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <Button size="sm" className="h-8 rounded-full" disabled={busy || !nominal} onClick={() => onPreview({ action: 'swap', nominal }, `${part.name} swapped to a ${nominal}`)} data-testid="workshop-swap-preview">Show what changes</Button>
        </div>
      ) : <p className="text-xs text-muted-foreground" data-testid="workshop-swap-empty">Add boards to My lumber first.</p>)}
    </div>
  );
}
