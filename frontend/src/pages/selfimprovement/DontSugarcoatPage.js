import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { Target, AlertTriangle, Bookmark, Loader2, Trash2, ChevronDown, ChevronUp, ClipboardList } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Markdown } from '@/components/Markdown';
import { QuickShareButton } from '@/components/QuickShareButton';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';

// Pulls just the "## What you actually need to do" section out of the full
// generated markdown so it can be saved/shared on its own, separate from the
// (overwritten-on-regenerate) full report.
function extractSection(markdown, headingMatch) {
  if (!markdown) return '';
  const lines = markdown.split('\n');
  let capturing = false;
  const out = [];
  for (const line of lines) {
    const isH2 = /^##\s+/.test(line);
    if (isH2) {
      if (capturing) break;
      if (line.toLowerCase().includes(headingMatch.toLowerCase())) { capturing = true; }
      continue;
    }
    if (capturing) out.push(line);
  }
  return out.join('\n').trim();
}

function ContentNoticeBanner() {
  return (
    <Alert className="mt-4 border-none" style={{ background: 'var(--studio-surface2, rgba(255,255,255,0.04))', borderColor: 'var(--studio-border)' }} data-testid="no-sugarcoat-notice">
      <AlertTriangle className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
      <AlertTitle style={{ color: 'var(--studio-text)' }}>Blunt by design</AlertTitle>
      <AlertDescription style={{ color: 'var(--studio-muted)' }}>
        This room skips the cushioning on purpose — it names patterns plainly so you can actually act on them.
        It is <strong>not</strong> a crisis resource. If you're in danger or thinking about harming yourself,
        please stop and reach out for real help right now — call or text <strong>988</strong> (US) or your local emergency line.
      </AlertDescription>
    </Alert>
  );
}

function ActionPlanTools({ reportContent }) {
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const actionSection = extractSection(reportContent, 'what you actually need to do');

  const loadPlans = useCallback(() => {
    SelfImprovementAPI.listActionPlans().then(({ data }) => setPlans(data.items || [])).catch(() => setPlans([]));
  }, []);

  useEffect(() => { loadPlans(); }, [loadPlans]);

  const save = async () => {
    if (!actionSection) {
      toast.error("Couldn't find an action list to save — try regenerating the report");
      return;
    }
    setSaving(true);
    try {
      await SelfImprovementAPI.saveActionPlan(actionSection, `Action plan — ${new Date().toLocaleDateString()}`, 'no_sugarcoat');
      toast.success('Saved — you can revisit it below anytime');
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
    <Card className="mt-4 magical-card p-5" data-testid="no-sugarcoat-action-plan-card">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
          <h3 className="font-display text-base font-semibold" style={{ color: 'var(--studio-text)' }}>Action plan</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <QuickShareButton
            title="My action plan"
            content={actionSection || reportContent}
            source="no_sugarcoat_action_plan"
            testId="no-sugarcoat-action-plan-share"
          />
          <Button
            size="sm" variant="outline" onClick={save} disabled={saving || !actionSection}
            data-testid="no-sugarcoat-save-plan-button"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Bookmark className="h-3.5 w-3.5 mr-1.5" />}
            Save this plan
          </Button>
        </div>
      </div>
      <p className="text-xs mt-2" style={{ color: 'var(--studio-muted)' }}>
        Save just the "what you actually need to do" list so you can check back on it later, even after you regenerate the full read.
      </p>

      {plans === null && (
        <p className="text-xs mt-4" style={{ color: 'var(--studio-muted)' }} data-testid="no-sugarcoat-plans-loading">Loading saved plans…</p>
      )}
      {plans && plans.length === 0 && (
        <p className="text-xs mt-4" style={{ color: 'var(--studio-muted)' }} data-testid="no-sugarcoat-plans-empty">No saved plans yet.</p>
      )}
      {plans && plans.length > 0 && (
        <div className="mt-4 space-y-2" data-testid="no-sugarcoat-plans-list">
          {plans.map((p) => {
            const open = expandedId === p.id;
            return (
              <div key={p.id} className="rounded-lg border" style={{ borderColor: 'var(--studio-border)' }} data-testid={`action-plan-${p.id}`}>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : p.id)}
                    className="flex items-center gap-1.5 text-left text-sm flex-1 min-w-0"
                    style={{ color: 'var(--studio-text)' }}
                    data-testid={`action-plan-toggle-${p.id}`}
                  >
                    {open ? <ChevronUp className="h-3.5 w-3.5 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{p.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    className="p-1 rounded-md hover:opacity-70 shrink-0"
                    style={{ color: 'var(--studio-muted)' }}
                    aria-label="Delete saved plan"
                    data-testid={`action-plan-delete-${p.id}`}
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

export default function DontSugarcoatPage() {
  const [reportContent, setReportContent] = useState('');

  return (
    <ThemedStudioShell slug="selfimprovement/no-sugarcoat" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-no-sugarcoat">
      <SelfImprovementReportCard
        icon={Target}
        title="Don't sugarcoat it"
        description="The plain, unflattering truth about what's not working — and exactly what to do about it. No cushioning."
        fetchFn={(force) => SelfImprovementAPI.noSugarcoat(force)}
        testId="si-no-sugarcoat-report"
        loadingLabel="Reading everything you've shared, plainly…"
        headerExtra={<ContentNoticeBanner />}
        onReport={(report) => setReportContent(report?.content || '')}
        footerExtra={<ActionPlanTools reportContent={reportContent} />}
      />
    </ThemedStudioShell>
  );
}
