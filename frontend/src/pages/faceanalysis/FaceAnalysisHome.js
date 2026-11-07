/**
 * FaceAnalysisHome — the Face Analysis studio: a Deep Face Report.
 *
 * Flow:
 *   1) Consent gate (18+, entertainment-only, photos analyzed once then discarded)
 *   2) Capture up to 5 angles (front required; smile/left/right/down optional)
 *      via upload or in-browser camera — generalized across "slots".
 *   3) Photos are sent ONCE to the backend, which runs a full AI vision pass
 *      against the 18-zone / 227-test catalogue and returns a structured
 *      Deep Report (summary, strengths/growth-areas, per-zone findings).
 *      The photos themselves are never persisted — only the report is saved.
 *   4) Results render as a scannable report: headline summary, highlights,
 *      then an accordion of all 18 zones with every test's finding (+ a
 *      visual score bar for "measured" tests).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ScanFace, Camera, Upload, ShieldCheck, Sparkles, Loader2, RefreshCw,
  AlertTriangle, X, Trash2, Info, CheckCircle2, TrendingUp, Images, Check,
  Palette, Droplet, Compass, ArrowRight, BookOpenCheck, Gauge, HelpCircle, Target,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { QuickShareButton } from '@/components/QuickShareButton';
import FaceDiagram from '@/components/FaceDiagram';
import PhotoMakeupDiagram from '@/components/PhotoMakeupDiagram';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { FaceAnalysisAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

const SLOTS = [
  { key: 'front', label: 'Straight-on', required: true, hint: 'Face the camera directly, relaxed expression, even light.' },
  { key: 'smile', label: 'Smiling', required: false, hint: 'A natural, full smile facing the camera.' },
  { key: 'left', label: 'Left profile', required: false, hint: 'Turn so the camera sees the left side of your face.' },
  { key: 'right', label: 'Right profile', required: false, hint: 'Turn so the camera sees the right side of your face.' },
  { key: 'down', label: 'Chin down', required: false, hint: 'Tilt your chin down slightly, eyes toward the camera.' },
];

function SlotThumb({ slot, image, onPickUpload, onOpenCamera, onClear }) {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border p-3"
      style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
      data-testid={`face-slot-row-${slot.key}`}
    >
      <div
        className="h-16 w-16 shrink-0 rounded-lg overflow-hidden border bg-secondary/40 flex items-center justify-center"
        style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
      >
        {image ? (
          <img loading="lazy" decoding="async" src={image} alt={slot.label} className="h-full w-full object-cover" data-testid={`face-slot-thumb-${slot.key}`} />
        ) : (
          <Images className="h-5 w-5 text-muted-foreground" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium truncate">{slot.label}</p>
          {slot.required ? (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{ borderColor: 'var(--studio-accent)', color: 'var(--studio-accent)' }}>required</Badge>
          ) : (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">optional</Badge>
          )}
          {image && <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--studio-accent2, var(--studio-accent))' }} />}
        </div>
        <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{slot.hint}</p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => onPickUpload(slot.key)} data-testid={`face-slot-upload-${slot.key}`} aria-label={`Upload ${slot.label} photo`}>
          <Upload className="h-3.5 w-3.5" />
        </Button>
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => onOpenCamera(slot.key)} data-testid={`face-slot-camera-${slot.key}`} aria-label={`Use camera for ${slot.label} photo`}>
          <Camera className="h-3.5 w-3.5" />
        </Button>
        {image && (
          <Button size="icon" variant="outline" className="h-9 w-9 text-destructive hover:bg-destructive/10" onClick={() => onClear(slot.key)} data-testid={`face-slot-clear-${slot.key}`} aria-label={`Remove ${slot.label} photo`}>
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

function scoreLabel(value) {
  if (value === null || value === undefined) return null;
  if (value >= 90) return 'Exceptional';
  if (value >= 75) return 'Strong';
  if (value >= 55) return 'Balanced';
  if (value >= 35) return 'Below average';
  return 'Notable gap';
}

function ScoreBar({ value }) {
  if (value === null || value === undefined) return null;
  const label = scoreLabel(value);
  return (
    <div className="flex items-center gap-2 mt-1" data-testid="face-test-score-bar">
      <Progress value={value} className="h-1.5 flex-1" />
      <span className="text-[11px] tabular-nums text-muted-foreground w-8 text-right">{value}</span>
      {label && (
        <span
          className="text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0"
          style={{ background: 'var(--studio-accent2, var(--studio-accent))22', color: 'var(--studio-accent2, var(--studio-accent))' }}
          data-testid="face-test-score-label"
        >
          {label}
        </span>
      )}
    </div>
  );
}

function testDescription(catalogueMeta, zoneKey, testName) {
  const zone = (catalogueMeta?.catalogue || []).find((z) => z.key === zoneKey);
  const test = (zone?.tests || []).find((t) => t.name === testName);
  return test?.description || null;
}

// The Beauty Summary's practical_ratios are zone-level styling call-outs (not
// exact catalogue test names — the AI picks ~6 of the most styling-relevant
// measured findings and paraphrases them), so matching is done at the ZONE
// level rather than per individual test. Each zone key maps to the loose
// keyword(s) the AI tends to use for that zone's label.
const ZONE_KEYWORDS = {
  eyebrows: ['brow'],
  eyes: ['eye'], // also covers "Under-Eye"
  nose: ['nose'],
  lips: ['lip'],
  cheeks: ['cheek'],
  jaw: ['jaw'],
  chin: ['chin'],
  hair: ['hair'],
  general: ['general'],
};

/** Finds the (at most one) practical, plain-language "what to DO" tip
 * generated for this zone, if the Beauty Summary has been built. Only a
 * handful of styling-relevant zones get one of these — every test still has
 * its own AI-written finding text, this just adds an actionable layer for
 * the zones the styling guide singled out. */
