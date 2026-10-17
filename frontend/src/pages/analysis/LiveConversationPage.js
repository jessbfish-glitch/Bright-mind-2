/**
 * LiveConversationPage — "Live conversation" listening + pattern coach.
 *
 * Records short rolling audio chunks (~9s, auto-restarting — the same
 * proven pattern as the Composer's live-dictation mic), transcribes each
 * via the existing Whisper endpoint, and periodically sends the growing
 * transcript to /api/analysis/live-turn for a plain-English read of what
 * was actually said, a named pattern (with how many times it's shown up
 * this week), and one calm line to try saying.
 *
 * Nothing is permanently recorded by default — audio never leaves this
 * session, and only the resulting text card is kept in memory (shareable
 * via the header's Share button, or printable, if the user chooses to).
 *
 * Optional "Save this session" (explicit opt-in only): turns the current
 * said/pattern/suggestion snapshot into a normal saved Conversation
 * (mode "analyze", so it files under Analysis Studio in the Personal
 * Library) with a `doc_text` summary — the exact same Document/PDF record
 * type every other conversation already gets. Saving is the ONLY way any
 * of this ever leaves the browser tab permanently; the no-recording
 * default is unchanged unless the user taps this button.
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { QuickShareButton } from '@/components/QuickShareButton';
import { ConversationDocDialog } from '@/components/ConversationDocDialog';
import { AudioAPI, LiveAnalysisAPI, ConvAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Mic, MicOff, Copy, Check, MessageSquareText, AlertTriangle, Loader2,
  ShieldAlert, Save, FileText,
} from 'lucide-react';

const CHUNK_MS = 9000;
const MAX_TRANSCRIPT_CHARS = 3000;

export default function LiveConversationPage() {
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [pattern, setPattern] = useState(null);
  const [suggestion, setSuggestion] = useState('');
  const [copied, setCopied] = useState(false);
  const [micError, setMicError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedConv, setSavedConv] = useState(null); // { id, title, doc_text } once saved this session
  const [docDialogOpen, setDocDialogOpen] = useState(false);

  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const stopRef = useRef(false);
  const timerRef = useRef(null);
  const transcriptRef = useRef('');

  const runAnalysis = useCallback(async () => {
    const text = transcriptRef.current.trim();
    if (!text) return;
    try {
      const { data } = await LiveAnalysisAPI.turn(text);
      setSaid(data.said || '');
      setPattern(data.pattern || null);
      setSuggestion(data.suggestion || '');
    } catch (err) {
      // Stay quiet on transient analysis failures — next chunk will retry.
      logSwallowed('LiveConversationPage: turn analysis', err);
    }
  }, []);

  const startSegment = useCallback((stream) => {
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
    let mr;
    try {
      mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    } catch {
      toast.error('Could not start the microphone recorder');
      return;
    }
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    mr.onstop = async () => {
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size > 900) {
        setBusy(true);
        try {
          const file = new File([blob], `live-${Date.now()}.webm`, { type: blob.type });
          const { data } = await AudioAPI.transcribe(file, 'auto', undefined, false);
          const piece = (data?.text || '').trim();
          if (piece && piece.length > 2) {
            const next = `${transcriptRef.current} ${piece}`.trim();
            transcriptRef.current = next.length > MAX_TRANSCRIPT_CHARS
              ? next.slice(next.length - MAX_TRANSCRIPT_CHARS)
              : next;
            await runAnalysis();
          }
        } catch (err) {
          if (process.env.NODE_ENV !== 'production') console.warn('[live-conversation] chunk failed:', err);
        } finally {
          setBusy(false);
        }
      }
      if (!stopRef.current && streamRef.current) {
        startSegment(streamRef.current);
      }
    };
    recorderRef.current = mr;
    mr.start();
    timerRef.current = setTimeout(() => {
      if (mr.state !== 'inactive') mr.stop();
    }, CHUNK_MS);
  }, [runAnalysis]);

  const stopListening = useCallback(() => {
    stopRef.current = true;
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    setListening(false);
  }, []);

  const startListening = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      stopRef.current = false;
      transcriptRef.current = '';
      setSaid(''); setPattern(null); setSuggestion('');
      setSavedConv(null);
      setListening(true);
      startSegment(stream);
    } catch {
      setMicError('Microphone permission denied — allow it in your browser settings to use this.');
    }
  };

  useEffect(() => () => stopListening(), [stopListening]);

  const copySuggestion = async () => {
    if (!suggestion) return;
    try {
      await navigator.clipboard.writeText(suggestion);
      setCopied(true);
      toast.success('Line copied');
      setTimeout(() => setCopied(false), 1400);
    } catch { toast.error('Could not copy'); }
  };

  const ordinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);

  const shareContent = [
    said && `**What was actually said**\n\n${said}`,
    pattern && `**Pattern:** ${pattern.name} — ${ordinal(pattern.count)} time this week`,
    suggestion && `**Try saying this**\n\n"${suggestion}"`,
  ].filter(Boolean).join('\n\n');

  const buildDocText = () => [
    `Live Conversation — ${new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`,
    said && `WHAT WAS ACTUALLY SAID\n${said}`,
    pattern && `PATTERN\n${pattern.name} — ${ordinal(pattern.count)} time this week`,
    suggestion && `TRY SAYING THIS\n"${suggestion}"`,
    '— Saved manually from a live conversation session on BrightMind. Audio was never recorded; only this text summary was kept, by your choice.',
  ].filter(Boolean).join('\n\n');

  const saveSession = async () => {
    if (!said && !pattern && !suggestion) return;
    setSaving(true);
    try {
      const docText = buildDocText();
      if (savedConv) {
        // Already saved once this session — update the existing record
        // in place instead of creating a duplicate.
        await ConvAPI.update(savedConv.id, { doc_text: docText });
        setSavedConv((prev) => ({ ...prev, doc_text: docText }));
        toast.success('Updated your saved session');
      } else {
        const title = pattern?.name
          ? `Live conversation — ${pattern.name}`
          : `Live conversation — ${new Date().toLocaleDateString()}`;
        const { data: conv } = await ConvAPI.create(title, 'analyze');
        await ConvAPI.update(conv.id, { doc_text: docText });
        setSavedConv({ id: conv.id, title, doc_text: docText });
        toast.success('Session saved to your Library');
      }
      setDocDialogOpen(true);
    } catch (e) {
      logSwallowed('LiveConversationPage: save session', e);
      toast.error(e?.response?.data?.detail || 'Could not save this session — try again');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ThemedStudioShell slug="analyze" backTo="/studio/analysis" backLabel="Analysis Studio" testId="live-conversation">
      <div className="mt-4 max-w-xl mx-auto space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="font-display text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--studio-text)' }}>
            Live conversation
            {listening && (
              <span
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider rounded-full px-2.5 py-1"
                style={{ background: 'var(--studio-accent)', color: '#1c1408' }}
                data-testid="live-listening-badge"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" /> Listening
              </span>
            )}
          </h1>
          {said && (
            <div className="flex items-center gap-2">
              <QuickShareButton title="Live conversation" content={shareContent} source="live_conversation" testId="live-conversation-share" />
              <Button
                onClick={saveSession}
                disabled={saving}
                size="sm"
                variant={savedConv ? 'outline' : 'default'}
                className="h-8 gap-1.5 magical-btn"
                data-testid="live-save-session-button"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {savedConv ? 'Update saved' : 'Save this session'}
              </Button>
            </div>
          )}
        </div>

        {savedConv && (
          <button
            onClick={() => setDocDialogOpen(true)}
            className="flex items-center gap-1.5 text-xs rounded-lg px-2.5 py-1.5 -mt-1 w-fit"
            style={{ color: 'var(--studio-accent)', background: 'color-mix(in srgb, var(--studio-accent) 12%, transparent)' }}
            data-testid="live-view-saved-document"
          >
            <FileText className="h-3.5 w-3.5" /> Saved to your Library — view / export as PDF
          </button>
        )}

        <div className="flex items-start gap-2 text-xs rounded-xl p-3" style={{ background: 'color-mix(in srgb, var(--studio-accent) 14%, transparent)', color: 'var(--studio-muted)' }} data-testid="live-consent-note">
          <ShieldAlert className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>Only use this with the other person&apos;s knowledge. Nothing is recorded or saved by default — audio stays on this device and is thrown away after each chunk is read. Tap &ldquo;Save this session&rdquo; below if you want to keep a text summary in your Library.</span>
        </div>

        {micError && (
          <div className="flex items-center gap-2 text-sm text-destructive rounded-xl p-3 border border-destructive/30" data-testid="live-mic-error">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {micError}
          </div>
        )}

        <Button
          onClick={listening ? stopListening : startListening}
          className="w-full h-11 gap-2 magical-btn"
          variant={listening ? 'outline' : 'default'}
          data-testid="live-listen-toggle"
        >
          {listening ? <><MicOff className="h-4 w-4" /> Stop listening</> : <><Mic className="h-4 w-4" /> Start listening</>}
        </Button>

        {!said && !listening && (
          <Card data-testid="live-empty-state">
            <CardContent className="py-8 text-center text-sm" style={{ color: 'var(--studio-muted)' }}>
              <MessageSquareText className="h-6 w-6 mx-auto mb-2 opacity-60" />
              Tap Start listening during a real conversation and this will fill in as you talk.
            </CardContent>
          </Card>
        )}

        {busy && !said && (
          <div className="flex items-center gap-2 text-sm justify-center py-4" style={{ color: 'var(--studio-muted)' }}>
            <Loader2 className="h-4 w-4 animate-spin" /> Listening for the first exchange…
          </div>
        )}

        {said && (
          <Card data-testid="live-said-card">
            <CardContent className="pt-4">
              <div className="text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--studio-muted)' }}>What was actually said</div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--studio-text)' }}>{said}</p>
            </CardContent>
          </Card>
        )}

        {pattern && (
          <Card data-testid="live-pattern-card">
            <CardContent className="pt-4">
              <div className="text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--studio-muted)' }}>Pattern</div>
              <p className="font-display text-lg font-semibold" style={{ color: 'var(--studio-text)' }}>{pattern.name}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--studio-muted)' }}>{ordinal(pattern.count)} time this week</p>
            </CardContent>
          </Card>
        )}

        {suggestion && (
          <Card data-testid="live-suggestion-card">
            <CardContent className="pt-4 space-y-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'var(--studio-muted)' }}>Try saying this</div>
                <p className="text-sm italic leading-relaxed" style={{ color: 'var(--studio-text)' }}>&ldquo;{suggestion}&rdquo;</p>
              </div>
              <Button onClick={copySuggestion} className="w-full magical-btn" data-testid="live-copy-suggestion">
                {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />} Copy line
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {savedConv && (
        <ConversationDocDialog
          conversationId={savedConv.id}
          initialTitle={savedConv.title}
          initialDocText={savedConv.doc_text}
          open={docDialogOpen}
          onOpenChange={setDocDialogOpen}
          onSaved={({ title, doc_text }) => setSavedConv((prev) => ({ ...prev, title, doc_text }))}
        />
      )}
    </ThemedStudioShell>
  );
}
