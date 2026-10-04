/**
 * FaceInsightsPage (Skin Studio) — "Face Insights": pulls the user's saved
 * Face Analysis Deep Report and surfaces just the Skin + Color Palette
 * findings here, with quick links into the full report and the Makeup &
 * Color Workspace. Read-only — the report itself is owned by Face Analysis.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScanFace, Palette, ArrowRight, Loader2 } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FaceAnalysisAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

function ZoneBlock({ title, tests }) {
  if (!tests || tests.length === 0) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      {tests.map((t, i) => (
        <div key={i} className="text-sm" data-testid={`face-insight-${title.toLowerCase().replace(/\s+/g, '-')}-${i}`}>
          <span className="font-medium">{t.name}:</span>{' '}
          <span className="text-muted-foreground">{t.finding}</span>
        </div>
      ))}
    </div>
  );
}

export default function FaceInsightsPage() {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await FaceAnalysisAPI.get();
        if (data?.summary) setReport(data);
      } catch (err) { logSwallowed('FaceInsightsPage: load', err); }
      finally { setLoading(false); }
    })();
  }, []);

  const zone = (key) => report?.zones?.find((z) => z.key === key);

  return (
    <ThemedStudioShell slug="skinstudio/results" backTo="/studio/skinstudio" backLabel="Skin Studio" testId="skin-face-insights-page">
      {loading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground" data-testid="skin-face-insights-loading">
          <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
        </div>
      )}

      {!loading && !report && (
        <Card className="mt-4" data-testid="skin-face-insights-empty">
          <CardContent className="py-12 text-center space-y-3">
            <ScanFace className="h-8 w-8 mx-auto" style={{ color: 'var(--studio-accent)' }} />
            <p className="text-sm font-medium">No Deep Report yet</p>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Run a Face Analysis Deep Report to see your skin and color findings linked right here.
            </p>
            <Button asChild style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="skin-face-insights-run-cta">
              <Link to="/studio/faceanalysis">Run my Deep Report <ArrowRight className="h-4 w-4 ml-1.5" /></Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && report && (
        <div className="mt-4 space-y-4">
          <Card data-testid="skin-face-insights-summary-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base"><ScanFace className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Your Deep Report</CardTitle>
              <CardDescription>
                {report.updated_at ? `Saved ${new Date(report.updated_at).toLocaleDateString()}` : null}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm leading-relaxed" data-testid="skin-face-insights-summary">{report.summary}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button asChild size="sm" variant="outline" data-testid="skin-face-insights-view-full">
                  <Link to="/studio/faceanalysis">View full report</Link>
                </Button>
                <Button asChild size="sm" style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="skin-face-insights-makeup-cta">
                  <Link to="/studio/faceanalysis/makeup"><Palette className="h-3.5 w-3.5 mr-1.5" /> Open Makeup & Color Workspace</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {(zone('skin') || zone('color_palette')) && (
            <Card data-testid="skin-face-insights-zones-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Skin & color findings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ZoneBlock title="Skin" tests={zone('skin')?.tests} />
                <ZoneBlock title="Color Palette" tests={zone('color_palette')?.tests} />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </ThemedStudioShell>
  );
}
