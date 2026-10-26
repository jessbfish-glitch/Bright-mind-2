/**
 * BeautySummaryPage — "My Beauty Summary" (Face Analysis → Summary).
 *
 * The non-chat, highly-visual answer to "what did this app actually find
 * about me, and what should I DO about it?" Pulls from the same cached
 * Makeup & Color guide as MakeupGuidePage (no extra AI calls needed if
 * already built), and surfaces:
 *   - Top 3 makeup focuses + Top 3 hair focuses (quick-scan priority cards)
 *   - A practical, plain-language translation of the most styling-relevant
 *     measured ratios ("what does this score mean I should actually do?")
 *   - A generic face diagram with tappable pins showing WHERE to apply
 *     product/contour/liner — never a real photo, purely illustrative.
 *   - 3 generic hairstyle ideas suited to their coloring/features.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Sparkles, Loader2, RefreshCw, ScanFace, ArrowRight, Target, Wind,
  Palette, Gauge,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import FaceDiagram from '@/components/FaceDiagram';
import PhotoMakeupDiagram from '@/components/PhotoMakeupDiagram';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { FaceAnalysisAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';
import ToneReferenceChip from '@/components/ToneReferenceChip';
import { bucketHairTextureReference } from '@/data/faceReferenceImages';
import { SubjectChat } from '@/components/SubjectChat';

function FocusCard({ text, index, icon: Icon }) {
  return (
    <div
      className="rounded-xl border p-3 flex items-start gap-2.5"
      style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
      data-testid={`beauty-summary-focus-${index}`}
    >
      <div
        className="h-7 w-7 rounded-full flex items-center justify-center shrink-0"
        style={{ background: 'var(--studio-accent)22', color: 'var(--studio-accent)' }}
      >
        <Icon className="h-3.5 w-3.5" />
      </div>
      <p className="text-sm leading-snug">{text}</p>
    </div>
  );
}

function RatioRow({ item, index }) {
  return (
    <div className="border-b last:border-0 pb-3 last:pb-0" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid={`beauty-summary-ratio-${index}`}>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {(item.zone || item.test) && (
          <p className="text-xs font-medium text-muted-foreground">
            {item.zone}{item.zone && item.test ? ' \u00b7 ' : ''}{item.test}
          </p>
        )}
      </div>
      {item.score !== null && item.score !== undefined && (
        <div className="flex items-center gap-2 mt-1">
          <Progress value={item.score} className="h-1.5 flex-1" />
          <span className="text-[11px] tabular-nums text-muted-foreground w-8 text-right">{item.score}</span>
        </div>
      )}
      {item.meaning && (
        <p className="text-sm mt-1.5 text-muted-foreground"><span className="font-medium text-foreground">What this means:</span> {item.meaning}</p>
      )}
      <p className="text-sm mt-1"><span className="font-medium">In practice:</span> {item.tip}</p>
    </div>
  );
}

export default function BeautySummaryPage() {
  // phase: 'loading' | 'no-report' | 'build' | 'ready'
  const [phase, setPhase] = useState('loading');
  const [guide, setGuide] = useState(null);
  const [guideUpdatedAt, setGuideUpdatedAt] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [frontPhoto, setFrontPhoto] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await FaceAnalysisAPI.get();
        if (!data?.summary) { setPhase('no-report'); return; }
        setFrontPhoto(data.front_photo || null);
        if (data.makeup_guide) {
          setGuide(data.makeup_guide);
          setGuideUpdatedAt(data.makeup_guide_updated_at || null);
          setPhase('ready');
        } else {
          setPhase('build');
        }
      } catch (err) {
        logSwallowed('BeautySummaryPage: load profile', err);
        setPhase('no-report');
      }
    })();
  }, []);

  const buildGuide = async () => {
    setGenerating(true);
    try {
      const { data } = await FaceAnalysisAPI.makeupGuide();
      setGuide(data.makeup_guide);
      setGuideUpdatedAt(data.makeup_guide_updated_at || null);
      setPhase('ready');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not build your summary \u2014 try again.');
    } finally {
      setGenerating(false);
    }
  };

  const removeStoredPhoto = async () => {
    try {
      await FaceAnalysisAPI.removePhoto();
      setFrontPhoto(null);
      toast.success('Your stored photo was removed');
    } catch {
      toast.error('Could not remove the photo \u2014 try again');
    }
  };

  const photoMarkers = guide?.photo_markers;
  const hasPhotoDiagram = frontPhoto && photoMarkers?.length > 0;
  const hasDiagramMarkers = guide?.diagram_markers && Object.values(guide.diagram_markers).some(Boolean);

  const subjectContext = guide ? [
    guide.top_makeup_focuses?.length ? `Top makeup focuses: ${guide.top_makeup_focuses.join('; ')}` : null,
    guide.top_hair_focuses?.length ? `Top hair focuses: ${guide.top_hair_focuses.join('; ')}` : null,
    guide.practical_ratios?.length
      ? `Ratios: ${guide.practical_ratios.map((r) => `${r.zone || r.test || ''} — ${r.meaning || r.tip || ''}`).join('; ')}`
      : null,
    guide.hairstyle_examples?.length
      ? `Hairstyle ideas: ${guide.hairstyle_examples.map((h) => h.name).join(', ')}`
      : null,
  ].filter(Boolean).join('\n') : '';

  return (
    <ThemedStudioShell slug="faceanalysis/makeup" backTo="/studio/faceanalysis" backLabel="Face Analysis" testId="beauty-summary-page">
      <div className="max-w-3xl mx-auto space-y-4 pt-2" data-testid="beauty-summary-content">

        {phase === 'loading' && (
          <div className="flex items-center justify-center py-24 text-muted-foreground" data-testid="beauty-summary-loading">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
          </div>
        )}

        {phase === 'no-report' && (
          <Card data-testid="beauty-summary-no-report">
            <CardContent className="py-12 text-center space-y-3">
              <ScanFace className="h-8 w-8 mx-auto" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm font-medium">Run your Deep Report first</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                Your Beauty Summary is built from your Deep Report's findings.
              </p>
              <Button asChild style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="beauty-summary-run-report-cta">
                <Link to="/studio/faceanalysis">Run my Deep Report <ArrowRight className="h-4 w-4 ml-1.5" /></Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {phase === 'build' && (
          <Card data-testid="beauty-summary-build-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" style={{ color: 'var(--studio-accent)' }} /> Build your Beauty Summary
              </CardTitle>
              <CardDescription>
                We'll translate your Deep Report into top focuses, practical ratio tips, and a visual action guide.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={buildGuide}
                disabled={generating}
                className="w-full h-11 gap-2"
                style={{ background: 'var(--studio-accent)', color: '#fff' }}
                data-testid="beauty-summary-build-button"
              >
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Build my summary
              </Button>
            </CardContent>
          </Card>
        )}

        {generating && phase !== 'ready' && (
          <div className="space-y-3" data-testid="beauty-summary-generating-skeleton">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        )}

        {phase === 'ready' && guide && (
          <div className="space-y-4" data-testid="beauty-summary-results">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h1 className="font-display text-xl font-semibold">My Beauty Summary</h1>
                <p className="text-xs text-muted-foreground">What this app found about you — and what to do with it.</p>
              </div>
              <Button
                onClick={buildGuide}
                disabled={generating}
                size="sm"
                variant="outline"
                className="gap-1.5"
                data-testid="beauty-summary-regenerate-button"
              >
                {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Regenerate
              </Button>
            </div>
            {guideUpdatedAt && (
              <p className="text-[11px] text-muted-foreground -mt-2">Saved {new Date(guideUpdatedAt).toLocaleString()}</p>
            )}

            {/* Top focuses */}
            {(guide.top_makeup_focuses?.length > 0 || guide.top_hair_focuses?.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {guide.top_makeup_focuses?.length > 0 && (
                  <Card data-testid="beauty-summary-makeup-focuses-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Palette className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Top 3 makeup focuses
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {guide.top_makeup_focuses.map((f, i) => (
                        <FocusCard key={`makeup-focus-${i}-${f.slice(0, 24)}`} text={f} index={i} icon={Sparkles} />
                      ))}
                    </CardContent>
                  </Card>
                )}
                {guide.top_hair_focuses?.length > 0 && (
                  <Card data-testid="beauty-summary-hair-focuses-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Wind className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Top 3 hair focuses
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {guide.top_hair_focuses.map((f, i) => (
                        <FocusCard key={`hair-focus-${i}-${f.slice(0, 24)}`} text={f} index={i} icon={Wind} />
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Real-time actionable diagram */}
            {hasPhotoDiagram ? (
              <Card data-testid="beauty-summary-photo-diagram-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Target className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Where to apply — on your photo
                  </CardTitle>
                  <CardDescription>Tap a pin for exactly where to apply it on your own face.</CardDescription>
                </CardHeader>
                <CardContent>
                  <PhotoMakeupDiagram photoDataUri={frontPhoto} markers={photoMarkers} accent="var(--studio-accent)" />
                  <button
                    type="button"
                    onClick={removeStoredPhoto}
                    className="text-[11px] text-muted-foreground underline underline-offset-2 mt-2 block mx-auto hover:opacity-80"
                    data-testid="beauty-summary-photo-remove-btn"
                  >
                    Remove my stored photo
                  </button>
                </CardContent>
              </Card>
            ) : hasDiagramMarkers && (
              <Card data-testid="beauty-summary-diagram-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Target className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Where to apply — actionable example
                  </CardTitle>
                  <CardDescription>Tap a pin on this generic face diagram for a placement tip. (Illustrative only — not your photo.)</CardDescription>
                </CardHeader>
                <CardContent>
                  <FaceDiagram markers={guide.diagram_markers} accent="var(--studio-accent)" />
                </CardContent>
              </Card>
            )}

            {/* Practical ratio explainers */}
            {guide.practical_ratios?.length > 0 && (
              <Card data-testid="beauty-summary-ratios-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Gauge className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Your ratios, in plain English
                  </CardTitle>
                  <CardDescription>What each measurement actually means for what you do day to day.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {guide.practical_ratios.map((r, i) => (
                    <RatioRow key={`ratio-${i}-${r.zone || r.test || ''}`} item={r} index={i} />
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Hairstyle examples */}
            {guide.hairstyle_examples?.length > 0 && (
              <Card data-testid="beauty-summary-hairstyles-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Wind className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Hairstyle ideas for you
                  </CardTitle>
                  <CardDescription>Generic style concepts — not real people, just the shapes/techniques that suit you. Texture photos are generic stock images, for illustration only.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {guide.hairstyle_examples.map((h, i) => {
                    const ref = bucketHairTextureReference(`${h.name} ${h.description}`);
                    return (
                      <div key={`hairstyle-${i}-${h.name || ''}`} className="rounded-xl border p-3 space-y-2" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid={`beauty-summary-hairstyle-${i}`}>
                        {ref && <ToneReferenceChip reference={{ ...ref, caption: `${ref.label}-texture example` }} testId={`beauty-summary-hairstyle-ref-${i}`} />}
                        <p className="text-sm font-medium">{h.name}</p>
                        <p className="text-xs text-muted-foreground">{h.description}</p>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="gap-2" data-testid="beauty-summary-makeup-guide-link">
                <Link to="/studio/faceanalysis/makeup">
                  <Palette className="h-4 w-4" /> Full Color Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
      {phase === 'ready' && guide && subjectContext && (
        <SubjectChat
          subjectType="beauty_summary"
          subjectLabel="your Beauty Summary"
          subjectContext={subjectContext}
          storageKey="beauty-summary"
          accent="var(--studio-accent)"
          testId="beauty-summary-subject-chat"
        />
      )}
    </ThemedStudioShell>
  );
}
