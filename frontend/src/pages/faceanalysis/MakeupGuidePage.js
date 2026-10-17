/**
 * MakeupGuidePage — "Makeup & Color Workspace" (Face Analysis → Makeup).
 *
 * Takes the user's saved Deep Report (Color Palette + Style & Grooming
 * zones) and turns it into a concrete, swatch-driven color guide: real hex
 * chips for eyeshadow/lipstick/blush, best metal tone, colors to avoid, a
 * signature look, and practical notes. Deliberately a structured dashboard,
 * not a chat — the guide is generated once and cached, with a Regenerate
 * action for a fresh read.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Palette, Sparkles, Loader2, RefreshCw, ScanFace, ArrowRight, Target,
  AlertTriangle, Gem, Ban,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { FaceAnalysisAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';
import ToneReferenceChip from '@/components/ToneReferenceChip';
import { bucketSkinReference, bucketEyeReference } from '@/data/faceReferenceImages';

const METAL_HEX = {
  gold: '#D4AF37',
  silver: '#C0C0C0',
  'rose gold': '#B76E79',
};

function metalHex(label) {
  if (!label) return null;
  const key = label.trim().toLowerCase();
  return METAL_HEX[key] || (key.includes('gold') && key.includes('rose') ? METAL_HEX['rose gold']
    : key.includes('gold') ? METAL_HEX.gold
    : key.includes('silver') ? METAL_HEX.silver
    : null);
}

function Swatch({ hex, name, muted, testId }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border pl-1.5 pr-3 py-1 ${muted ? 'opacity-70' : ''}`}
      style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
      data-testid={testId}
    >
      <span
        className="h-5 w-5 rounded-full shrink-0 border"
        style={{ background: hex || 'repeating-linear-gradient(45deg, #ccc, #ccc 3px, #fff 3px, #fff 6px)', borderColor: 'rgba(0,0,0,0.15)' }}
        aria-hidden
      />
      <span className={`text-xs font-medium ${muted ? 'line-through' : ''}`}>{name}</span>
    </div>
  );
}

function ColorRow({ title, items, testIdPrefix }) {
  if (!items || items.length === 0) return null;
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">{title}</p>
      <div className="flex flex-wrap gap-2" data-testid={`${testIdPrefix}-row`}>
        {items.map((c, i) => (
          <Swatch key={`${c.name}-${i}`} hex={c.hex} name={c.name} testId={`${testIdPrefix}-${i}`} />
        ))}
      </div>
    </div>
  );
}

export default function MakeupGuidePage() {
  // phase: 'loading' | 'no-report' | 'ready' (guide may be null -> show build CTA)
  const [phase, setPhase] = useState('loading');
  const [guide, setGuide] = useState(null);
  const [guideUpdatedAt, setGuideUpdatedAt] = useState(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await FaceAnalysisAPI.get();
        if (!data?.summary) { setPhase('no-report'); return; }
        if (data.makeup_guide) {
          setGuide(data.makeup_guide);
          setGuideUpdatedAt(data.makeup_guide_updated_at || null);
        }
        setPhase('ready');
      } catch (err) {
        logSwallowed('MakeupGuidePage: load profile', err);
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
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not build your guide — try again.');
    } finally {
      setGenerating(false);
    }
  };

  const metal = metalHex(guide?.metals?.best);

  return (
    <ThemedStudioShell slug="faceanalysis/makeup" backTo="/studio/faceanalysis" backLabel="Face Analysis" testId="makeup-guide-page">
      <div className="max-w-3xl mx-auto space-y-4 pt-2" data-testid="makeup-guide-content">

        {phase === 'loading' && (
          <div className="flex items-center justify-center py-24 text-muted-foreground" data-testid="makeup-guide-loading">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
          </div>
        )}

        {phase === 'no-report' && (
          <Card data-testid="makeup-guide-no-report">
            <CardContent className="py-12 text-center space-y-3">
              <ScanFace className="h-8 w-8 mx-auto" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm font-medium">Run your Deep Report first</p>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                The Makeup & Color Workspace is built from your Deep Report's Color Palette findings.
              </p>
              <Button asChild style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="makeup-guide-run-report-cta">
                <Link to="/studio/faceanalysis">Run my Deep Report <ArrowRight className="h-4 w-4 ml-1.5" /></Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {phase === 'ready' && !guide && (
          <Card data-testid="makeup-guide-build-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" style={{ color: 'var(--studio-accent)' }} /> Build your Makeup & Color guide
              </CardTitle>
              <CardDescription>
                We'll turn your Deep Report's color findings into real swatches, a best-metal call, and a signature look.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={buildGuide}
                disabled={generating}
                className="w-full h-11 gap-2"
                style={{ background: 'var(--studio-accent)', color: '#fff' }}
                data-testid="makeup-guide-build-button"
              >
                {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Build my guide
              </Button>
            </CardContent>
          </Card>
        )}

        {phase === 'ready' && generating && !guide && (
          <div className="space-y-3" data-testid="makeup-guide-generating-skeleton">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        )}

        {phase === 'ready' && guide && (
          <div className="space-y-4" data-testid="makeup-guide-results">
            {guide.parse_error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm flex items-start gap-2 text-destructive" data-testid="makeup-guide-parse-error">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>The guide didn't format cleanly this time. Try regenerating below.</span>
              </div>
            )}

            <Card data-testid="makeup-guide-undertone-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Palette className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Your Color Guide
                </CardTitle>
                <Button
                  onClick={buildGuide}
                  disabled={generating}
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  data-testid="makeup-guide-regenerate-button"
                >
                  {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  Regenerate
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {guide.foundation_undertone && (
                  <p className="text-sm" data-testid="makeup-guide-undertone">{guide.foundation_undertone}</p>
                )}
                {guideUpdatedAt && (
                  <p className="text-[11px] text-muted-foreground">Saved {new Date(guideUpdatedAt).toLocaleString()}</p>
                )}
                <Button asChild variant="outline" size="sm" className="gap-1.5 mt-1" data-testid="makeup-guide-summary-link">
                  <Link to="/studio/faceanalysis/summary">
                    <Target className="h-3.5 w-3.5" /> See my Beauty Summary <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {guide.color_profile && (guide.color_profile.skin || guide.color_profile.eyes || guide.color_profile.hair || guide.color_profile.eyebrows) && (
              <Card data-testid="makeup-guide-profile-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Your color profile</CardTitle>
                  <CardDescription className="text-[11px]">Reference photos are generic stock images for illustration only — not a match to your actual photo.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['skin', 'eyes', 'hair', 'eyebrows'].map((k) => {
                    const c = guide.color_profile[k];
                    if (!c) return null;
                    const ref = k === 'skin' ? bucketSkinReference(c.hex, c.name)
                      : k === 'eyes' ? bucketEyeReference(c.name, c.comparison)
                      : null;
                    return (
                      <div key={k} className="space-y-1.5" data-testid={`makeup-guide-profile-${k}`}>
                        <p className="text-[11px] uppercase tracking-wider text-muted-foreground capitalize">{k}</p>
                        <Swatch hex={c.hex} name={c.name} testId={`makeup-guide-profile-swatch-${k}`} />
                        {c.comparison && <p className="text-xs text-muted-foreground">{c.comparison}</p>}
                        {ref && <ToneReferenceChip reference={ref} testId={`makeup-guide-profile-ref-${k}`} />}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {(guide.foundation_shade_tip || guide.concealer_tip || guide.blush_bronzer_tip) && (
              <Card data-testid="makeup-guide-shade-tips-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Foundation, concealer & blush</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  {guide.foundation_shade_tip && <p data-testid="makeup-guide-foundation-tip">{guide.foundation_shade_tip}</p>}
                  {guide.concealer_tip && <p data-testid="makeup-guide-concealer-tip">{guide.concealer_tip}</p>}
                  {guide.blush_bronzer_tip && <p data-testid="makeup-guide-blush-bronzer-tip">{guide.blush_bronzer_tip}</p>}
                </CardContent>
              </Card>
            )}

            {guide.hair_color_guidance && (guide.hair_color_guidance.highlights_lowlights || guide.hair_color_guidance.easy_fashion_colors) && (
              <Card data-testid="makeup-guide-hair-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Hair color guidance</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  {guide.hair_color_guidance.highlights_lowlights && <p data-testid="makeup-guide-hair-highlights">{guide.hair_color_guidance.highlights_lowlights}</p>}
                  {guide.hair_color_guidance.easy_fashion_colors && <p data-testid="makeup-guide-hair-fashion">{guide.hair_color_guidance.easy_fashion_colors}</p>}
                </CardContent>
              </Card>
            )}

            {guide.best_colors && (
              <Card data-testid="makeup-guide-colors-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Best colors for you</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ColorRow title="Eyeshadow" items={guide.best_colors.eyeshadow} testIdPrefix="makeup-guide-eyeshadow" />
                  <ColorRow title="Lipstick" items={guide.best_colors.lipstick} testIdPrefix="makeup-guide-lipstick" />
                  <ColorRow title="Blush" items={guide.best_colors.blush} testIdPrefix="makeup-guide-blush" />
                </CardContent>
              </Card>
            )}

            {guide.metals?.best && (
              <Card data-testid="makeup-guide-metals-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Gem className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Best metal tone
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Swatch hex={metal} name={guide.metals.best} testId="makeup-guide-metal-swatch" />
                  {guide.metals.note && <p className="text-xs text-muted-foreground">{guide.metals.note}</p>}
                </CardContent>
              </Card>
            )}

            {guide.colors_to_avoid?.length > 0 && (
              <Card data-testid="makeup-guide-avoid-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Ban className="h-4 w-4 text-muted-foreground" /> Colors to avoid
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2" data-testid="makeup-guide-avoid-row">
                    {guide.colors_to_avoid.map((c, i) => (
                      <Swatch key={`${c.name}-${i}`} hex={c.hex} name={c.name} muted testId={`makeup-guide-avoid-${i}`} />
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {guide.signature_look && (
              <Card data-testid="makeup-guide-signature-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Your signature look
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed" data-testid="makeup-guide-signature-text">{guide.signature_look}</p>
                </CardContent>
              </Card>
            )}

            {guide.notes && (
              <Card data-testid="makeup-guide-notes-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Extra notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground" data-testid="makeup-guide-notes-text">{guide.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </ThemedStudioShell>
  );
}
