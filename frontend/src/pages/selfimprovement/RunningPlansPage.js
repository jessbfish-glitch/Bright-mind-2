/**
 * RunningPlansPage ("My Plans") — the ADHD-friendly running log of every
 * plan saved anywhere in Self Improvement (Overview, Red Flags, Career,
 * Better Me, Don't Sugarcoat). Deliberately NOT styled like a themed studio
 * room: a full-width command bar up top (filters + counts), one prominent
 * "Do this next" focus card, and a flat, scannable list below — low visual
 * noise, one clear next step at a time.
 *
 * Data model: reuses the existing /api/selfimprovement/action-plans
 * collection (now with `status` + `due_date`) — the exact same saved plans
 * that already show up in Personal Library, so there's one source of truth.
 */
import { useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft, CheckCircle2, Circle, CalendarClock, AlertTriangle, Trash2,
  RotateCcw, Sparkles, ListChecks, ChevronDown, ChevronUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Markdown } from '@/components/Markdown';
import { Skeleton } from '@/components/ui/skeleton';
import { SelfImprovementAPI } from '@/lib/api';

const SOURCE_LABEL = {
  si_overview: 'Overview', si_redflags: 'Red Flags', si_career: 'Career Paths',
  si_better: 'Better Me', no_sugarcoat: "Don't Sugarcoat It",
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function effectiveStatus(plan) {
  if (plan.status === 'done' || plan.status === 'rescheduled') return plan.status;
  if (plan.due_date && plan.due_date < todayStr()) return 'missed';
  return 'open';
}

const STATUS_META = {
  open:        { label: 'Open',        color: 'hsl(var(--gold))' },
  done:        { label: 'Done',        color: 'hsl(142, 50%, 45%)' },
  missed:      { label: 'Missed',      color: 'hsl(0, 65%, 55%)' },
  rescheduled: { label: 'Rescheduled', color: 'hsl(210, 60%, 55%)' },
};

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.open;
  return (
    <Badge
      variant="outline"
      className="text-[10px] font-medium border"
      style={{ color: meta.color, borderColor: meta.color }}
      data-testid={`plan-status-badge-${status}`}
    >
      {meta.label}
    </Badge>
  );
}