function findPracticalTipForZone(practicalRatios, zoneKey) {
  if (!Array.isArray(practicalRatios) || !zoneKey) return null;
  const keywords = ZONE_KEYWORDS[zoneKey] || [zoneKey];
  const match = practicalRatios.find((r) => {
    const rZone = (r.zone || '').toLowerCase();
    return keywords.some((kw) => rZone.includes(kw));
  });
  return match || null;
}

function PracticalTipChip({ item }) {
  if (!item?.tip) return null;
  return (
    <div
      className="rounded-lg px-3 py-2 text-xs leading-snug flex items-start gap-2 mb-2.5"
      style={{ background: 'var(--studio-accent)14', color: 'var(--studio-accent2, var(--studio-accent))' }}
      data-testid="face-zone-practical-tip"
    >
      <Target className="h-3.5 w-3.5 mt-0.5 shrink-0" />
      <span><span className="font-medium">In practice ({item.test}):</span> {item.tip}</span>
    </div>
  );
}

function TestHelpPopover({ description }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center h-4 w-4 rounded-full text-muted-foreground hover:text-foreground shrink-0"
          aria-label="What does this test measure?"
          data-testid="face-test-help-trigger"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[260px] text-xs" data-testid="face-test-help-content">
        {description || 'Description unavailable for this test.'}
      </PopoverContent>
    </Popover>
  );
}

