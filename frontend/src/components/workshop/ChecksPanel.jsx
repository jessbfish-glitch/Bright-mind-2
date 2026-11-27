import { useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle2, Loader2, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkshopAPI, runWorkshopJob } from '@/lib/api';
import { friendlyError } from '@/lib/friendlyError';

const WALLS = [['back', 'Back'], ['left', 'Left'], ['right', 'Right']];

// Geometry checker results: problems (pieces shown red), which sides touch a wall, and an AI fix button.
export function ChecksPanel({ build, onBuildChange, onSelectPart, focused, onFocusProblem, readOnly, locked }) {
  const [busy, setBusy] = useState('');
  const problems = build.checks?.problems || [];
  const walls = build.walls || [];

  const toggleWall = async (w) => {
    const next = walls.includes(w) ? walls.filter((x) => x !== w) : [...walls, w];
    setBusy('walls');
    try {
      const { data } = await WorkshopAPI.setWalls(build.id, next);
      onBuildChange(data);
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't update the walls."));
    } finally { setBusy(''); }
  };

  const fix = async () => {
    setBusy('Checking geometry\u2026');
    try {
      const data = await runWorkshopJob(WorkshopAPI.fix(build.id), setBusy);
      onBuildChange(data);
      const left = data.checks?.problems?.length || 0;
      toast[left ? 'warning' : 'success'](left ? `${left} problem${left === 1 ? '' : 's'} still need a look.` : 'All geometry problems fixed.');
    } catch (e) {
      toast.error(friendlyError(e, e.message));
    } finally { setBusy(''); }
  };

  return (
    <div className="rounded-xl border border-border p-3 space-y-2" data-testid="workshop-checks-panel">
      <div className="flex items-center gap-2">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Checks</p>
        {problems.length ? (
          <span className="flex items-center gap-1 text-xs text-red-500" data-testid="workshop-checks-count"><AlertTriangle className="h-3.5 w-3.5" /> {problems.length} problem{problems.length === 1 ? '' : 's'}</span>
        ) : (
          <span className="flex items-center gap-1 text-xs text-emerald-500" data-testid="workshop-checks-count"><CheckCircle2 className="h-3.5 w-3.5" /> No geometry problems</span>
        )}
        {build.checks?.fix_rounds > 0 && <span className="text-[11px] text-muted-foreground">AI fix rounds: {build.checks.fix_rounds}</span>}
      </div>
      {problems.length > 0 && (
        <p className="text-[11px] text-muted-foreground">Tap a problem to show only its pieces in red; tap again to show all.</p>
      )}
      {problems.length > 0 && (
        <ul className="space-y-1 max-h-44 overflow-y-auto" data-testid="workshop-problem-list">
          {problems.map((p, i) => (
            <li key={i}>
              <button type="button" aria-pressed={focused === i} onClick={() => { onFocusProblem(focused === i ? null : i); if (p.parts[0]) onSelectPart(p.parts[0]); }} className={`w-full text-left text-sm rounded-md px-2 py-1 text-foreground ${focused === i ? 'bg-red-500/25 ring-1 ring-red-500' : 'bg-red-500/10 hover:bg-red-500/15'}`} data-testid={`workshop-problem-${i}`}>
                <span className="text-[10px] uppercase tracking-wide text-red-500 mr-1.5">{p.code.replace(/_/g, ' ')}</span>{p.message}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-muted-foreground">Against a wall:</span>
        {WALLS.map(([k, label]) => (
          <button key={k} type="button" disabled={readOnly || locked || !!busy} onClick={() => toggleWall(k)} aria-pressed={walls.includes(k)}
            className={`rounded-full border px-2.5 py-1 transition-colors ${walls.includes(k) ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-accent'}`}
            data-testid={`workshop-wall-${k}`}>{label}</button>
        ))}
        {!readOnly && problems.length > 0 && (
          <Button size="sm" onClick={fix} disabled={!!busy || locked} className="ml-auto h-8 gap-1.5 rounded-full" data-testid="workshop-fix-btn">
            {busy && busy !== 'walls' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
            {busy && busy !== 'walls' ? busy : 'Fix with AI'}
          </Button>
        )}
      </div>
    </div>
  );
}
