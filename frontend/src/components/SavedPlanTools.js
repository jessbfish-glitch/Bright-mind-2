/**
 * SavedPlanTools — a "Save this" card for Self-Improvement report pages.
 * Generalized from the Don't-Sugarcoat room's original action-plan tool so
 * every report (Overview, Red Flags, Career Paths, Better Me, Don't
 * Sugarcoat) can save its own output to the Personal Library AND to the
 * ADHD-friendly Running Plans log (Self Improvement → My Plans).
 *
 * Saved plans persist to MongoDB via /api/selfimprovement/action-plans
 * (NOT local state) — they show up in Personal Library and in My Plans
 * immediately, and survive a page refresh / regenerated report.
 */
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Bookmark, Loader2, Trash2, ChevronDown, ChevronUp, ClipboardList } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Markdown } from '@/components/Markdown';
import { QuickShareButton } from '@/components/QuickShareButton';
import { SelfImprovementAPI } from '@/lib/api';

export function SavedPlanTools({
  content,
  source,
  label = 'Save this',
  titlePrefix = 'Saved',
  helpText = 'Save this so you can check back on it later, even after you regenerate the full read.',
  testId = 'saved-plan',
}) {
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const loadPlans = useCallback(() => {
    SelfImprovementAPI.listActionPlans()
      .then(({ data }) => setPlans((data.items || []).filter((p) => p.source === source)))
      .catch(() => setPlans([]));
  }, [source]);

  useEffect(() => { loadPlans(); }, [loadPlans]);

  const save = async () => {
    if (!content || !content.trim()) {
      toast.error("Nothing to save yet — generate the report first");
      return;
    }
    setSaving(true);
    try {
      await SelfImprovementAPI.saveActionPlan(content, `${titlePrefix} — ${new Date().toLocaleDateString()}`, source);
      toast.success('Saved — find it in My Plans or your Personal Library anytime');
      loadPlans();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save this');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    try {
      await SelfImprovementAPI.deleteActionPlan(id);
      setPlans((p) => p.filter((pl) => pl.id !== id));
    } catch {
      toast.error('Could not delete that');
    }
  };

  return (
    <Card className="mt-4 magical-card p-5" data-testid={`${testId}-card`}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
          <h3 className="font-display text-base font-semibold" style={{ color: 'var(--studio-text)' }}>{label}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <QuickShareButton title={label} content={content} source={source} testId={`${testId}-share`} />
          <Button
            size="sm" variant="outline" onClick={save} disabled={saving || !content}
            data-testid={`${testId}-save-button`}
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Bookmark className="h-3.5 w-3.5 mr-1.5" />}
            {label}
          </Button>
        </div>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--studio-muted)' }}>{helpText}</p>

      {plans === null && (
        <p className="text-xs mt-4" style={{ color: 'var(--studio-muted)' }} data-testid={`${testId}-loading`}>Loading saved items…</p>
      )}
      {plans && plans.length === 0 && (
        <p className="text-xs mt-4" style={{ color: 'var(--studio-muted)' }} data-testid={`${testId}-empty`}>Nothing saved yet.</p>
      )}
      {plans && plans.length > 0 && (
        <div className="mt-4 space-y-2" data-testid={`${testId}-list`}>
          {plans.map((p) => {
            const open = expandedId === p.id;
            return (
              <div key={p.id} className="rounded-lg border" style={{ borderColor: 'var(--studio-border)' }} data-testid={`${testId}-item-${p.id}`}>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : p.id)}
                    className="flex items-center gap-1.5 text-left text-sm flex-1 min-w-0"
                    style={{ color: 'var(--studio-text)' }}
                    data-testid={`${testId}-toggle-${p.id}`}
                  >
                    {open ? <ChevronUp className="h-3.5 w-3.5 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{p.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    className="p-1 rounded-md hover:opacity-70 shrink-0"
                    style={{ color: 'var(--studio-muted)' }}
                    aria-label="Delete saved item"
                    data-testid={`${testId}-delete-${p.id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {open && (
                  <div className="px-3 pb-3 text-sm">
                    <Markdown content={p.content} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export default SavedPlanTools;
