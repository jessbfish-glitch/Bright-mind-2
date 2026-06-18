import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Upload, Loader2, X, Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { AudioAPI } from '@/lib/api';

const LANGUAGES = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español (Spanish)' },
  { code: 'fr', label: 'Français (French)' },
  { code: 'de', label: 'Deutsch (German)' },
  { code: 'it', label: 'Italiano (Italian)' },
  { code: 'pt', label: 'Português (Portuguese)' },
  { code: 'nl', label: 'Nederlands (Dutch)' },
  { code: 'sv', label: 'Svenska (Swedish)' },
  { code: 'pl', label: 'Polski (Polish)' },
  { code: 'tr', label: 'Türkçe (Turkish)' },
  { code: 'ru', label: 'Русский (Russian)' },
  { code: 'uk', label: 'Українська (Ukrainian)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'he', label: 'עברית (Hebrew)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'ja', label: '日本語 (Japanese)' },
  { code: 'ko', label: '한국어 (Korean)' },
  { code: 'zh', label: '中文 (Chinese)' },
  { code: 'vi', label: 'Tiếng Việt (Vietnamese)' },
  { code: 'th', label: 'ไทย (Thai)' },
  { code: 'id', label: 'Bahasa Indonesia' },
];

const fmtTime = (ms) => {
  const total = Math.floor(ms / 1000);
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
};

