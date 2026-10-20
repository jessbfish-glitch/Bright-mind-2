/**
 * RoutinePage (Skin Studio) — "My Routine": a simple ordered AM/PM step
 * list, cloud-synced via /api/skin/routine. Every add/remove saves
 * immediately — no separate "Save" button to remember.
 *
 * Also hosts the "7-Day Starter Plan" — a cached, regenerate-able LLM-built
 * day-by-day routine (Step-by-Step Routines) grounded in the user's Skin
 * Plan quiz answers + their Face Analysis skin/color findings when present.
 * Can be saved straight into Personal Library as an Action Plan.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Clock, Sun, Moon, Plus, X, Loader2, CalendarCheck, RefreshCw, BookmarkPlus, ArrowRight, Sparkles } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { SkinAPI, SelfImprovementAPI } from '@/lib/api';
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
            key={`${testPrefix}-${i}-${s}`}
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

function planToMarkdown(plan) {
  const lines = [`# ${plan.title}`, '', plan.overview || '', ''];
  for (const d of plan.days || []) {
    lines.push(`## Day ${d.day}: ${d.focus || ''}`);
    if (d.am?.length) {
      lines.push('**AM**');
      d.am.forEach((s) => lines.push(`- ${s}`));
    }
    if (d.pm?.length) {
      lines.push('**PM**');
      d.pm.forEach((s) => lines.push(`- ${s}`));
    }
    if (d.note) lines.push(`_${d.note}_`);
    lines.push('');
  }
  return lines.join('\n');
}

function DayPlanSection() {
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState(null);
  const [building, setBuilding] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await SkinAPI.dayPlan.get();
        setPlan(data.plan || null);
      } catch (err) {
        logSwallowed('DayPlanSection: load', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const build = async (force) => {
    setBuilding(true);
    setNeedsProfile(false);
    try {
      const { data } = await SkinAPI.dayPlan.build(force);
      setPlan(data.plan);
    } catch (e) {
      if (e?.response?.status === 400) {
        setNeedsProfile(true);
      } else {
        toast.error(e?.response?.data?.detail || 'Could not build your plan — try again.');
      }
    } finally {
      setBuilding(false);
    }
  };

  const saveToLibrary = async () => {
    if (!plan) return;
    setSaving(true);
    try {
      await SelfImprovementAPI.saveActionPlan(planToMarkdown(plan), plan.title, 'skin_day_plan');
      toast.success('Saved to your Personal Library');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save — try again');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="mb-4" data-testid="skin-dayplan-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarCheck className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> 7-Day Starter Plan
          </CardTitle>
          <CardDescription>A gradual, day-by-day routine built from your Skin Plan.</CardDescription>
        </div>
        {plan && (
          <Button
            size="sm" variant="outline" className="gap-1.5 shrink-0"
            onClick={() => build(true)} disabled={building}
            data-testid="skin-dayplan-regenerate"
          >
            {building ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Regenerate
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && (
          <div className="space-y-2" data-testid="skin-dayplan-loading">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
        )}

        {!loading && needsProfile && (
          <div className="rounded-xl border-2 border-dashed p-5 text-center" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid="skin-dayplan-needs-profile">
            <p className="text-sm font-medium">Complete your Skin Plan first</p>
            <p className="text-xs text-muted-foreground mt-1 mb-3">We need your skin type and concerns to build a plan that fits.</p>
            <Button asChild size="sm" style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="skin-dayplan-go-to-plan">
              <Link to="/studio/skinstudio/plan">Go to Skin Plan <ArrowRight className="h-3.5 w-3.5 ml-1.5" /></Link>
            </Button>
          </div>
        )}

        {!loading && !plan && !needsProfile && (
          <div className="rounded-xl border-2 border-dashed p-5 text-center" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid="skin-dayplan-empty">
            <p className="text-sm text-muted-foreground mb-3">Turn your skin profile into a realistic, gradual 7-day routine.</p>
            <Button onClick={() => build(false)} disabled={building} className="gap-2" style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="skin-dayplan-build">
              {building ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Build my 7-day plan
            </Button>
          </div>
        )}

        {!loading && plan && (
          <div className="space-y-3" data-testid="skin-dayplan-results">
            {plan.overview && <p className="text-sm text-muted-foreground">{plan.overview}</p>}
            <Accordion type="single" collapsible className="w-full" data-testid="skin-dayplan-accordion">
              {(plan.days || []).map((d) => (
                <AccordionItem key={d.day} value={`day-${d.day}`} data-testid={`skin-dayplan-day-${d.day}`}>
                  <AccordionTrigger className="text-sm font-medium">
                    Day {d.day} — {d.focus}
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2">
                      {d.am?.length > 0 && (
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><Sun className="h-3 w-3" /> AM</p>
                          <ul className="text-sm space-y-0.5 list-disc list-inside">
                            {d.am.map((s, i) => <li key={`${d.day}-am-${i}-${s.slice(0, 24)}`}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                      {d.pm?.length > 0 && (
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1"><Moon className="h-3 w-3" /> PM</p>
                          <ul className="text-sm space-y-0.5 list-disc list-inside">
                            {d.pm.map((s, i) => <li key={`${d.day}-pm-${i}-${s.slice(0, 24)}`}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                      {d.note && <p className="text-xs italic text-muted-foreground">{d.note}</p>}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <Button
              size="sm" variant="outline" className="gap-1.5" onClick={saveToLibrary} disabled={saving}
              data-testid="skin-dayplan-save-library"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
              Save as Action Plan
            </Button>
          </div>
        )}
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

      <div className="mt-3">
        <DayPlanSection />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground" data-testid="skin-routine-loading">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
