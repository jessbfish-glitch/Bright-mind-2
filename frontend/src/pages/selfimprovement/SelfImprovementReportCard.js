/**
 * SelfImprovementReportCard — shared report shell used by Overview and Red
 * Flags pages. Handles the three states every generated report needs:
 * loading, "not enough data yet", and rendered markdown + regenerate.
 */
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Markdown } from '@/components/Markdown';
import { QuickShareButton } from '@/components/QuickShareButton';

export function SelfImprovementReportCard({
  icon: Icon,
  title,
  description,
  fetchFn,
  testId,
  regenerateLabel = 'Regenerate',
  loadingLabel = 'Taking stock of everything you\u2019ve shared\u2026',
  onReport,           // optional: (report) => void — fires whenever a fresh report loads
  headerExtra,        // optional: ReactNode rendered above the card content (e.g. a notice banner)
  footerExtra,        // optional: ReactNode rendered below the rendered markdown (e.g. action plan tools)
}) {
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(false);

  const load = async (force = false) => {
    if (force) setRegenerating(true); else setLoading(true);
    setError(false);
    try {
      const { data } = await fetchFn(force);
      setReport(data);
      onReport?.(data);
    } catch (e) {
      setError(true);
      toast.error(e?.response?.data?.detail || 'Could not load — try again');
    } finally {
      setLoading(false);
      setRegenerating(false);
    }
  };

  // fetchFn is a stable prop from the parent page (module-level API call);
  // this effect intentionally runs once on mount.
  useEffect(() => { load(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {headerExtra}
      <Card className="mt-4 magical-card" data-testid={testId}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2 font-display text-xl">
              <Icon className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
              {title}
            </CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {report && !report.insufficient_data && (
            <div className="flex items-center gap-1.5">
              <QuickShareButton title={title} content={report.content} source={testId} testId={`${testId}-share`} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => load(true)}
                disabled={regenerating}
                data-testid={`${testId}-regenerate`}
              >
                {regenerating ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5 mr-1.5" />}
                {regenerateLabel}
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {loading && (
          <div className="py-10 text-center text-muted-foreground" data-testid={`${testId}-loading`}>
            <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin" style={{ color: 'var(--studio-accent)' }} />
            <p className="text-sm">{loadingLabel}</p>
          </div>
        )}
        {!loading && error && (
          <div className="py-10 text-center text-muted-foreground" data-testid={`${testId}-error`}>
            <p className="text-sm mb-3">Something went wrong generating this.</p>
            <Button size="sm" variant="outline" onClick={() => load(false)} data-testid={`${testId}-retry`}>Try again</Button>
          </div>
        )}
        {!loading && !error && report?.insufficient_data && (
          <div className="py-10 text-center text-muted-foreground" data-testid={`${testId}-insufficient`}>
            <Sparkles className="h-7 w-7 mx-auto mb-2" style={{ color: 'var(--studio-accent)' }} />
            <p className="text-sm">
              You've shared {report.message_count} message{report.message_count === 1 ? '' : 's'} so far —
              need at least {report.min_messages_needed} for an honest read.
            </p>
            <p className="text-xs mt-2">Go chat, journal, or use any studio a bit more, then come back here.</p>
          </div>
        )}
        {!loading && !error && report && !report.insufficient_data && (
          <div data-testid={`${testId}-content`}>
            <Markdown content={report.content} />
            {report.generated_at && (
              <p className="text-[11px] text-muted-foreground mt-4 uppercase tracking-wider">
                Generated {new Date(report.generated_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </CardContent>
      </Card>
      {!loading && !error && report && !report.insufficient_data && footerExtra}
    </>
  );
}

export default SelfImprovementReportCard;
