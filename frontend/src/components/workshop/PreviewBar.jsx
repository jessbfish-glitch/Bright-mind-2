import { Check, Loader2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Shows what a piece edit would change (orange in 3D) and the checker result before saving.
export function PreviewBar({ preview, before, busy, onApply, onUndo }) {
  const now = preview.build.checks?.problems?.length || 0;
  const was = before.checks?.problems?.length || 0;
  const toBuy = preview.build.cut_plan?.to_buy?.length || 0;
  return (
    <div className="rounded-xl border-2 border-orange-400/70 bg-orange-500/10 px-3 py-2 space-y-1.5" role="status" data-testid="workshop-preview-bar">
      <p className="text-sm font-medium" data-testid="workshop-preview-label">Preview: {preview.label}</p>
      <p className="text-xs text-muted-foreground" data-testid="workshop-preview-summary">
        {preview.changed.length > 0 && <>{preview.changed.length} piece{preview.changed.length === 1 ? '' : 's'} change (orange). </>}
        {preview.removed.length > 0 && <>{preview.removed.length} piece removed (red outline). </>}
        Geometry checker: <span className={now > was ? 'text-red-500 font-medium' : now ? 'text-amber-600' : 'text-emerald-600'}>{now} problem{now === 1 ? '' : 's'}</span> (was {was}).
        {toBuy > 0 && <> {toBuy} item{toBuy === 1 ? '' : 's'} still to buy.</>}
      </p>
      {now > 0 && (
        <ul className="text-xs list-disc pl-4 max-h-24 overflow-y-auto" data-testid="workshop-preview-problems">
          {preview.build.checks.problems.slice(0, 5).map((p, i) => <li key={i}>{p.message}</li>)}
        </ul>
      )}
      <div className="flex gap-2">
        <Button size="sm" onClick={onApply} disabled={busy} className="h-8 gap-1.5 rounded-full" data-testid="workshop-preview-apply">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Apply
        </Button>
        <Button size="sm" variant="outline" onClick={onUndo} disabled={busy} className="h-8 gap-1.5 rounded-full" data-testid="workshop-preview-undo">
          <Undo2 className="h-3.5 w-3.5" /> Undo
        </Button>
      </div>
    </div>
  );
}
