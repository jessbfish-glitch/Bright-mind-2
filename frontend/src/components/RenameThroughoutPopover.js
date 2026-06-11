import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Replace, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ConvAPI } from '@/lib/api';

/* Floating popover anchored to a click position. Lets the user replace the
   selected text in EVERY message of the current conversation. */
export default function RenameThroughoutPopover({
  open, anchor, find: initialFind, conversationId, onClose, onApplied,
}) {
  const [find, setFind] = useState(initialFind || '');
  const [replace, setReplace] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFind(initialFind || '');
      setReplace('');
      setBusy(false);
    }
  }, [open, initialFind]);

  if (!open) return null;
  const top = (anchor?.y ?? 0) + 12;
  const left = Math.max(12, Math.min((anchor?.x ?? 0) - 160, (typeof window !== 'undefined' ? window.innerWidth - 340 : 0)));

  const apply = async () => {
    if (!find.trim()) { toast.error('Nothing to find'); return; }
    if (!conversationId) return;
    setBusy(true);
    try {
      const { data } = await ConvAPI.replace(conversationId, find, replace, caseSensitive);
      if (data?.updated > 0) {
        toast.success(`Renamed in ${data.updated} message${data.updated === 1 ? '' : 's'}`);
        onApplied && onApplied();
      } else {
        toast.info('Nothing matched');
      }
      onClose && onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Rename failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed z-50 w-[320px] rounded-2xl border border-border bg-popover shadow-xl p-4"
      style={{ top, left }}
      data-testid="rename-throughout-popover"
      role="dialog"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Replace className="h-4 w-4 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
          <span>Rename throughout</span>
        </div>
        <button onClick={onClose} aria-label="Close" data-testid="rename-throughout-close"
                className="h-6 w-6 inline-flex items-center justify-center rounded text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground mb-3">Updates every message in this conversation.</p>
      <div className="space-y-2">
        <div>
          <Label className="text-xs">Find</Label>
          <Input value={find} onChange={(e) => setFind(e.target.value)} autoFocus
                 data-testid="rename-throughout-find" />
        </div>
        <div>
          <Label className="text-xs">Replace with</Label>
          <Input value={replace} onChange={(e) => setReplace(e.target.value)}
                 placeholder="…"
                 data-testid="rename-throughout-replace" />
        </div>
        <div className="flex items-center justify-between py-1">
          <Label htmlFor="rt-case" className="text-xs cursor-pointer">Case sensitive</Label>
          <Switch id="rt-case" checked={caseSensitive} onCheckedChange={setCaseSensitive}
                  data-testid="rename-throughout-case" />
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button size="sm" onClick={apply} disabled={busy || !find.trim()}
                className="bm-gold-shimmer-bg text-black"
                data-testid="rename-throughout-apply">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Replace all'}
        </Button>
      </div>
    </div>
  );
}
