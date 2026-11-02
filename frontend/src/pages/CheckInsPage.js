/**
 * CheckInsPage — "Check-ins" in Settings: a visible list of things the AI
 * noticed are worth following up on later (an upcoming event, a pending
 * outcome, a goal mid-progress). It may bring these up naturally in any
 * studio's conversation when relevant; this page is where the user can see
 * everything open, mark things done, dismiss them, or reopen resolved ones.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckinsAPI } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, CalendarCheck, Check, X, Sparkles, RotateCcw } from 'lucide-react';

export default function CheckInsPage({ embedded = false }) {
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    CheckinsAPI.list()
      .then(({ data }) => setItems(data.checkins || []))
      .catch(() => toast.error('Could not load your check-ins'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    setBusyId(id);
    try {
      await CheckinsAPI.setStatus(id, status);
      setItems((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      toast.success(status === 'done' ? 'Marked as done' : status === 'dismissed' ? 'Dismissed' : 'Reopened');
    } catch {
      toast.error('Could not update that');
    } finally {
      setBusyId(null);
    }
  };

  const open = (items || []).filter((c) => c.status === 'open');
  const resolved = (items || []).filter((c) => c.status !== 'open');

  const inner = (
    <>
        {!embedded && (
          <>
            <Link
              to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6"
              data-testid="checkins-back-link"
            >
              <ArrowLeft className="h-3 w-3" /> Back to studios
            </Link>

            <div className="flex items-center gap-2 mb-1">
              <CalendarCheck className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
              <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Settings</span>
            </div>
            <h1 className="font-display text-3xl font-semibold mb-1">Check-ins</h1>
            <p className="text-sm text-muted-foreground mb-6 max-w-lg">
              Things it noticed are worth following up on — an upcoming event, a goal in progress, something
              left unresolved. It may bring these up naturally in conversation when relevant; manage them here
              anytime.
            </p>
          </>
        )}

        {loading && (
          <div className="space-y-3" data-testid="checkins-loading">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        )}

        {!loading && open.length === 0 && (
          <Card className="p-8 text-center mb-8" data-testid="checkins-empty-state">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm font-medium">Nothing open right now</p>
            <p className="text-xs text-muted-foreground mt-1">
              As you talk about upcoming things or ongoing goals anywhere in the app, they'll show up here.
            </p>
          </Card>
        )}

        {!loading && open.length > 0 && (
          <div className="space-y-2 mb-8" data-testid="checkins-open-list">
            {open.map((c) => (
              <Card key={c.id} className="p-3.5 flex items-start justify-between gap-3" data-testid={`checkin-item-${c.id}`}>
                <p className="text-sm flex-1" data-testid={`checkin-content-${c.id}`}>{c.content}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm" variant="outline" className="h-7 gap-1 text-xs"
                    onClick={() => setStatus(c.id, 'done')} disabled={busyId === c.id}
                    data-testid={`checkin-done-btn-${c.id}`}
                  >
                    <Check className="h-3.5 w-3.5" /> Done
                  </Button>
                  <button
                    onClick={() => setStatus(c.id, 'dismissed')}
                    disabled={busyId === c.id}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-50"
                    aria-label="Dismiss" data-testid={`checkin-dismiss-btn-${c.id}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {!loading && resolved.length > 0 && (
          <div data-testid="checkins-resolved-list">
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Resolved</h2>
            <div className="space-y-2">
              {resolved.slice(0, 20).map((c) => (
                <Card key={c.id} className="p-3 flex items-center justify-between gap-3 opacity-60" data-testid={`checkin-resolved-${c.id}`}>
                  <p className="text-sm flex-1 line-through">{c.content}</p>
                  <button
                    onClick={() => setStatus(c.id, 'open')}
                    className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                    aria-label="Reopen" data-testid={`checkin-reopen-btn-${c.id}`}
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
      <div className="max-w-2xl mx-auto px-5 py-8" data-testid="checkins-page">
        {inner}
      </div>
    </div>
  );
}
