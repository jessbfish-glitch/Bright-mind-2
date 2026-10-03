/**
 * FaceAnalysisHome — the Face Analysis studio. A single cohesive flow:
 *   1) Consent gate (18+, entertainment-only, not medical)
 *   2) Capture a photo (upload or live camera) — stays in the browser
 *   3) On-device face-landmark scan (face-api.js) computes geometric
 *      ratios only (symmetry, proportions, spacing) — the photo itself
 *      is NEVER sent anywhere.
 *   4) Those ratios are POSTed to the backend for a fun, lighthearted
 *      AI "Face Insights" reading (entertainment only, never medical or
 *      a beauty/attractiveness score).
 *
 * Returning users' last saved reading auto-loads (metrics + text only —
 * we never persist the photo), with a one-tap "New scan" to start fresh.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  ScanFace, Camera, Upload, ShieldCheck, Sparkles, Loader2, RefreshCw,
  AlertTriangle, X, Trash2, Info,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { QuickShareButton } from '@/components/QuickShareButton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { FaceAnalysisAPI } from '@/lib/api';
import {
  detectFace, computeFaceMetrics, drawLandmarkOverlay, loadImageEl, ensureModelsLoaded,
} from '@/lib/faceScan';

const STAT_DEFS = [
  { key: 'symmetry_score',     label: 'Symmetry',        kind: 'pct' },
  { key: 'golden_ratio_match', label: 'Golden Ratio Match', kind: 'pct' },
  { key: 'thirds_balance',     label: 'Thirds Balance',  kind: 'pct' },
];

function StatBar({ label, value, testId }) {
  return (
    <div className="rounded-xl border p-3" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid={testId}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[11px] font-medium uppercase tracking-wider" style={{ color: 'var(--studio-muted)' }}>{label}</div>
        <div className="text-sm font-semibold" style={{ color: 'var(--studio-accent)' }}>{value}%</div>
      </div>
      <div className="h-2 w-full rounded-full overflow-hidden bg-black/10 dark:bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${Math.max(2, value)}%`, background: 'var(--studio-accent)' }}
        />
      </div>
    </div>
  );
}

export default function FaceAnalysisHome() {
  // step: 'loading' | 'consent' | 'capture' | 'scanning' | 'results'
  const [step, setStep] = useState('loading');
  const [consentAge, setConsentAge] = useState(false);
  const [consentPurpose, setConsentPurpose] = useState(false);

  const [captureTab, setCaptureTab] = useState('upload');
  const [cameraOn, setCameraOn] = useState(false);
  const [imageSrc, setImageSrc] = useState(null);
  const [scanError, setScanError] = useState('');
  const [interpreting, setInterpreting] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [interpretation, setInterpretation] = useState('');
  const [savedAt, setSavedAt] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);

  // Warm the model cache early so the actual scan feels instant.
  useEffect(() => { ensureModelsLoaded().catch(() => {}); }, []);

  // Autoload the user's last saved reading (metrics + text only — never a photo).
  useEffect(() => {
    (async () => {
      try {
        const { data } = await FaceAnalysisAPI.get();
        if (data?.interpretation) {
          setMetrics(data.metrics);
          setInterpretation(data.interpretation);
          setSavedAt(data.updated_at);
          setStep('results');
          return;
        }
      } catch { /* not logged in yet / no profile — fine */ }
      setStep('consent');
    })();
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 } }, audio: false,
      });
      streamRef.current = stream;
      // Flip the flag that mounts the <video> element — the effect below
      // attaches the stream once that element actually exists in the DOM.
      setCameraOn(true);
    } catch {
      toast.error('Camera access was blocked or unavailable — try uploading a photo instead.');
    }
  };

  // Attach the live stream to the <video> element once it's mounted.
  // IMPORTANT: a `setTimeout(..., 0)` right after `setCameraOn(true)` is NOT
  // reliable here — React may not have committed/mounted the <video> yet by
  // the time that timeout macrotask fires (it's a race, not a guarantee),
  // which is exactly why the camera preview sometimes never appeared even
  // though the permission prompt succeeded. An effect keyed on `cameraOn`
  // only runs AFTER React has committed the render that mounts <video>.
  useEffect(() => {
    if (!cameraOn || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay can be blocked on some mobile browsers until a user
        // gesture; the Capture button click itself counts as one, so this
        // is just a safety net — surface nothing scary to the user here.
      });
    }
  }, [cameraOn]);

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) { toast.error('Camera not ready yet — wait a second and try again.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setImageSrc(dataUrl);
    setStep('scanning');
  };

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result);
      setStep('scanning');
    };
    reader.readAsDataURL(file);
  };

  const resetToCapture = () => {
    setScanError('');
    setImageSrc(null);
    setMetrics(null);
    setInterpretation('');
    setStep('capture');
  };

  // ── The actual scan pipeline: runs whenever we land on 'scanning' with an image.
  useEffect(() => {
    if (step !== 'scanning' || !imageSrc) return;
    let cancelled = false;
    (async () => {
      try {
        const img = await loadImageEl(imageSrc);
        const detection = await detectFace(img);
        if (cancelled) return;
        if (!detection) {
          setScanError('No face detected — try a clear, front-facing, well-lit photo.');
          setStep('capture');
          return;
        }
        const computed = computeFaceMetrics(detection.landmarks);
        setMetrics(computed);

        // Draw the on-device overlay for the user to see (never uploaded).
        requestAnimationFrame(() => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          drawLandmarkOverlay(canvas, detection.landmarks, '#c2664e');
        });

        setInterpreting(true);
        const { data } = await FaceAnalysisAPI.interpret(computed);
        if (cancelled) return;
        setInterpretation(data.interpretation || '');
        setSavedAt(data.updated_at || null);
        setStep('results');
      } catch (e) {
        if (!cancelled) {
          setScanError(e?.response?.data?.detail || 'Something went wrong scanning that photo. Try again.');
          setStep('capture');
        }
      } finally {
        if (!cancelled) setInterpreting(false);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, imageSrc]);

  const deleteSaved = async () => {
    setDeleting(true);
    try {
      await FaceAnalysisAPI.remove();
      setMetrics(null);
      setInterpretation('');
      setSavedAt(null);
      setImageSrc(null);
      toast.success('Your saved reading was deleted');
      setStep('consent');
    } catch {
      toast.error('Could not delete — try again');
    } finally {
      setDeleting(false);
    }
  };

  const shareMarkdown = interpretation
    ? [
        '## Face Insights',
        '',
        ...STAT_DEFS.map((s) => `- **${s.label}:** ${metrics?.[s.key]}%`),
        metrics?.face_shape_estimate ? `- **Playful shape guess:** ${metrics.face_shape_estimate}` : '',
        '',
        interpretation,
      ].filter(Boolean).join('\n')
    : '';

  return (
    <ThemedStudioShell slug="faceanalysis" backTo="/" backLabel="Studios" testId="face-analysis-page">
      <div className="max-w-3xl mx-auto space-y-5 pt-2" data-testid="face-analysis-content">

        {step === 'loading' && (
          <div className="flex items-center justify-center py-24 text-muted-foreground" data-testid="face-loading">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…
          </div>
        )}

        {/* ── Consent gate ─────────────────────────────────────────── */}
        {step === 'consent' && (
          <Card data-testid="face-consent-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5" style={{ color: 'var(--studio-accent)' }} />
                Before you scan
              </CardTitle>
              <CardDescription>
                A couple of quick confirmations, then we'll get to the fun part.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs leading-relaxed flex items-start gap-2">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" style={{ color: 'var(--studio-accent)' }} />
                <span>
                  Your photo is analyzed entirely <b>in your browser</b> — it is never uploaded or stored.
                  Only a handful of anonymous proportion numbers (symmetry, spacing ratios) are sent to
                  generate your reading, which is playful and for entertainment/self-reflection only —
                  it is <b>not</b> a medical, health, or attractiveness assessment.
                </span>
              </div>
              <label className="flex items-start gap-2.5 cursor-pointer" data-testid="face-consent-age-row">
                <Checkbox checked={consentAge} onCheckedChange={setConsentAge} data-testid="face-consent-age-checkbox" className="mt-0.5" />
                <span className="text-sm">I confirm I am 18 years of age or older.</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer" data-testid="face-consent-purpose-row">
                <Checkbox checked={consentPurpose} onCheckedChange={setConsentPurpose} data-testid="face-consent-purpose-checkbox" className="mt-0.5" />
                <span className="text-sm">
                  I understand this is for fun / self-reflection only — not a medical diagnosis, health
                  claim, or attractiveness score.
                </span>
              </label>
              <Button
                onClick={() => setStep('capture')}
                disabled={!consentAge || !consentPurpose}
                className="w-full h-11 gap-2"
                style={{ background: 'var(--studio-accent)', color: '#fff' }}
                data-testid="face-consent-continue-button"
              >
                <ScanFace className="h-4 w-4" /> Continue
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ── Capture: upload or camera ────────────────────────────── */}
        {step === 'capture' && (
          <Card data-testid="face-capture-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScanFace className="h-5 w-5" style={{ color: 'var(--studio-accent)' }} />
                Scan a face
              </CardTitle>
              <CardDescription>Front-facing, well-lit, no heavy filters — one face in frame.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {scanError && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm flex items-start gap-2 text-destructive" data-testid="face-scan-error">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}
              <Tabs value={captureTab} onValueChange={(v) => { stopCamera(); setCaptureTab(v); }}>
                <TabsList className="grid grid-cols-2" data-testid="face-capture-tabs">
                  <TabsTrigger value="upload" data-testid="face-upload-tab"><Upload className="h-3.5 w-3.5 mr-1.5" /> Upload photo</TabsTrigger>
                  <TabsTrigger value="camera" data-testid="face-camera-tab"><Camera className="h-3.5 w-3.5 mr-1.5" /> Use camera</TabsTrigger>
                </TabsList>

                <TabsContent value="upload" className="mt-4">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-2xl border-2 border-dashed border-border bg-secondary/40 hover:bg-secondary/60 p-8 text-center transition-colors"
                    data-testid="face-upload-dropzone"
                  >
                    <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm font-medium">Click to choose a photo</p>
                    <p className="text-xs text-muted-foreground mt-1">JPG or PNG — stays on this device</p>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={onFileChange}
                    className="hidden"
                    data-testid="face-upload-input"
                  />
                </TabsContent>

                <TabsContent value="camera" className="mt-4 space-y-3">
                  {!cameraOn ? (
                    <Button onClick={startCamera} variant="outline" className="w-full h-11 gap-2" data-testid="face-camera-start-button">
                      <Camera className="h-4 w-4" /> Enable camera
                    </Button>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-2xl overflow-hidden border border-border bg-black">
                        <video ref={videoRef} className="w-full aspect-video object-cover" muted autoPlay playsInline data-testid="face-camera-video" />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={captureFromCamera} className="flex-1 h-11 gap-2" style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="face-camera-capture-button">
                          <ScanFace className="h-4 w-4" /> Capture
                        </Button>
                        <Button onClick={stopCamera} variant="outline" size="icon" className="h-11 w-11" data-testid="face-camera-stop-button" aria-label="Stop camera">
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* ── Scanning ──────────────────────────────────────────────── */}
        {step === 'scanning' && (
          <Card data-testid="face-scanning-card">
            <CardContent className="py-16 text-center">
              <Loader2 className="h-7 w-7 mx-auto mb-3 animate-spin" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm font-medium" data-testid="face-scanning-status">
                {interpreting ? 'Reading your proportions…' : 'Scanning your face on this device…'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">This never leaves your browser.</p>
            </CardContent>
          </Card>
        )}

        {/* ── Results ───────────────────────────────────────────────── */}
        {step === 'results' && (
          <div className="space-y-4" data-testid="face-results">
            {imageSrc && (
              <Card data-testid="face-preview-card">
                <CardContent className="p-3">
                  <canvas ref={canvasRef} className="w-full rounded-xl" data-testid="face-result-canvas" />
                  <p className="text-[11px] text-muted-foreground mt-2 text-center">
                    Scanned on this device — never uploaded.
                  </p>
                </CardContent>
              </Card>
            )}

            {metrics && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" data-testid="face-stats-grid">
                {STAT_DEFS.map((s) => (
                  <StatBar key={s.key} label={s.label} value={metrics[s.key] ?? 0} testId={`face-stat-${s.key.replace(/_/g, '-')}`} />
                ))}
              </div>
            )}
            {metrics?.face_shape_estimate && (
              <div className="text-center text-xs text-muted-foreground" data-testid="face-shape-estimate">
                Playful shape guess: <span className="font-semibold" style={{ color: 'var(--studio-accent)' }}>{metrics.face_shape_estimate}</span> (just for fun, not scientific)
              </div>
            )}

            <Card data-testid="face-interpretation-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Your Face Insights
                </CardTitle>
                <QuickShareButton title="My Face Insights" content={shareMarkdown} source="face_analysis" testId="face-share" />
              </CardHeader>
              <CardContent>
                <div className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="face-interpretation-text">
                  {interpretation}
                </div>
                {savedAt && (
                  <p className="text-[11px] text-muted-foreground mt-3">Saved {new Date(savedAt).toLocaleString()}</p>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-2">
              <Button onClick={resetToCapture} variant="outline" className="gap-2" data-testid="face-scan-again-button">
                <RefreshCw className="h-4 w-4" /> Scan again
              </Button>
              <Button
                onClick={deleteSaved}
                disabled={deleting}
                variant="outline"
                className="gap-2 text-destructive hover:bg-destructive/10"
                data-testid="face-delete-saved-button"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Delete my saved reading
              </Button>
            </div>
          </div>
        )}
      </div>
    </ThemedStudioShell>
  );
}
