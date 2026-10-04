/**
 * RoutinePage (Skin Studio) — "My Routine": a simple ordered AM/PM step
 * list, cloud-synced via /api/skin/routine. Every add/remove saves
 * immediately — no separate "Save" button to remember.
 */
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Clock, Sun, Moon, Plus, X, Loader2 } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SkinAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

function StepList({ icon: Icon, label, steps, onAdd, onRemove, testPrefix, accentStyle }) {
  const [value, setValue] = useState('');
  const submit = () => {
    const v = value.trim();
    if (!v) return;
    onAdd(v);
    setValue('');
  };
  return (
    <Card data-testid={`${testPrefix}-card`}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4" style={accentStyle} /> {label}
        </CardTitle>
        <CardDescription>{steps.length} step{steps.length === 1 ? '' : 's'}, in order.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {steps.length === 0 && (
          <p className="text-sm text-muted-foreground py-2" data-testid={`${testPrefix}-empty`}>No steps yet — add your first one below.</p>
        )}
        {steps.map((s, i) => (
          <div
            key={i}
            className="flex items-center gap-2 rounded-xl border p-2.5"
            style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
            data-testid={`${testPrefix}-step-${i}`}
          >
            <span className="text-xs font-semibold w-5 text-center shrink-0 text-muted-foreground">{i + 1}</span>
            <span className="text-sm flex-1">{s}</span>
            <Button
              size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-destructive hover:bg-destructive/10"
              onClick={() => onRemove(i)}
              aria-label={`Remove step ${i + 1}`}
              data-testid={`${testPrefix}-remove-${i}`}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
        <div className="flex gap-2 pt-1">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. Cleanse with CeraVe foaming cleanser"
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
            data-testid={`${testPrefix}-input`}
          />
          <Button onClick={submit} disabled={!value.trim()} size="icon" className="shrink-0" data-testid={`${testPrefix}-add`}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function SkinRoutinePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [am, setAm] = useState([]);
  const [pm, setPm] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await SkinAPI.routine.get();
        setAm(data.routine?.am || []);
        setPm(data.routine?.pm || []);
      } catch (err) {
        logSwallowed('SkinRoutinePage: load', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persist = async (nextAm, nextPm) => {
    setSaving(true);
    try {
      await SkinAPI.routine.put({ am: nextAm, pm: nextPm });
    } catch {
      toast.error('Could not save — try again');
    } finally {
      setSaving(false);
    }
  };

  const addAm = (step) => { const next = [...am, step]; setAm(next); persist(next, pm); };
  const addPm = (step) => { const next = [...pm, step]; setPm(next); persist(am, next); };
  const removeAm = (i) => { const next = am.filter((_, idx) => idx !== i); setAm(next); persist(next, pm); };
  const removePm = (i) => { const next = pm.filter((_, idx) => idx !== i); setPm(next); persist(am, next); };

  return (
    <ThemedStudioShell slug="skinstudio/routine" backTo="/studio/skinstudio" backLabel="Skin Studio" testId="skin-routine-page">
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground" data-testid="skin-routine-save-indicator">
        <Clock className="h-3.5 w-3.5" />
        {saving ? 'Saving…' : 'Every change saves automatically'}
      </div>
      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground" data-testid="skin-routine-loading">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StepList
            icon={Sun} label="Morning" steps={am} onAdd={addAm} onRemove={removeAm}
            testPrefix="skin-routine-am" accentStyle={{ color: 'var(--studio-accent)' }}
          />
          <StepList
            icon={Moon} label="Evening" steps={pm} onAdd={addPm} onRemove={removePm}
            testPrefix="skin-routine-pm" accentStyle={{ color: 'var(--studio-accent2, var(--studio-accent))' }}
          />
        </div>
      )}
    </ThemedStudioShell>
  );
}