export default function FaceAnalysisHome() {
  // step: 'loading' | 'consent' | 'capture' | 'analyzing' | 'results'
  const [step, setStep] = useState('loading');
  const [searchParams, setSearchParams] = useSearchParams();
  const FACE_TABS = ['overview', 'details', 'howto', 'examples'];
  const activeTab = FACE_TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'overview';
  const setActiveTab = (v) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', v);
    setSearchParams(next, { replace: true });
  };
  const [consentAge, setConsentAge] = useState(false);
  const [consentPurpose, setConsentPurpose] = useState(false);
  const [catalogueMeta, setCatalogueMeta] = useState(null);

  const [captures, setCaptures] = useState({});
  const [cameraSlot, setCameraSlot] = useState(null); // slot key whose camera overlay is open
  const [cameraLoading, setCameraLoading] = useState(false); // true while awaiting getUserMedia
  const [report, setReport] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const pendingUploadSlot = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    FaceAnalysisAPI.catalogue().then(({ data }) => setCatalogueMeta(data)).catch(() => {});
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await FaceAnalysisAPI.get();
        if (data?.summary) {
          setReport(data);
          setStep('results');
          return;
        }
      } catch (err) { logSwallowed('FaceAnalysisHome: load saved profile', err); /* not logged in yet / no profile — fine */ }
      setStep('consent');
    })();
  }, []);

  // IMPORTANT (mobile camera black-screen fix, take 2):
  // The previous attempt used a <Dialog> (Radix Portal + Presence) to host
  // the <video> element, attaching the stream from a useEffect keyed on
  // `cameraSlot`. That re-introduced the exact same race it was meant to
  // fix: Radix only mounts DialogContent's children into the DOM *after*
  // its own open/animation logic runs, so `videoRef.current` could still be
  // null (or a stale/about-to-be-replaced node) by the time our effect ran
  // on some browsers — permission granted, stream acquired, but nothing
  // ever got painted.
  //
  // The robust fix: the <video> element is now ALWAYS mounted in the tree
  // (never conditionally rendered away) and only visually toggled with a
  // CSS class. That means `videoRef.current` is guaranteed non-null before
  // we ever call `getUserMedia`, so we attach the stream synchronously,
  // right where we get it — no effect, no portal, no mount-order race.
  const attachStream = (stream) => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => { /* autoplay can need a user gesture on some mobile browsers */ });
    }
  };

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraSlot(null);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const openCamera = async (slotKey) => {
    if (!window.isSecureContext) {
      toast.error('Camera needs a secure (https) connection — try uploading a photo instead.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("This browser doesn't support in-page camera capture — try uploading a photo instead.");
      return;
    }
    setCameraSlot(slotKey); // show the overlay immediately (lets the user see it's responding)
    setCameraLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 } }, audio: false,
      });
      streamRef.current = stream;
      attachStream(stream);
    } catch (e) {
      setCameraSlot(null);
      toast.error(
        e?.name === 'NotAllowedError'
          ? 'Camera permission was denied — check your browser/site settings, or upload a photo instead.'
          : 'Camera access was blocked or unavailable — try uploading a photo instead.'
      );
    } finally {
      setCameraLoading(false);
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) { toast.error('Camera not ready yet — wait a second and try again.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const slotKey = cameraSlot;
    stopCamera();
    setCaptures((c) => ({ ...c, [slotKey]: dataUrl }));
  };

  const triggerUpload = (slotKey) => {
    pendingUploadSlot.current = slotKey;
    fileInputRef.current?.click();
  };

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    const slotKey = pendingUploadSlot.current;
    e.target.value = '';
    if (!file || !slotKey) return;
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    const reader = new FileReader();
    reader.onload = () => setCaptures((c) => ({ ...c, [slotKey]: reader.result }));
    reader.readAsDataURL(file);
  };

  const clearSlot = (slotKey) => setCaptures((c) => {
    const next = { ...c };
    delete next[slotKey];
    return next;
  });

  const runDeepReport = async () => {
    if (!captures.front) { toast.error('A straight-on photo is required to generate your report'); return; }
    setStep('analyzing');
    setAnalyzing(true);
    try {
      const { data } = await FaceAnalysisAPI.deepInterpret(captures);
      setReport(data);
      setStep('results');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Something went wrong generating your report. Try again.');
      setStep('capture');
    } finally {
      setAnalyzing(false);
    }
  };

  const resetToCapture = () => {
    setCaptures({});
    setReport(null);
    setStep('capture');
  };

  const deleteSaved = async () => {
    setDeleting(true);
    try {
      await FaceAnalysisAPI.remove();
      setReport(null);
      setCaptures({});
      toast.success('Your saved report was deleted');
      setStep('consent');
    } catch {
      toast.error('Could not delete — try again');
    } finally {
      setDeleting(false);
    }
  };

  const removeStoredPhoto = async () => {
    try {
      await FaceAnalysisAPI.removePhoto();
      setReport((r) => (r ? { ...r, front_photo: null } : r));
      toast.success('Your stored photo was removed');
    } catch {
      toast.error('Could not remove the photo — try again');
    }
  };

  const filledCount = Object.keys(captures).filter((k) => captures[k]).length;

  const diagramMarkers = report?.makeup_guide?.diagram_markers;
  const hasDiagramMarkers = diagramMarkers && Object.values(diagramMarkers).some(Boolean);
  const photoMarkers = report?.makeup_guide?.photo_markers;
  const hasPhotoDiagram = report?.front_photo && photoMarkers?.length > 0;

  const shareMarkdown = report?.summary
    ? [
        '## My Deep Face Report',
        '',
        report.summary,
        '',
        report.highlights?.strengths?.length ? '**Strengths**' : '',
        ...(report.highlights?.strengths || []).map((s) => `- ${s}`),
        '',
        report.highlights?.growth_areas?.length ? '**Worth a look**' : '',
        ...(report.highlights?.growth_areas || []).map((s) => `- ${s}`),
      ].filter((l) => l !== '').join('\n')
    : '';

  const zoneLabel = (key) => catalogueMeta?.zones_summary?.find((z) => z.key === key)?.label || key;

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
                A deep report across {catalogueMeta?.total_tests || 227} tests and {catalogueMeta?.zones_summary?.length || 18} zones — then two quick confirmations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs leading-relaxed flex items-start gap-2">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" style={{ color: 'var(--studio-accent)' }} />
                <span>
                  Your photo(s) are sent once to generate your report, then <b>never stored</b> — only the
                  written report itself is saved to your account. This is playful, self-improvement-style
                  feedback for entertainment purposes — it is <b>not</b> a medical, health, or attractiveness assessment.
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
                  claim, or attractiveness score — and I consent to my photo(s) being analyzed once.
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

        {/* ── Capture: a checklist of up to 5 angles ───────────────── */}
        {step === 'capture' && (
          <>
            <Card data-testid="face-capture-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ScanFace className="h-5 w-5" style={{ color: 'var(--studio-accent)' }} />
                  Add your photos
                </CardTitle>
                <CardDescription>
                  One straight-on photo gets you a full report. Add more angles for sharper findings on
                  jaw, profile, and side-only zones.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {SLOTS.map((slot) => (
                  <SlotThumb
                    key={slot.key}
                    slot={slot}
                    image={captures[slot.key]}
                    onPickUpload={triggerUpload}
                    onOpenCamera={openCamera}
                    onClear={clearSlot}
                  />
                ))}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onFileChange}
                  className="hidden"
                  data-testid="face-upload-input"
                />
              </CardContent>
            </Card>

            <div className="sticky bottom-3 z-10">
              <Button
                onClick={runDeepReport}
                disabled={!captures.front}
                className="w-full h-12 gap-2 shadow-lg"
                style={{ background: 'var(--studio-accent)', color: '#fff' }}
                data-testid="face-generate-report-button"
              >
                <Sparkles className="h-4 w-4" />
                Generate my Deep Report {filledCount > 0 ? `(${filledCount} photo${filledCount > 1 ? 's' : ''})` : ''}
              </Button>
            </div>

            {/* Camera overlay — ALWAYS mounted (never conditionally rendered) so the
                <video> element exists in the DOM before we ever request a stream.
                Visibility is purely CSS-driven, which is what actually fixes the
                mobile black-screen bug (see note above openCamera/attachStream). */}
            <div
              className={cameraSlot ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4' : 'hidden'}
              data-testid="face-camera-overlay"
              role="dialog"
              aria-modal="true"
            >
              <div className="w-full max-w-md rounded-2xl border bg-background p-4 space-y-3" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">{SLOTS.find((s) => s.key === cameraSlot)?.label || 'Camera'}</p>
                  <Button onClick={stopCamera} variant="outline" size="icon" className="h-8 w-8" data-testid="face-camera-stop-button" aria-label="Close camera">
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="relative rounded-2xl overflow-hidden border border-border bg-black aspect-video">
                  <video ref={videoRef} className="w-full h-full object-cover" muted autoPlay playsInline data-testid="face-camera-video" />
                  {cameraLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50" data-testid="face-camera-loading">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                  )}
                </div>
                <Button
                  onClick={captureFromCamera}
                  disabled={cameraLoading}
                  className="w-full h-11 gap-2"
                  style={{ background: 'var(--studio-accent)', color: '#fff' }}
                  data-testid="face-camera-capture-button"
                >
                  <ScanFace className="h-4 w-4" /> Capture
                </Button>
              </div>
            </div>
          </>
        )}

        {/* ── Analyzing ─────────────────────────────────────────────── */}
        {step === 'analyzing' && (
          <Card data-testid="face-analyzing-card">
            <CardContent className="py-16 text-center">
              <Loader2 className="h-7 w-7 mx-auto mb-3 animate-spin" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm font-medium" data-testid="face-analyzing-status">
                Reading {catalogueMeta?.total_tests || 227} tests across {catalogueMeta?.zones_summary?.length || 18} zones…
              </p>
              <p className="text-xs text-muted-foreground mt-1">This can take about a minute. Your photos are discarded right after.</p>
            </CardContent>
          </Card>
        )}

        {/* ── Results: Deep Report, as a structured tab dashboard ──── */}
        {step === 'results' && report && (
          <div className="space-y-4" data-testid="face-results">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" data-testid="face-report-test-count">{report.total_tests || 227} tests · {(report.zones || []).length} zones</Badge>
                {(report.angles_provided || []).map((a) => (
                  <Badge key={a} variant="outline" className="capitalize" style={{ borderColor: 'var(--studio-accent2, var(--studio-accent))' }}>{a}</Badge>
                ))}
              </div>
              <QuickShareButton title="My Deep Face Report" content={shareMarkdown} source="face_analysis" testId="face-share" />
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" data-testid="face-results-tabs">
              <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
                <TabsTrigger value="overview" data-testid="face-tab-overview">Overview</TabsTrigger>
                <TabsTrigger value="details" data-testid="face-tab-details">Details</TabsTrigger>
                <TabsTrigger value="howto" data-testid="face-tab-howto">How to Use This</TabsTrigger>
                <TabsTrigger value="examples" data-testid="face-tab-examples">Examples</TabsTrigger>
              </TabsList>

              {/* ── Overview ────────────────────────────────────────── */}
              <TabsContent value="overview" className="space-y-4 mt-4" data-testid="face-tab-content-overview">
                <Card data-testid="face-summary-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Sparkles className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Your Deep Report
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm leading-relaxed whitespace-pre-wrap" data-testid="face-report-summary">{report.summary}</p>
                    {report.updated_at && (
                      <p className="text-[11px] text-muted-foreground">Saved {new Date(report.updated_at).toLocaleString()}</p>
                    )}
                  </CardContent>
                </Card>

                {(report.highlights?.strengths?.length > 0 || report.highlights?.growth_areas?.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {report.highlights?.strengths?.length > 0 && (
                      <Card data-testid="face-strengths-card">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <Check className="h-4 w-4" style={{ color: 'var(--studio-accent2, var(--studio-accent))' }} /> Strengths
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-1.5 pt-0">
                          {report.highlights.strengths.map((s, i) => (
                            <div key={`strength-${i}-${s.slice(0, 24)}`} className="text-sm flex items-start gap-1.5" data-testid={`face-strength-${i}`}>
                              <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" style={{ color: 'var(--studio-accent2, var(--studio-accent))' }} />
                              <span>{s}</span>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                    {report.highlights?.growth_areas?.length > 0 && (
                      <Card data-testid="face-growth-card">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <TrendingUp className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Worth a look
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-1.5 pt-0">
                          {report.highlights.growth_areas.map((s, i) => (
                            <div key={`growth-${i}-${s.slice(0, 24)}`} className="text-sm flex items-start gap-1.5" data-testid={`face-growth-${i}`}>
                              <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0" style={{ color: 'var(--studio-accent)' }} />
                              <span>{s}</span>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                {report.parse_error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm flex items-start gap-2 text-destructive" data-testid="face-parse-error">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>The full zone-by-zone breakdown didn't format cleanly this time — the summary above is still accurate. Try "New deep scan" for the full breakdown.</span>
                  </div>
                )}

                {hasPhotoDiagram ? (
                  <Card data-testid="face-photo-diagram-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Target className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Where to apply — on your photo
                      </CardTitle>
                      <CardDescription>Tap a pin for exactly where to apply it on your own face.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <PhotoMakeupDiagram photoDataUri={report.front_photo} markers={photoMarkers} accent="var(--studio-accent)" />
                      <button
                        type="button"
                        onClick={removeStoredPhoto}
                        className="text-[11px] text-muted-foreground underline underline-offset-2 mt-2 block mx-auto hover:opacity-80"
                        data-testid="face-photo-diagram-remove-btn"
                      >
                        Remove my stored photo
                      </button>
                    </CardContent>
                  </Card>
                ) : hasDiagramMarkers ? (
                  <Card data-testid="face-diagram-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Target className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> Where to apply — actionable example
                      </CardTitle>
                      <CardDescription>Tap a pin on this generic face diagram for a placement tip. (Illustrative only — not your photo.)</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <FaceDiagram markers={diagramMarkers} accent="var(--studio-accent)" />
                    </CardContent>
                  </Card>
                ) : (
                  <Card data-testid="face-diagram-build-cta">
                    <CardContent className="py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                      <div>
                        <p className="text-sm font-medium">Want an actionable "where to apply" diagram?</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Build your Beauty Summary to unlock a tappable face diagram with placement tips.</p>
                      </div>
                      <Button asChild size="sm" style={{ background: 'var(--studio-accent)', color: '#fff' }} data-testid="face-diagram-build-cta-button">
                        <Link to="/studio/faceanalysis/summary">Build it <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* ── Details: full zone-by-zone breakdown ─────────────── */}
              <TabsContent value="details" className="mt-4" data-testid="face-tab-content-details">
                {(report.zones || []).length > 0 ? (
                  <Card data-testid="face-zones-card">
                    <CardHeader>
                      <CardTitle className="text-base">Full breakdown, zone by zone</CardTitle>
                      <CardDescription>Tap a zone to see every test's finding — zones with a Beauty Summary tip show it first.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="single" collapsible className="w-full" data-testid="face-zones-accordion">
                        {report.zones.map((zone) => (
                          <AccordionItem key={zone.key} value={zone.key} data-testid={`face-zone-${zone.key}`}>
                            <AccordionTrigger className="text-sm font-medium">
                              {zoneLabel(zone.key)} <span className="text-muted-foreground ml-2 text-xs">({(zone.tests || []).length})</span>
                            </AccordionTrigger>
                            <AccordionContent>
                              <PracticalTipChip item={findPracticalTipForZone(report.makeup_guide?.practical_ratios, zone.key)} />
                              <div className="space-y-3">
                                {(zone.tests || []).map((t, i) => (
                                  <div key={t.name || i} className="border-b last:border-0 pb-2 last:pb-0" style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }} data-testid={`face-test-${zone.key}-${i}`}>
                                    <div className="flex items-center gap-1.5">
                                      <p className="text-sm font-medium">{t.name}</p>
                                      <TestHelpPopover description={testDescription(catalogueMeta, zone.key, t.name)} />
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-0.5">{t.finding}</p>
                                    <ScoreBar value={t.score} />
                                    {t.meaning && (
                                      <p className="text-xs mt-1" style={{ color: 'var(--studio-accent)' }}>
                                        <span className="font-medium">What this means for you:</span> {t.meaning}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-10" data-testid="face-zones-empty">No zone breakdown available for this report.</p>
                )}
              </TabsContent>

              {/* ── How to Use This: score explainer + next-step CTAs ── */}
              <TabsContent value="howto" className="space-y-4 mt-4" data-testid="face-tab-content-howto">
                <Card data-testid="face-howto-scores-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Gauge className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> What the scores mean
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground space-y-2">
                    <p>Scores (0–100) only compare a single trait — like symmetry or proportion — against a neutral, balanced baseline for THAT trait. They are never an overall "looks" score, and this report never ranks you against anyone else.</p>
                    <p>Tests without a score bar are read-outs rather than measurements (e.g. color or style observations) — read their finding text directly.</p>
                  </CardContent>
                </Card>

                <Card data-testid="face-howto-next-steps-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Do something with it</CardTitle>
                    <CardDescription>Your report feeds these workspaces automatically.</CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" data-testid="face-howto-cta-summary">
                      <Link to="/studio/faceanalysis/summary">
                        <Target className="h-4 w-4 mb-1" style={{ color: 'var(--studio-accent)' }} />
                        <span className="text-sm font-medium">My Beauty Summary</span>
                        <span className="text-xs text-muted-foreground">Top focuses + action diagram</span>
                        <ArrowRight className="h-3.5 w-3.5 mt-1" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" data-testid="face-howto-cta-makeup">
                      <Link to="/studio/faceanalysis/makeup">
                        <Palette className="h-4 w-4 mb-1" style={{ color: 'var(--studio-accent)' }} />
                        <span className="text-sm font-medium">Makeup & Color Workspace</span>
                        <span className="text-xs text-muted-foreground">Real swatches from your colors</span>
                        <ArrowRight className="h-3.5 w-3.5 mt-1" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" data-testid="face-howto-cta-skinstudio">
                      <Link to="/studio/skinstudio/results">
                        <Droplet className="h-4 w-4 mb-1" style={{ color: 'var(--studio-accent)' }} />
                        <span className="text-sm font-medium">Skin Studio Insights</span>
                        <span className="text-xs text-muted-foreground">Skin + color findings, linked</span>
                        <ArrowRight className="h-3.5 w-3.5 mt-1" />
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-auto flex-col items-start gap-1 p-3 text-left" data-testid="face-howto-cta-selfimprovement">
                      <Link to="/studio/selfimprovement">
                        <Compass className="h-4 w-4 mb-1" style={{ color: 'var(--studio-accent)' }} />
                        <span className="text-sm font-medium">Self-Improvement Plan</span>
                        <span className="text-xs text-muted-foreground">Turn growth areas into steps</span>
                        <ArrowRight className="h-3.5 w-3.5 mt-1" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>

                <Card data-testid="face-howto-tips-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Want a sharper report next time?</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground space-y-1">
                    <p>• Add all 5 angles — profile and chin-down shots unlock zones a single front photo can't cover.</p>
                    <p>• Use even, natural light and skip filters or heavy makeup for the most accurate color read.</p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ── Examples: zone glossary, what each zone covers ──── */}
              <TabsContent value="examples" className="mt-4" data-testid="face-tab-content-examples">
                <Card data-testid="face-examples-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <BookOpenCheck className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} /> What each zone actually tests
                    </CardTitle>
                    <CardDescription>A quick reference so the findings above make sense at a glance.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {(catalogueMeta?.catalogue || []).length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {catalogueMeta.catalogue.map((zone) => (
                          <div
                            key={zone.key}
                            className="rounded-xl border p-3"
                            style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
                            data-testid={`face-example-zone-${zone.key}`}
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <p className="text-sm font-semibold">{zone.label}</p>
                              <Badge variant="outline" className="text-[10px]">{zone.test_count} tests</Badge>
                            </div>
                            <div className="space-y-1">
                              {(zone.tests || []).slice(0, 2).map((t, i) => (
                                <p key={i} className="text-xs text-muted-foreground"><span className="font-medium text-foreground">{t.name}:</span> {t.description}</p>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-10">Glossary unavailable right now.</p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap gap-2">
              <Button onClick={resetToCapture} variant="outline" className="gap-2" data-testid="face-scan-again-button">
                <RefreshCw className="h-4 w-4" /> New deep scan
              </Button>
              <Button
                onClick={deleteSaved}
                disabled={deleting}
                variant="outline"
                className="gap-2 text-destructive hover:bg-destructive/10"
                data-testid="face-delete-saved-button"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Delete my saved report
              </Button>
            </div>
          </div>
        )}
      </div>
    </ThemedStudioShell>
  );
}