function PlanRow({ plan, onMarkDone, onMarkMissed, onReschedule, onDelete, busy }) {
  const [open, setOpen] = useState(false);
  const [reschedDate, setReschedDate] = useState(plan.due_date || '');
  const status = effectiveStatus(plan);

  return (
    <div className="rounded-xl border border-border bg-card/60" data-testid={`plan-row-${plan.id}`}>
      <div className="flex items-center gap-2 px-3 py-2.5 flex-wrap">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 flex-1 min-w-0 text-left"
          data-testid={`plan-toggle-${plan.id}`}
        >
          {open ? <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
          <span className="truncate text-sm font-medium">{plan.title}</span>
        </button>
        <span className="text-[10px] text-muted-foreground shrink-0">{SOURCE_LABEL[plan.source] || plan.source}</span>
        {plan.due_date && (
          <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1">
            <CalendarClock className="h-3 w-3" /> {plan.due_date}
          </span>
        )}
        <StatusBadge status={status} />
        <div className="flex items-center gap-1 shrink-0">
          {status !== 'done' && (
            <Button size="icon" variant="ghost" className="h-7 w-7" title="Mark done" disabled={busy}
                    onClick={() => onMarkDone(plan)} data-testid={`plan-done-${plan.id}`}>
              <CheckCircle2 className="h-3.5 w-3.5" />
            </Button>
          )}
          {status !== 'missed' && status !== 'done' && (
            <Button size="icon" variant="ghost" className="h-7 w-7" title="Mark missed" disabled={busy}
                    onClick={() => onMarkMissed(plan)} data-testid={`plan-missed-${plan.id}`}>
              <AlertTriangle className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" title="Delete" disabled={busy}
                  onClick={() => onDelete(plan)} data-testid={`plan-delete-${plan.id}`}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {open && (
        <div className="px-3 pb-3 border-t border-border/60 pt-2.5 space-y-3">
          <div className="text-sm max-h-40 overflow-y-auto"><Markdown content={plan.content} /></div>
          <div className="flex items-center gap-2 flex-wrap">
            <Input
              type="date" value={reschedDate} onChange={(e) => setReschedDate(e.target.value)}
              className="h-8 w-auto text-xs" data-testid={`plan-reschedule-date-${plan.id}`}
            />
            <Button size="sm" variant="outline" className="h-8 gap-1.5" disabled={busy || !reschedDate}
                    onClick={() => onReschedule(plan, reschedDate)} data-testid={`plan-reschedule-${plan.id}`}>
              <RotateCcw className="h-3.5 w-3.5" /> Reschedule
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RunningPlansPage() {
  const nav = useNavigate();
  const [plans, setPlans] = useState(null);
  const [filter, setFilter] = useState('today');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(() => {
    SelfImprovementAPI.listActionPlans()
      .then(({ data }) => setPlans((data.items || []).map((p) => ({ ...p, status: p.status || 'open' }))))
      .catch(() => { setPlans([]); toast.error('Could not load your plans'); });
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => {
    if (!plans) return { today: 0, upcoming: 0, missed: 0, all: 0 };
    const t = todayStr();
    let today = 0, upcoming = 0, missed = 0;
    for (const p of plans) {
      const s = effectiveStatus(p);
      if (s === 'missed') missed += 1;
      else if (s === 'open' && p.due_date === t) today += 1;
      else if (s === 'open' && p.due_date && p.due_date > t) upcoming += 1;
    }
    return { today, upcoming, missed, all: plans.length };
  }, [plans]);

  const nextUp = useMemo(() => {
    if (!plans) return null;
    const t = todayStr();
    const open = plans.filter((p) => effectiveStatus(p) === 'open' || effectiveStatus(p) === 'missed');
    if (open.length === 0) return null;
    const dated = open.filter((p) => p.due_date).sort((a, b) => a.due_date.localeCompare(b.due_date));
    const overdueOrToday = dated.filter((p) => p.due_date <= t);
    if (overdueOrToday.length > 0) return overdueOrToday[0];
    const undated = open.filter((p) => !p.due_date).sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    if (undated.length > 0) return undated[0];
    return dated[0] || null;
  }, [plans]);

  const filtered = useMemo(() => {
    if (!plans) return [];
    const t = todayStr();
    switch (filter) {
      case 'today': return plans.filter((p) => effectiveStatus(p) === 'open' && p.due_date === t);
      case 'upcoming': return plans.filter((p) => effectiveStatus(p) === 'open' && p.due_date && p.due_date > t);
      case 'missed': return plans.filter((p) => effectiveStatus(p) === 'missed');
      default: return plans;
    }
  }, [plans, filter]);

  const act = async (plan, fn) => {
    setBusyId(plan.id);
    try { await fn(); } catch { toast.error('Could not update that plan'); } finally { setBusyId(''); }
  };

  const markDone = (plan) => act(plan, async () => {
    await SelfImprovementAPI.updateActionPlan(plan.id, { status: 'done' });
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, status: 'done' } : p)));
    toast.success('Marked done — nice work');
  });
  const markMissed = (plan) => act(plan, async () => {
    await SelfImprovementAPI.updateActionPlan(plan.id, { status: 'missed' });
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, status: 'missed' } : p)));
    toast('Marked missed — that\u2019s okay, reschedule it whenever you\u2019re ready');
  });
  const reschedule = (plan, date) => act(plan, async () => {
    await SelfImprovementAPI.updateActionPlan(plan.id, { status: 'rescheduled', due_date: date });
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, status: 'rescheduled', due_date: date } : p)));
    toast.success(`Rescheduled to ${date}`);
  });
  const remove = (plan) => act(plan, async () => {
    await SelfImprovementAPI.deleteActionPlan(plan.id);
    setPlans((prev) => prev.filter((p) => p.id !== plan.id));
  });

  return (
    <div className="min-h-screen" style={{ background: '#120f0a', color: '#f7efe0' }} data-testid="my-plans-page">
      {/* Full-width command bar — deliberately not a themed studio header */}
      <div className="sticky top-0 z-30 border-b" style={{ borderColor: '#241e14', background: 'rgba(18,15,10,0.92)', backdropFilter: 'blur(10px)' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => nav('/studio/selfimprovement')} data-testid="my-plans-back-button">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2 min-w-0">
            <ListChecks className="h-4 w-4 shrink-0" style={{ color: '#caa14a' }} />
            <h1 className="font-display text-lg font-semibold truncate">My Plans</h1>
          </div>
          <span className="text-xs opacity-60 ml-auto hidden sm:inline">Every plan you've saved, tracked in one place</span>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-3">
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList className="bg-black/20" data-testid="my-plans-filter-tabs">
              <TabsTrigger value="today" data-testid="my-plans-filter-today">Today{counts.today ? ` (${counts.today})` : ''}</TabsTrigger>
              <TabsTrigger value="upcoming" data-testid="my-plans-filter-upcoming">Upcoming{counts.upcoming ? ` (${counts.upcoming})` : ''}</TabsTrigger>
              <TabsTrigger value="missed" data-testid="my-plans-filter-missed">Missed{counts.missed ? ` (${counts.missed})` : ''}</TabsTrigger>
              <TabsTrigger value="all" data-testid="my-plans-filter-all">All ({counts.all})</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* "Do this next" — ONE focus item, ADHD-friendly: no wall of tasks */}
        {plans === null ? (
          <Skeleton className="h-28 w-full rounded-2xl" />
        ) : nextUp ? (
          <div className="rounded-2xl border p-4 sm:p-5" style={{ borderColor: '#caa14a55', background: 'linear-gradient(135deg, #caa14a1a, transparent 60%)' }} data-testid="my-plans-next-up">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] mb-2" style={{ color: '#caa14a' }}>
              <Sparkles className="h-3.5 w-3.5" /> Do this next
            </div>
            <p className="font-display text-base sm:text-lg font-semibold mb-1">{nextUp.title}</p>
            <p className="text-xs opacity-60 mb-3">
              {SOURCE_LABEL[nextUp.source] || nextUp.source}{nextUp.due_date ? ` · due ${nextUp.due_date}` : ' · no date set'}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" className="gap-1.5" style={{ backgroundColor: '#caa14a', color: '#1a1408' }}
                      onClick={() => markDone(nextUp)} disabled={busyId === nextUp.id} data-testid="my-plans-next-up-done">
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark done
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => markMissed(nextUp)} disabled={busyId === nextUp.id} data-testid="my-plans-next-up-skip">
                <AlertTriangle className="h-3.5 w-3.5" /> Not today
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border p-5 text-center" style={{ borderColor: '#241e14' }} data-testid="my-plans-empty-next">
            <Circle className="h-5 w-5 mx-auto mb-2 opacity-50" />
            <p className="text-sm opacity-70">Nothing open right now — nice. Save a plan from any Self Improvement report and it'll show up here.</p>
          </div>
        )}

        {/* Flat, scannable list */}
        <div className="space-y-2" data-testid="my-plans-list">
          {plans === null && [0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
          {plans !== null && filtered.length === 0 && (
            <p className="text-sm opacity-50 text-center py-10" data-testid="my-plans-list-empty">Nothing here.</p>
          )}
          {filtered.map((p) => (
            <PlanRow
              key={p.id} plan={p} busy={busyId === p.id}
              onMarkDone={markDone} onMarkMissed={markMissed} onReschedule={reschedule} onDelete={remove}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
