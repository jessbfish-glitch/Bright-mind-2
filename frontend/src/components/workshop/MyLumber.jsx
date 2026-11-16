import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkshopAPI } from '@/lib/api';
import { friendlyError } from '@/lib/friendlyError';

// Boards the user owns (size, length in inches, how many).
export function MyLumber({ lumber, sizes, onSaved }) {
  const [rows, setRows] = useState(lumber);
  const [saving, setSaving] = useState(false);
  useEffect(() => setRows(lumber), [lumber]);
  const set = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const dirty = JSON.stringify(rows) !== JSON.stringify(lumber);

  const save = async () => {
    const items = rows.map((r) => ({ nominal: r.nominal, length: parseFloat(r.length), qty: parseInt(r.qty, 10) }))
      .filter((r) => r.length > 0 && r.qty > 0);
    setSaving(true);
    try {
      const { data } = await WorkshopAPI.saveLumber(items);
      onSaved(data.items);
      toast.success('My lumber saved.');
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't save your lumber."));
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-2" data-testid="workshop-my-lumber">
      {rows.length === 0 && <p className="text-sm text-muted-foreground">No boards yet. Add the ones you have on hand.</p>}
      {rows.map((r, i) => (
        <div key={i} className="flex items-end gap-2" data-testid={`workshop-lumber-row-${i}`}>
          <label className="flex flex-col text-[10px] text-muted-foreground">Size
            <select value={r.nominal} onChange={(e) => set(i, 'nominal', e.target.value)} className="h-9 rounded-md border border-border bg-background px-1.5 text-sm text-foreground" data-testid={`workshop-lumber-size-${i}`}>
              {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-[10px] text-muted-foreground">Length (in)
            <input type="number" min="1" step="1" inputMode="decimal" value={r.length} onChange={(e) => set(i, 'length', e.target.value)} className="w-20 h-9 rounded-md border border-border bg-background px-1.5 text-sm text-foreground" data-testid={`workshop-lumber-length-${i}`} />
          </label>
          <label className="flex flex-col text-[10px] text-muted-foreground">How many
            <input type="number" min="1" step="1" inputMode="numeric" value={r.qty} onChange={(e) => set(i, 'qty', e.target.value)} className="w-16 h-9 rounded-md border border-border bg-background px-1.5 text-sm text-foreground" data-testid={`workshop-lumber-qty-${i}`} />
          </label>
          <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label={`Remove ${r.nominal} board`} data-testid={`workshop-lumber-remove-${i}`}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      <div className="flex gap-2">
        <Button size="sm" variant="outline" className="gap-1.5 rounded-full" onClick={() => setRows((x) => [...x, { nominal: '2x4', length: 96, qty: 1 }])} data-testid="workshop-lumber-add"><Plus className="h-3.5 w-3.5" /> Add board</Button>
        <Button size="sm" className="gap-1.5 rounded-full" disabled={!dirty || saving} onClick={save} data-testid="workshop-lumber-save">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
        </Button>
      </div>
    </div>
  );
}