export default function AudioRecorderDialog({ open, onOpenChange, onTranscribed }) {
  const [phase, setPhase] = useState('idle'); // idle | recording | recorded | uploading
  const [elapsed, setElapsed] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [language, setLanguage] = useState(() => localStorage.getItem('bm_stt_lang') || 'auto');
  const mediaRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const startedAtRef = useRef(0);
  const fileInputRef = useRef(null);
  // Mirror of audioUrl so the unmount cleanup can revoke the *current* URL
  // without re-running the effect every time audioUrl changes.
  const audioUrlRef = useRef('');
  useEffect(() => { audioUrlRef.current = audioUrl; }, [audioUrl]);

  useEffect(() => {
    return () => {
      stopAll();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  // Reset when dialog closes
  useEffect(() => {
    if (!open) {
      stopAll();
      setPhase('idle');
      setElapsed(0);
      setAudioBlob(null);
      setFileSize(0);
      if (audioUrl) { URL.revokeObjectURL(audioUrl); setAudioUrl(''); }
    }
  }, [open, audioUrl]);

  const stopAll = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      try { mediaRef.current.stop(); } catch (err) {
        // MediaRecorder.stop() can throw if already stopped — non-fatal.
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[recorder] stop() failed:', err);
        }
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('Recording not supported in this browser. Use file upload instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        setAudioBlob(blob);
        setFileSize(blob.size);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setPhase('recorded');
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }
      };
      mr.start(250);
      startedAtRef.current = Date.now();
      setElapsed(0);
      timerRef.current = setInterval(() => {
        const dt = Date.now() - startedAtRef.current;
        setElapsed(dt);
        if (dt > 10 * 60 * 1000) {
          // 10 min cap
          stopRecording();
          toast.warning('Reached 10 minute cap');
        }
      }, 250);
      setPhase('recording');
    } catch (e) {
      toast.error('Microphone permission denied');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (mediaRef.current && mediaRef.current.state !== 'inactive') {
      mediaRef.current.stop();
    }
  };

  const onPickFile = () => fileInputRef.current?.click();

  const onFileChange = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!/audio\/|video\/|\.(mp3|m4a|mp4|wav|ogg|webm|flac|aac)$/i.test(f.type + ' ' + f.name)) {
      toast.error('Please choose an audio file (mp3, m4a, wav, ogg, webm)');
      return;
    }
    if (f.size > 25 * 1024 * 1024) {
      toast.error('Audio too large (max 25MB)');
      return;
    }
    setAudioBlob(f);
    setFileSize(f.size);
    const url = URL.createObjectURL(f);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(url);
    setPhase('recorded');
  };

  const transcribe = async () => {
    if (!audioBlob) return;
    setPhase('uploading');
    try {
      localStorage.setItem('bm_stt_lang', language);
      const filename = audioBlob.name || `recording.${(audioBlob.type || 'webm').split('/')[1] || 'webm'}`;
      const file = new File([audioBlob], filename, { type: audioBlob.type || 'audio/webm' });
      const { data } = await AudioAPI.transcribe(file, language);
      if (!data.text || !data.text.trim()) {
        toast.warning('No speech detected in the audio');
        setPhase('recorded');
        return;
      }
      onTranscribed(data.text, data);
      const detected = (data.language || '').toUpperCase();
      const detectedLabel = LANGUAGES.find((l) => l.code === data.language)?.label || detected;
      toast.success(
        language === 'auto'
          ? `Transcribed ${Math.round(data.duration || 0)}s · detected ${detectedLabel}`
          : `Transcribed ${Math.round(data.duration || 0)}s`
      );
      onOpenChange(false);
    } catch (e) {
      const msg = e?.response?.data?.detail || e?.message || 'Failed to transcribe';
      toast.error(String(msg));
      setPhase('recorded');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="audio-recorder-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Add a voice clip</DialogTitle>
          <DialogDescription>
            Record a memo or upload an audio file. We transcribe it on-server (free, private to your account).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Language */}
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-muted-foreground" />
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="h-9 rounded-xl text-sm" data-testid="audio-language-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code} data-testid={`audio-lang-${l.code}`}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Recording controls */}
          {phase === 'idle' && (
            <div className="flex flex-col items-center gap-3 py-2">
              <Button
                onClick={startRecording}
                className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90"
                aria-label="Start recording"
                data-testid="audio-record-start-button"
              >
                <Mic className="h-6 w-6" />
              </Button>
              <div className="text-sm text-muted-foreground">Tap to record (up to 10 minutes)</div>
              <div className="text-xs text-muted-foreground">— or —</div>
              <Button variant="outline" onClick={onPickFile} className="gap-2 rounded-xl" data-testid="audio-upload-button">
                <Upload className="h-4 w-4" /> Upload audio file
              </Button>
              <input
                ref={fileInputRef} type="file" className="hidden"
                accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.flac,.aac"
                onChange={onFileChange}
                data-testid="audio-file-input"
              />
            </div>
          )}

          {phase === 'recording' && (
            <div className="flex flex-col items-center gap-3 py-2">
              <Button
                onClick={stopRecording}
                className="h-16 w-16 rounded-full bg-destructive bm-mic-listening"
                aria-label="Stop recording"
                data-testid="audio-record-stop-button"
              >
                <Square className="h-5 w-5 fill-current" />
              </Button>
              <div className="text-2xl font-display font-medium tabular-nums">{fmtTime(elapsed)}</div>
              <div className="text-sm text-muted-foreground">Recording… tap to stop</div>
            </div>
          )}

          {(phase === 'recorded' || phase === 'uploading') && audioUrl && (
            <div className="space-y-3">
              <div className="rounded-xl border border-border bg-card p-3">
                <audio src={audioUrl} controls className="w-full" data-testid="audio-preview" />
                <div className="text-xs text-muted-foreground mt-2">
                  {(fileSize / 1024).toFixed(1)} KB
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline" className="flex-1 gap-2 rounded-xl"
                  onClick={() => {
                    if (audioUrl) URL.revokeObjectURL(audioUrl);
                    setAudioBlob(null); setAudioUrl(''); setPhase('idle'); setElapsed(0);
                  }}
                  disabled={phase === 'uploading'}
                  data-testid="audio-discard-button"
                >
                  <X className="h-4 w-4" /> Discard
                </Button>
                <Button
                  className="flex-1 gap-2 rounded-xl"
                  onClick={transcribe}
                  disabled={phase === 'uploading'}
                  data-testid="audio-transcribe-button"
                >
                  {phase === 'uploading'
                    ? (<><Loader2 className="h-4 w-4 animate-spin" /> Transcribing…</>)
                    : (<>Transcribe</>)}
                </Button>
              </div>
              <div className="text-[11px] text-muted-foreground text-center">
                Tiny English model · runs on the server · usually a few seconds per minute of audio.
              </div>
            </div>
          )}
        </div>

        <DialogFooter />
      </DialogContent>
    </Dialog>
  );
}
