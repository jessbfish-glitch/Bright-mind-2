/**
 * PatternsPage — "Patterns" in Settings: recurring thought/emotional/
 * decision/relationship patterns the AI has noticed across every studio.
 * This exists so the "name it directly, don't sugarcoat it" persona (see
 * backend/llm_common.py GROWTH_PERSONA_DIRECTIVE) stays fully transparent —
 * you can always see exactly what's being tracked.
 *
 * Deliberately READ-ONLY: there is no delete/archive/edit action here. The
 * only thing that ever moves a pattern to "improving" is the AI itself
 * noticing real, evidenced change across actual conversations — never a
 * button the user presses. Letting someone erase or hide an observed
 * pattern would let them quietly rewrite their own story back to the AI,
 * which defeats the entire point of having an honest memory in the first
 * place. Growth starts with seeing the real pattern, not editing it away.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { PatternsAPI } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft, Brain, Sparkles, TrendingUp, Lock,
  BrainCircuit, HeartPulse, Scale, Users, AlertTriangle,
} from 'lucide-react';

const CATEGORY_META = {
  thought_pattern:      { label: 'Thinking pattern',           icon: BrainCircuit },
  emotional_pattern:    { label: 'Emotional pattern',          icon: HeartPulse },
  decision_pattern:     { label: 'Decision pattern',           icon: Scale },
  relational_pattern:   { label: 'Relationship pattern',       icon: Users },
  cognitive_distortion: { label: 'Thinking trap',               icon: AlertTriangle },
};

function PatternRow({ p }) {
  const meta = CATEGORY_META[p.category] || { label: p.category, icon: Brain };
  const Icon = meta.icon;
  const improving = p.status === 'improving';
  return (
    <Card
      className="p-3.5 flex items-start gap-3"
      style={improving ? { borderColor: 'hsl(var(--pop-teal) / 0.4)' } : undefined}
      data-testid={`pattern-item-${p.id}`}
    >
      <div
        className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
        style={{
          background: improving ? 'hsl(var(--pop-teal) / 0.12)' : 'hsl(var(--gold) / 0.12)',
          color: improving ? 'hsl(var(--pop-teal))' : 'hsl(var(--gold-dark))',
        }}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{meta.label}</span>
          {p.related_person && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-secondary-foreground">
              re: {p.related_person}
            </span>
          )}
          {improving && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5" style={{ background: 'hsl(var(--pop-teal) / 0.15)', color: 'hsl(var(--pop-teal))' }} data-testid={`pattern-improving-badge-${p.id}`}>
              <TrendingUp className="h-2.5 w-2.5" /> The AI has noticed real progress here
            </span>
          )}
          {p.evidence_count > 1 && !improving && (
            <span className="text-[10px] text-muted-foreground">seen {p.evidence_count}x</span>
          )}
          {p.defensive_trigger && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5" style={{ background: 'hsl(0 65% 55% / 0.12)', color: 'hsl(0 65% 55%)' }} data-testid={`pattern-defensive-badge-${p.id}`}>
              <AlertTriangle className="h-2.5 w-2.5" /> Sensitive topic
            </span>
          )}
          {(p.emotion_tags || []).map((tag) => (
            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-secondary-foreground">
              {tag}
            </span>
          ))}
        </div>
        <p className="text-sm" data-testid={`pattern-content-${p.id}`}>{p.content}</p>
        {p.suggested_approach && (
          <p className="text-xs text-muted-foreground mt-1 italic" data-testid={`pattern-approach-${p.id}`}>
            How to open this: {p.suggested_approach}
          </p>
        )}
      </div>
    </Card>
  );
}

export default function PatternsPage({ embedded = false }) {
  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    PatternsAPI.list()
      .then(({ data }) => setItems(data.patterns || []))
      .catch(() => toast.error('Could not load your patterns'))
      .finally(() => setLoading(false));
  }, []);

  const active = useMemo(() => (items || []).filter((p) => p.status !== 'archived' && p.status !== 'improving'), [items]);
  const improving = useMemo(() => (items || []).filter((p) => p.status === 'improving'), [items]);
  // Legacy-only: no new pattern can become 'archived' anymore, this only
  // renders if any exist from before this page became read-only.
  const archived = useMemo(() => (items || []).filter((p) => p.status === 'archived'), [items]);

  const inner = (
    <>
        {!embedded && (
          <>
            <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6" data-testid="patterns-back-link">
              <ArrowLeft className="h-3 w-3" /> Back to studios
            </Link>

            <div className="flex items-center gap-2 mb-1">
              <Brain className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
              <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Settings</span>
            </div>
            <h1 className="font-display text-3xl font-semibold mb-1">Patterns</h1>
            <p className="text-sm text-muted-foreground mb-3 max-w-lg">
              Recurring patterns it's noticed across how you think, decide, and relate to others —
              named directly so you can actually see and shift them, not to judge you.
            </p>
            <p className="text-xs text-muted-foreground mb-6 max-w-lg flex items-start gap-1.5" data-testid="patterns-readonly-note">
              <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              This list is read-only on purpose — you can't edit or delete a pattern here. Real growth
              shows up on its own once the AI actually sees it in how you talk and decide, not by
              removing the note.
            </p>
          </>
        )}

        {loading && (
          <div className="space-y-3" data-testid="patterns-loading">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
          </div>
        )}

        {!loading && active.length === 0 && improving.length === 0 && (
          <Card className="p-8 text-center mb-8" data-testid="patterns-empty-state">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm font-medium">Nothing noticed yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              As you talk things through anywhere in the app, real recurring patterns will show up here.
            </p>
          </Card>
        )}

        {!loading && improving.length > 0 && (
          <div className="space-y-2 mb-6" data-testid="patterns-improving-list">
            <h2 className="text-xs uppercase tracking-wider mb-2" style={{ color: 'hsl(var(--pop-teal))' }}>Improving</h2>
            {improving.map((p) => <PatternRow key={p.id} p={p} />)}
          </div>
        )}

        {!loading && active.length > 0 && (
          <div className="space-y-2 mb-8" data-testid="patterns-active-list">
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Active</h2>
            {active.map((p) => <PatternRow key={p.id} p={p} />)}
          </div>
        )}

        {!loading && archived.length > 0 && (
          <div data-testid="patterns-archived-list">
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">From before this list was read-only</h2>
            <div className="space-y-2">
              {archived.slice(0, 20).map((p) => (
                <Card key={p.id} className="p-3 flex items-center justify-between gap-3 opacity-60" data-testid={`pattern-archived-${p.id}`}>
                  <p className="text-sm flex-1">{p.content}</p>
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
      <div className="max-w-2xl mx-auto px-5 py-8" data-testid="patterns-page">
        {inner}
      </div>
    </div>
  );
}
