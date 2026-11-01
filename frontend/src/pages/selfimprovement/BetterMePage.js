/**
 * BetterMePage — "How to be a better {role}". User picks a preset role or
 * types a custom one; each generated guide is cached server-side per role.
 */
import { useEffect, useState } from 'react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { badgeVariants } from '@/components/ui/badge';
import { Loader2, Wrench, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Markdown } from '@/components/Markdown';
import { QuickShareButton } from '@/components/QuickShareButton';
import { SelfImprovementAPI } from '@/lib/api';
import { BETTER_ROLE_PRESETS } from '@/lib/selfimprovement-data';
import { SavedPlanTools } from '@/components/SavedPlanTools';
import { SubjectChat } from '@/components/SubjectChat';
import { WhyThisButton } from './SelfImprovementReportCard';

export default function BetterMePage() {
  const [role, setRole] = useState('');
  const [customRole, setCustomRole] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    SelfImprovementAPI.betterHistory().then(({ data }) => setHistory(data.items || [])).catch(() => {});
  }, []);

  const generate = async (roleLabel, force = false) => {
    const r = (roleLabel || '').trim();
    if (!r) { toast.error('Pick or type a role first'); return; }
    setRole(r);
    setReport(null);
    setLoading(true);
    try {
      const { data } = await SelfImprovementAPI.better(r, force);
      setReport(data);
      setHistory((prev) => {
        const rest = prev.filter((h) => (h.role || '').toLowerCase() !== r.toLowerCase());
        return [{ role: r, generated_at: data.generated_at }, ...rest];
      });
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not generate guide');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedStudioShell slug="selfimprovement/better" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-better">
      <Card className="mt-4" data-testid="si-better-picker">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <Wrench className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
            How to be a better…
          </CardTitle>
          <CardDescription>Pick a role — get a guide grounded in your own patterns.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {BETTER_ROLE_PRESETS.map((p) => (
              <Button
                key={p.key}
                size="sm"
                variant={role.toLowerCase() === p.label.toLowerCase() ? 'default' : 'outline'}
                onClick={() => generate(p.label)}
                disabled={loading}
                data-testid={`si-better-role-${p.key}`}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <label htmlFor="si-better-custom-input" className="sr-only">Or type any role — big sibling, roommate, coach</label>
            <Input
              id="si-better-custom-input"
              placeholder="Or type any role — big sibling, roommate, coach…"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') generate(customRole); }}
              disabled={loading}
              data-testid="si-better-custom-input"
            />
            <Button
              onClick={() => generate(customRole)}
              disabled={loading || !customRole.trim()}
              aria-label="Generate role guide"
              data-testid="si-better-custom-submit"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            </Button>
          </div>
          {history.length > 0 && (
            <div className="pt-2 border-t border-border">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Previously generated</div>
              <div className="flex flex-wrap gap-1.5">
                {history.map((h) => (
                  <button
                    key={h.role}
                    type="button"
                    className={`${badgeVariants({ variant: 'outline' })} cursor-pointer hover:opacity-80`}
                    onClick={() => !loading && generate(h.role)}
                    disabled={loading}
                    aria-label={`Regenerate role guide for ${h.role}`}
                    data-testid={`si-better-history-${h.role.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {h.role}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {(loading || report) && (
        <Card className="mt-4 magical-card" data-testid="si-better-report">
          <CardHeader>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <CardTitle className="font-display text-lg">
                {role ? `Better ${role}` : 'Your guide'}
              </CardTitle>
              {report && (
                <div className="flex items-center gap-1.5">
                  <QuickShareButton title={role ? `Better ${role}` : 'Better Me'} content={report.content} source="si_better" testId="si-better-share" />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generate(role, true)}
                    disabled={loading}
                    data-testid="si-better-regenerate"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Regenerate
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {loading && !report && (
              <div className="py-10 text-center text-muted-foreground" data-testid="si-better-loading">
                <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin" style={{ color: 'var(--studio-accent)' }} />
                <p className="text-sm">Building your guide…</p>
              </div>
            )}
            {report && (
              <div data-testid="si-better-content">
                <Markdown content={report.content} />
                <div className="flex items-center gap-2 mt-4 flex-wrap">
                  {report.generated_at && (
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                      Generated {new Date(report.generated_at).toLocaleString()}
                    </p>
                  )}
                  <WhyThisButton sources={report.sources} testId="si-better" />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {report && (
        <>
          <SavedPlanTools
            content={report.content}
            source="si_better"
            label={`Save this ${role ? `better ${role}` : 'guide'}`}
            titlePrefix={role ? `Better ${role}` : 'Better guide'}
            testId="si-better-save"
          />
          <SubjectChat
            subjectType="selfimprovement_report"
            subjectLabel={role ? `being a better ${role}` : 'this guide'}
            subjectContext={report.content}
            storageKey={`si-better-${role || 'default'}`}
            testId="si-better-subject-chat"
          />
        </>
      )}
    </ThemedStudioShell>
  );
}
