/**
 * GoalsPage — "Goals" in Settings: a visual, card-based gallery of every
 * goal/aspiration the AI has picked up on across every studio (Goal-
 * Oriented Memory), plus anything added manually. Each card compiles the
 * goal itself, the obstacles currently in the way, and a short progress
 * timeline — so the user can see, at a glance, what they're working
 * toward and how far they've gotten, without digging through old chats.
 * Deliberately a card gallery (not a chat thread) per the product's move
 * away from chat-box UI for saved/structured content.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { GoalsAPI } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft, Target, Sparkles, CheckCircle2, XCircle, Trash2, Plus,
  TrendingUp, AlertTriangle, RotateCcw, Trophy, Loader2,
} from 'lucide-react';

function timeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const days = Math.floor(diffMs / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 60) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function GoalCard({ g, onAddProgress, onStatus, onDelete, busy }) {
  const [noteInput, setNoteInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const notes = g.progress_notes || [];
  const obstacles = g.obstacles || [];

  const submitNote = async () => {
    const note = noteInput.trim();
    if (!note) return;
    setSubmitting(true);
    try {
      await onAddProgress(g.id, note);
      setNoteInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="p-4 flex flex-col gap-3" data-testid={`goal-card-${g.id}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            {g.related_person && (
              <Badge variant="secondary" className="text-[10px]" data-testid={`goal-related-person-${g.id}`}>
                re: {g.related_person}
              </Badge>
            )}
            {g.evidence_count > 1 && (
              <span className="text-[10px] text-muted-foreground">seen {g.evidence_count}x</span>
            )}
          </div>
          <h3 className="font-display text-base font-semibold leading-snug" data-testid={`goal-title-${g.id}`}>
            {g.title}
          </h3>
          {g.description && (
            <p className="text-xs text-muted-foreground mt-0.5" data-testid={`goal-description-${g.id}`}>
              {g.description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onStatus(g.id, 'achieved')}
            disabled={busy === g.id}
            className="p-1.5 rounded-md text-muted-foreground hover:text-[hsl(var(--pop-teal))] hover:bg-[hsl(var(--pop-teal))]/10 disabled:opacity-50"
            title="Mark achieved" aria-label="Mark achieved"
            data-testid={`goal-achieve-btn-${g.id}`}
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => onStatus(g.id, 'abandoned')}
            disabled={busy === g.id}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-50"
            title="No longer pursuing this" aria-label="Abandon"
            data-testid={`goal-abandon-btn-${g.id}`}
          >
            <XCircle className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(g.id)}
            disabled={busy === g.id}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-50"
            title="Delete" aria-label="Delete"
            data-testid={`goal-delete-btn-${g.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {obstacles.length > 0 && (
        <div className="flex items-start gap-1.5 flex-wrap" data-testid={`goal-obstacles-${g.id}`}>
          <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] shrink-0 mt-0.5" />
          {obstacles.map((o, i) => (
            <span
              key={i}
              className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground"
              data-testid={`goal-obstacle-${g.id}-${i}`}
            >
              {o}
            </span>
          ))}
        </div>
      )}

      {notes.length > 0 && (
        <div className="space-y-1.5 border-l-2 pl-3" style={{ borderColor: 'hsl(var(--pop-teal) / 0.35)' }} data-testid={`goal-progress-list-${g.id}`}>
          {notes.slice(-3).reverse().map((n, i) => (
            <div key={i} className="text-xs" data-testid={`goal-progress-note-${g.id}-${i}`}>
              <span className="text-muted-foreground mr-1.5">{timeAgo(n.date)}</span>
              <span>{n.note}</span>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 mt-auto pt-1">
        <Input
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') submitNote(); }}
          placeholder="Log a progress update…"
          className="h-8 text-xs"
          data-testid={`goal-progress-input-${g.id}`}
        />
        <Button
          size="sm" variant="outline" className="h-8 shrink-0 gap-1 text-xs"
          onClick={submitNote} disabled={submitting || !noteInput.trim()}
          data-testid={`goal-progress-submit-${g.id}`}
        >
          {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <TrendingUp className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </Card>
  );
}

export default function GoalsPage({ embedded = false }) {
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [newTitle, setNewTitle] = useState('');
  const [adding, setAdding] = useState(false);

  const load = () => {
    setLoading(true);
    GoalsAPI.list()
      .then(({ data }) => setItems(data.goals || []))
      .catch(() => toast.error('Could not load your goals'))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const addGoal = async () => {
    const title = newTitle.trim();
    if (!title) return;
    setAdding(true);
    try {
      const { data } = await GoalsAPI.add(title);
      setItems((prev) => [data, ...(prev || [])]);
      setNewTitle('');
      toast.success('Goal added');
    } catch {
      toast.error('Could not add that goal');
    } finally {
      setAdding(false);
    }
  };

  const addProgress = async (id, note) => {
    try {
      await GoalsAPI.addProgress(id, note);
      setItems((prev) => prev.map((g) => (g.id === id
        ? { ...g, progress_notes: [...(g.progress_notes || []), { date: new Date().toISOString(), note }], evidence_count: (g.evidence_count || 1) + 1 }
        : g)));
      toast.success('Progress logged');
    } catch {
      toast.error('Could not log that progress');
    }
  };

  const setStatus = async (id, status) => {
    setBusy(id);
    try {
      await GoalsAPI.setStatus(id, status);
      setItems((prev) => prev.map((g) => (g.id === id ? { ...g, status } : g)));
      toast.success(status === 'achieved' ? "That's a real win — nice work" : status === 'abandoned' ? 'Noted — no longer tracking this' : 'Updated');
    } catch {
      toast.error('Could not update that');
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id) => {
    setBusy(id);
    try {
      await GoalsAPI.remove(id);
      setItems((prev) => prev.filter((g) => g.id !== id));
      toast.success('Removed');
    } catch {
      toast.error('Could not delete that');
    } finally {
      setBusy(null);
    }
  };

  const active = useMemo(() => (items || []).filter((g) => g.status === 'active'), [items]);
  const achieved = useMemo(() => (items || []).filter((g) => g.status === 'achieved'), [items]);
  const abandoned = useMemo(() => (items || []).filter((g) => g.status === 'abandoned'), [items]);

  const inner = (
    <>
        {!embedded && (
          <>
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6" data-testid="goals-back-link">
              <ArrowLeft className="h-3 w-3" /> Back to studios
            </Link>

            <div className="flex items-center gap-2 mb-1">
              <Target className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
              <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Settings</span>
            </div>
            <h1 className="font-display text-3xl font-semibold mb-1">Goals</h1>
            <p className="text-sm text-muted-foreground mb-6 max-w-xl">
              Everything you've said you're working toward, compiled from every conversation across the app —
              with what's getting in the way and the real progress you've made. Log an update anytime, or add
              a goal yourself.
            </p>
          </>
        )}

        <div className="flex items-center gap-2 mb-8 max-w-md">
          <Input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addGoal(); }}
            placeholder="Add a goal you're working toward…"
            className="h-9 text-sm"
            data-testid="goals-new-title-input"
          />
          <Button
            variant="outline" className="h-9 shrink-0 gap-1.5"
            onClick={addGoal} disabled={adding || !newTitle.trim()}
            data-testid="goals-add-button"
          >
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
          </Button>
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="goals-loading">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)}
          </div>
        )}

        {!loading && active.length === 0 && (
          <Card className="p-8 text-center mb-8" data-testid="goals-empty-state">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm font-medium">No goals tracked yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              As you talk about things you're working toward anywhere in the app, they'll show up here —
              or add one above.
            </p>
          </Card>
        )}

        {!loading && active.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10" data-testid="goals-active-grid">
            {active.map((g) => (
              <GoalCard key={g.id} g={g} onAddProgress={addProgress} onStatus={setStatus} onDelete={remove} busy={busy} />
            ))}
          </div>
        )}

        {!loading && achieved.length > 0 && (
          <div className="mb-10" data-testid="goals-achieved-list">
            <h2 className="text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5" style={{ color: 'hsl(var(--pop-teal))' }}>
              <Trophy className="h-3.5 w-3.5" /> Achieved
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {achieved.map((g) => (
                <Card key={g.id} className="p-3.5 flex items-center justify-between gap-3" data-testid={`goal-achieved-${g.id}`}>
                  <div className="min-w-0">
                    <p className="text-sm font-medium" data-testid={`goal-achieved-title-${g.id}`}>{g.title}</p>
                    {g.related_person && <p className="text-[11px] text-muted-foreground">re: {g.related_person}</p>}
                  </div>
                  <button
                    onClick={() => remove(g.id)}
                    disabled={busy === g.id}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-50 shrink-0"
                    aria-label="Delete" data-testid={`goal-achieved-delete-${g.id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </Card>
              ))}
            </div>
          </div>
        )}

        {!loading && abandoned.length > 0 && (
          <div data-testid="goals-abandoned-list">
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">No longer pursuing</h2>
            <div className="space-y-2">
              {abandoned.slice(0, 20).map((g) => (
                <Card key={g.id} className="p-3 flex items-center justify-between gap-3 opacity-60" data-testid={`goal-abandoned-${g.id}`}>
                  <p className="text-sm flex-1">{g.title}</p>
                  <button
                    onClick={() => setStatus(g.id, 'active')}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label="Restore" data-testid={`goal-restore-btn-${g.id}`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </Card>
              ))}
            </div>
          </div>
        )}
    </>
  );

  if (embedded) return inner;
  return (
    <div className="min-h-screen bg-background text-foreground bm-hero-glow">
      <div className="max-w-4xl mx-auto px-5 py-8" data-testid="goals-page">
        {inner}
      </div>
    </div>
  );
}
