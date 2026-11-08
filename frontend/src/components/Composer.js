import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Send, Mic, MicOff, Paperclip, X, AudioLines, FileText,
  ImagePlus, History, Copy, Trash2, PlusCircle, Loader2 as LoaderIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { MODE_BY_KEY } from '@/lib/modes';
import SortableImageGrid from '@/components/SortableImageGrid';
import { VoiceMemosAPI, AudioAPI } from '@/lib/api';

const PLACEHOLDERS = {
  chat: 'Ask anything\u2026 (Shift+Enter for newline, paste or attach up to 50 photos)',
  vision: 'What do you want to know about these image(s)?',
  pdf: 'Ask a question about your documents, or leave blank for a summary',
  image: 'Describe the image you want to generate\u2026',
  analyze: 'Paste a conversation, attach up to 50 screenshots, or both\u2026',
  journal: 'Today I\u2026 (text, mic, up to 50 photos, or a document)',
  story: 'Open the scene, paste what you have, or describe what you want next\u2026',
  ad: 'Describe the brand, audience, format, or vibe\u2026 (e.g. \u201c30s TikTok script for an indie coffee brand\u201d)',
  music_video: 'Tell me the song \u2014 title, genre, BPM, lyrics, or just the vibe\u2026',
};

const ANALYZE_FOLLOWUP_PLACEHOLDER =
  'Ask about this analysis, paste a correction, or drop more screenshots\u2026';
// Phones get the short placeholder so the composer stays one line tall.
const NARROW = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches;

const ANALYZE_ACCEPT = '.txt,.eml,.md,text/plain,message/rfc822,image/*';
const DOCUMENTS_ACCEPT = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/*';

const BIG_MODES = ['analyze', 'journal', 'story', 'ad', 'music_video'];
// Every mode that supports image attachments — all capped at 50.
const IMAGE_MODES = ['chat', 'vision', 'analyze', 'journal', 'story', 'ad', 'music_video'];
const MAX_IMAGES = 50;
// Documents room — up to 50 mixed PDF/DOCX/TXT/image files per batch.
const MAX_DOCUMENTS = 50;
const MAX_DOC_SIZE = 15 * 1024 * 1024; // 15MB per document (matches backend)
const DOC_EXTENSIONS = /\.(pdf|docx|txt)$/i;

// ---- Client-side image compression ----------------------------------------
// Raw phone-camera photos routinely land at 3–12MB each. Uploading 20 of
// those uncompressed (up to ~200MB) is what actually breaks multi-image
// batches — slow mobile uploads time out, and large multipart bodies can
// get rejected upstream. Downscaling + re-encoding to JPEG client-side
// keeps a 20-photo batch to a few MB total, so it reliably makes it to the
// backend (which still hard-caps each file at 8MB as a safety net).
const MAX_DIM = 1600;          // long-edge cap, px — plenty for vision analysis
const JPEG_QUALITY = 0.82;
const SKIP_COMPRESS_UNDER = 350 * 1024; // already small — not worth the CPU

async function compressImage(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) return file;
  // Animated GIFs would lose their animation if flattened to a canvas;
  // SVGs are already tiny/vector. Leave both alone.
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return file;
  if (file.size <= SKIP_COMPRESS_UNDER) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIM / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob || blob.size >= file.size) return file; // compression didn't actually help
    const newName = file.name.replace(/\.\w+$/, '') + '.jpg';
    return new File([blob], newName, { type: 'image/jpeg', lastModified: file.lastModified || Date.now() });
  } catch {
    return file; // any failure (unsupported API, decode error) — fall back to the original
  }
}

export default function Composer({
  mode, sending, onSend, onOpenAudio, storyGenre, seed, aboveInput = null,
  isAnalyzeFollowup = false, uploadProgress = null,
}) {
  const [text, setText] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [docFiles, setDocFiles] = useState([]); // `pdf` mode: up to 50 mixed PDF/DOCX/TXT/image files
  const [images, setImages] = useState([]); // multi-image attachments for every IMAGE_MODE
  const [listening, setListening] = useState(false);
  const [dictBusy, setDictBusy] = useState(false);
  const [memosOpen, setMemosOpen] = useState(false);
  const [memos, setMemos] = useState([]);
  const [memosLoading, setMemosLoading] = useState(false);
  const [memoBusyId, setMemoBusyId] = useState('');
  const fileInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const taRef = useRef(null);
  // Live-dictation refs (Emergent-managed Whisper, chunked for near-real-time text)
  const dictStreamRef = useRef(null);
  const dictRecorderRef = useRef(null);
  const dictTimerRef = useRef(null);
  const dictStopRef = useRef(false);

  // Auto-resize — starts compact (never forces multiple blank lines before
  // you've typed anything) and grows up to a cap as you type. The cap is
  // viewport-aware: on a short phone screen, a 360px-tall textarea can eat
  // more than half the visible area, crowding out the actual response
  // above it — so mobile gets a much lower ceiling than desktop.
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const desktopCap = BIG_MODES.includes(mode) ? 360 : 200;
    const mobileCap = Math.min(BIG_MODES.includes(mode) ? 140 : 100, Math.round(vh * 0.28));
    const maxHeight = isMobile ? mobileCap : desktopCap;
    ta.style.height = Math.min(ta.scrollHeight, maxHeight) + 'px';
  }, [text, mode]);

  // External seed (suggestions, library, get-a-prompt, voice transcripts)
  // pre-fills or appends to the input + focuses it. Using this state-driven
  // path (instead of poking the DOM directly) is what makes it survive
  // re-renders — a raw `.value =` hack gets silently reverted by React the
  // next time this controlled textarea re-renders.
  useEffect(() => {
    if (!seed || seed.key === undefined) return;
    if (typeof seed.text === 'string') {
      if (seed.append) {
        setText((prev) => (prev ? `${prev}\n\n${seed.text}` : seed.text));
      } else {
        setText(seed.text);
      }
    }
    if (seed.focus && taRef.current) {
      setTimeout(() => {
        taRef.current?.focus();
        const ta = taRef.current;
        if (ta) {
          ta.selectionStart = ta.selectionEnd = ta.value.length;
          ta.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }, 50);
    }
  // We intentionally depend ONLY on `seed?.key` so this fires once per
  // "seed event" — not every time the parent re-renders the seed object with
  // the same key. The seed.text/seed.focus are read at fire time, not tracked.
  }, [seed?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset attachments on mode change
  useEffect(() => { setDocFiles([]); setPdfFile(null); setImages([]); }, [mode]);

  const addImages = async (files) => {
    if (!files || files.length === 0) return;
    let rejected = 0;
    const imageOnly = [];
    for (const f of files) {
      if (!f || !f.type || !f.type.startsWith('image/')) { rejected += 1; continue; }
      imageOnly.push(f);
    }
    const room = Math.max(0, MAX_IMAGES - images.length);
    const toProcess = imageOnly.slice(0, room);
    rejected += imageOnly.length - toProcess.length;
    if (toProcess.length === 0) {
      toast.error(rejected > 0 ? `You can attach up to ${MAX_IMAGES} photos` : 'Could not add those files');
      return;
    }

    // For anything more than a couple of files, surface a "working on it"
    // toast — compressing 10-20 full-res photos takes a beat and users
    // shouldn't think the attach button silently did nothing.
    const toastId = toProcess.length > 2
      ? toast.loading(`Optimizing ${toProcess.length} photo${toProcess.length > 1 ? 's' : ''}\u2026`)
      : null;

    const next = [...images];
    let added = 0;
    for (const original of toProcess) {
      const f = await compressImage(original);
      if (f.size > 8 * 1024 * 1024) {
        toast.error(`${f.name} is still too large even after compression (max 8MB)`);
        rejected += 1;
        continue;
      }
      const key = `${f.name}-${f.size}-${f.lastModified || 0}`;
      if (next.some((x) => `${x.name}-${x.size}-${x.lastModified || 0}` === key)) {
        rejected += 1;
        continue;
      }
      next.push(f);
      added += 1;
    }
    setImages(next.slice(0, MAX_IMAGES));
    if (toastId !== null) toast.dismiss(toastId);
    if (added > 0) toast.success(`Added ${added} photo${added > 1 ? 's' : ''}`);
    if (rejected > 0 && added === 0) toast.error('Could not add those files');
  };

  const addDocFiles = (files) => {
    if (!files || files.length === 0) return;
    const incoming = Array.from(files);
    const accepted = [];
    let rejected = 0;
    for (const f of incoming) {
      const isImage = f.type && f.type.startsWith('image/');
      const isDoc = DOC_EXTENSIONS.test(f.name) || ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(f.type);
      if (!isImage && !isDoc) { rejected += 1; continue; }
      const maxSize = isImage ? 8 * 1024 * 1024 : MAX_DOC_SIZE;
      if (f.size > maxSize) {
        toast.error(`"${f.name}" is too large (max ${isImage ? '8MB' : '15MB'})`);
        continue;
      }
      accepted.push(f);
    }
    if (rejected > 0) toast.error(`${rejected} file${rejected > 1 ? 's' : ''} skipped — only PDF, DOCX, TXT, or images are supported here`);
    setDocFiles((prev) => {
      const room = Math.max(0, MAX_DOCUMENTS - prev.length);
      const toAdd = accepted.slice(0, room);
      if (accepted.length > toAdd.length) {
        toast.error(`You can attach up to ${MAX_DOCUMENTS} files at once`);
      }
      if (toAdd.length > 0) toast.success(`Added ${toAdd.length} file${toAdd.length > 1 ? 's' : ''}`);
      return [...prev, ...toAdd];
    });
  };

  const removeDocFile = (idx) => setDocFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSend = () => {
    if (sending) return;
    // Pass a unified payload: `images[]` for every image mode, `pdf` for
    // PDF attachments (journal), `docFiles[]` for the Documents room (up to
    // 50 mixed PDF/DOCX/TXT/image files), and `file` for legacy callers.
    onSend({
      text: text.trim(),
      file: mode === 'pdf' ? docFiles : null,  // Documents room — array, handled in ChatPage.sendMessage
      pdf: pdfFile,             // journal PDF
      images,                   // up to 50 photos for every image-capable mode
    });
    setText('');
    setDocFiles([]);
    setPdfFile(null);
    setImages([]);
    if (taRef.current) taRef.current.style.height = 'auto';
  };

  const onKey = (e) => {
    if (BIG_MODES.includes(mode)) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); handleSend(); }
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const onFileChange = async (e) => {
    const list = Array.from(e.target.files || []);
    if (list.length === 0) return;
    if (mode === 'pdf') {
      addDocFiles(list);
    } else if (mode === 'analyze') {
      // Analyze accepts either images OR a raw text transcript (.txt / .eml).
      const imageFiles = list.filter((f) => f.type && f.type.startsWith('image/'));
      const textFiles  = list.filter((f) => !f.type || !f.type.startsWith('image/'));
      if (imageFiles.length > 0) await addImages(imageFiles);
      for (const f of textFiles) {
        try {
          const t = await f.text();
          if (t.trim()) {
            setText((prev) => (prev ? prev + '\n\n' : '') + t);
            toast.success(`Loaded ${f.name}`);
          }
        } catch { toast.error(`Could not read ${f.name}`); }
      }
    } else if (IMAGE_MODES.includes(mode)) {
      const imageFiles = list.filter((f) => f.type && f.type.startsWith('image/'));
      if (imageFiles.length !== list.length) toast.error('Only image files are accepted here');
      if (imageFiles.length > 0) await addImages(imageFiles);
    }
    e.target.value = '';
  };

  const onPaste = (e) => {
    if (!IMAGE_MODES.includes(mode)) return;
    const cb = e.clipboardData;
    if (!cb) return;
    const imageFiles = [];
    for (const item of Array.from(cb.items || [])) {
      if (item.kind === 'file') {
        const f = item.getAsFile();
        if (f && f.type && f.type.startsWith('image/')) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      addImages(imageFiles);
    }
  };

  const onPdfChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.type !== 'application/pdf') { toast.error('Please pick a PDF'); return; }
    setPdfFile(f);
    e.target.value = '';
  };

  // ---- Live dictation (Emergent-managed Whisper, chunked ~4.5s segments) ----
  // Records short segments continuously while the mic is "on", uploads each
  // finished segment to /api/transcribe, and appends the transcribed words
  // to the composer as they arrive — giving a near-live "talk to type" feel
  // without depending on the browser's (patchy, Chrome-only) built-in
  // speech recognition engine.
  const startDictationSegment = useCallback((stream) => {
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
        setDictBusy(true);
        try {
          const file = new File([blob], `dictation-${Date.now()}.webm`, { type: blob.type });
          const { data } = await AudioAPI.transcribe(file, 'auto', undefined, false);
          const piece = (data?.text || '').trim();
          if (piece) {
            setText((prev) => (prev && !/\s$/.test(prev) ? prev + ' ' : prev) + piece);
          }
        } catch (err) {
          if (process.env.NODE_ENV !== 'production') console.warn('[dictation] chunk failed:', err);
        } finally {
          setDictBusy(false);
        }
      }
      if (!dictStopRef.current && dictStreamRef.current) {
        startDictationSegment(dictStreamRef.current);
      }
    };
    dictRecorderRef.current = mr;
    mr.start();
    dictTimerRef.current = setTimeout(() => {
      if (mr.state !== 'inactive') mr.stop();
    }, 4500);
  }, []);

  const toggleMic = async () => {
    if (listening) {
      dictStopRef.current = true;
      if (dictTimerRef.current) { clearTimeout(dictTimerRef.current); dictTimerRef.current = null; }
      if (dictRecorderRef.current && dictRecorderRef.current.state !== 'inactive') {
        dictRecorderRef.current.stop();
      }
      if (dictStreamRef.current) {
        dictStreamRef.current.getTracks().forEach((t) => t.stop());
        dictStreamRef.current = null;
      }
      setListening(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error('Microphone not supported in this browser');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      dictStreamRef.current = stream;
      dictStopRef.current = false;
      setListening(true);
      startDictationSegment(stream);
    } catch {
      toast.error('Microphone permission denied');
    }
  };

  // Stop dictation cleanly on unmount so the mic isn't left hot after nav.
  useEffect(() => {
    return () => {
      dictStopRef.current = true;
      if (dictTimerRef.current) clearTimeout(dictTimerRef.current);
      if (dictRecorderRef.current && dictRecorderRef.current.state !== 'inactive') {
        try { dictRecorderRef.current.stop(); } catch { /* already stopped */ }
      }
      if (dictStreamRef.current) {
        dictStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const openMemos = useCallback(async () => {
    setMemosOpen(true);
    setMemosLoading(true);
    try {
      const { data } = await VoiceMemosAPI.list();
      setMemos(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Could not load saved voice memos');
    } finally {
      setMemosLoading(false);
    }
  }, []);

  const insertMemo = (memo) => {
    setText((prev) => (prev ? `${prev}\n\n${memo.text}` : memo.text));
    setMemosOpen(false);
    setTimeout(() => taRef.current?.focus(), 50);
    toast.success('Transcript added to your message');
  };

  const copyMemo = async (memo) => {
    try {
      await navigator.clipboard.writeText(memo.text);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Could not copy — select the text manually');
    }
  };

  const deleteMemo = async (memo) => {
    setMemoBusyId(memo.id);
    try {
      await VoiceMemosAPI.remove(memo.id);
      setMemos((prev) => prev.filter((m) => m.id !== memo.id));
    } catch {
      toast.error('Could not delete that memo');
    } finally {
      setMemoBusyId('');
    }
  };

  const accept =
    mode === 'pdf' ? DOCUMENTS_ACCEPT :
    mode === 'analyze' ? ANALYZE_ACCEPT :
    IMAGE_MODES.includes(mode) ? 'image/*' : '*/*';

  const showAttach = ['pdf', ...IMAGE_MODES].includes(mode);
  const attachLabel =
    mode === 'pdf' ? `Attach PDF, DOCX, TXT, or images (max ${MAX_DOCUMENTS})` :
    mode === 'analyze' ? `Attach screenshots or .txt / .eml (max ${MAX_IMAGES})` :
    mode === 'vision' ? `Attach photos (max ${MAX_IMAGES})` :
    mode === 'journal' ? `Attach photos (max ${MAX_IMAGES})` :
    mode === 'story' ? `Reference images (max ${MAX_IMAGES})` :
    mode === 'ad' ? `Reference images (max ${MAX_IMAGES})` :
    mode === 'music_video' ? `Reference images (max ${MAX_IMAGES})` :
    mode === 'chat' ? `Attach photos (max ${MAX_IMAGES})` :
    'Attach file';

  const showPdfButton = mode === 'journal';
  const showAudio = BIG_MODES.includes(mode) && !!onOpenAudio;

  const m = MODE_BY_KEY[mode] || {};

  const sendLabel =
    mode === 'image' ? 'Generate' :
    mode === 'analyze' ? (isAnalyzeFollowup ? 'Send' : 'Analyze') :
    mode === 'journal' ? 'Save entry' :
    mode === 'story' ? 'Write' :
    mode === 'ad' ? 'Write ad' :
    mode === 'music_video' ? 'Design MV' : 'Send';

  const helperLine = (() => {
    if (listening) return dictBusy ? 'Transcribing what you just said\u2026' : 'Listening\u2026 speak now, tap the mic to stop';
    if (sending) {
      if (mode === 'image') return 'Generating image\u2026 this can take ~10s';
      if (mode === 'analyze') return 'Reading carefully\u2026 ~15s';
      if (mode === 'journal') return 'Listening\u2026';
      if (mode === 'story') return 'Drafting\u2026';
      if (mode === 'ad') return 'Writing copy\u2026';
      if (mode === 'music_video') return 'Storyboarding\u2026';
      return 'Thinking\u2026';
    }
    if (BIG_MODES.includes(mode)) return 'Cmd/Ctrl+Enter to send · your text is private to your account.';
    return 'AI can make mistakes \u2014 verify important info.';
  })();

  return (
    <div className="sticky bottom-0 z-20 bg-background/95 backdrop-blur border-t border-border pb-safe">
      {aboveInput && (
        <div className="max-w-3xl mx-auto pt-2">
          {aboveInput}
        </div>
      )}
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-2 sm:py-3">
        {/* Upload progress — Documents room, batches of multiple files */}
        {uploadProgress != null && uploadProgress < 100 && (
          <div className="mb-2" data-testid="composer-upload-progress">
            <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{ width: `${uploadProgress}%`, backgroundColor: 'hsl(var(--gold))' }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Uploading… {uploadProgress}%</p>
          </div>
        )}
        {/* Documents room — chip list for every attached PDF/DOCX/TXT/image file */}
        {docFiles.length > 0 && mode === 'pdf' && (
          <div className="mb-2 flex flex-wrap gap-1.5" data-testid="composer-doc-chips">
            {docFiles.map((f, i) => (
              <div key={`${f.name}-${f.size}-${i}`} className="inline-flex items-center gap-1.5 bg-secondary border border-border rounded-xl px-2.5 py-1 text-xs" data-testid="composer-doc-chip">
                <FileText className="h-3 w-3 shrink-0" />
                <span className="truncate max-w-[10rem]">{f.name}</span>
                <button onClick={() => removeDocFile(i)} aria-label={`Remove ${f.name}`} data-testid="composer-remove-doc-button">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <span className="text-[10px] text-muted-foreground self-center">{docFiles.length}/{MAX_DOCUMENTS}</span>
          </div>
        )}
        {/* Universal photo grid — visible for every image-capable mode */}
        {IMAGE_MODES.includes(mode) && images.length > 0 && (
          <SortableImageGrid
            images={images}
            max={MAX_IMAGES}
            onChange={setImages}
            testId="composer-analyze-images"
          />
        )}
        {pdfFile && mode === 'journal' && (
          <div className="mb-2 inline-flex items-center gap-2 bg-secondary border border-border rounded-xl px-3 py-1.5 text-sm" data-testid="composer-pdf-chip">
            <FileText className="h-3.5 w-3.5" />
            <span className="truncate max-w-[14rem]">{pdfFile.name}</span>
            <button onClick={() => setPdfFile(null)} aria-label="Remove PDF" data-testid="composer-remove-pdf-button">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Single clean input row */}
        <div className="flex items-end gap-2 rounded-2xl border-2 border-input bg-card p-1.5 shadow-sm focus-within:border-[hsl(var(--gold))]/60 transition-colors">
          {showAttach && (
            <>
              <input ref={fileInputRef} type="file" accept={accept}
                     multiple={IMAGE_MODES.includes(mode) || mode === 'pdf'}
                     onChange={onFileChange} className="hidden" data-testid="composer-file-input" />
              <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-10 sm:w-10 shrink-0"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label={attachLabel} title={attachLabel}
                      data-testid="composer-attach-button">
                {mode === 'pdf' ? <Paperclip className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}
              </Button>
            </>
          )}
          {showPdfButton && (
            <>
              <input ref={pdfInputRef} type="file" accept="application/pdf"
                     onChange={onPdfChange} className="hidden" data-testid="composer-pdf-input" />
              <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-10 sm:w-10 shrink-0"
                      onClick={() => pdfInputRef.current?.click()}
                      aria-label="Attach PDF" title="Attach PDF"
                      data-testid="composer-attach-pdf-button">
                <FileText className="h-4 w-4" />
              </Button>
            </>
          )}
          <textarea
            ref={taRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            onPaste={onPaste}
            placeholder={(() => {
              const ph = mode === 'analyze' && isAnalyzeFollowup ? ANALYZE_FOLLOWUP_PLACEHOLDER : PLACEHOLDERS[mode];
              return NARROW && ph ? ph.replace(/\s*\(.*\)\s*$/, '') : ph;
            })()}
            rows={1}
            className="flex-1 resize-none bg-transparent outline-none px-2 py-2 text-base sm:text-[15px] leading-[1.55] min-h-[40px] max-h-[360px] text-foreground placeholder:text-muted-foreground"
            data-testid="composer-textarea"
          />
          <Button variant="ghost" size="icon"
                  className={`h-11 w-11 sm:h-10 sm:w-10 shrink-0 ${listening ? 'bm-mic-listening' : ''}`}
                  onClick={toggleMic}
                  aria-label={listening ? 'Stop live dictation' : 'Start live dictation'}
                  title={listening ? 'Stop live dictation' : 'Live dictation (Emergent-managed speech-to-text)'}
                  data-testid="composer-mic-button">
            {listening
              ? (dictBusy ? <LoaderIcon className="h-4 w-4 animate-spin" /> : <MicOff className="h-4 w-4" />)
              : <Mic className="h-4 w-4" />}
          </Button>
          {showAudio && (
            <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-10 sm:w-10 shrink-0"
                    onClick={onOpenAudio}
                    aria-label="Add audio clip" title="Record or upload an audio clip"
                    data-testid="composer-audio-clip-button">
              <AudioLines className="h-4 w-4" />
            </Button>
          )}
          {showAudio && (
            <Button variant="ghost" size="icon" className="h-11 w-11 sm:h-10 sm:w-10 shrink-0"
                    onClick={openMemos}
                    aria-label="Saved voice memos" title="Saved voice memos — never lose a transcript"
                    data-testid="composer-voice-memos-button">
              <History className="h-4 w-4" />
            </Button>
          )}
          <Button onClick={handleSend} disabled={sending}
                  className="h-11 sm:h-10 rounded-xl px-3 sm:px-4 gap-1.5"
                  data-testid="composer-send-button">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{sendLabel}</span>
          </Button>
        </div>

        <div className="mt-1 sm:mt-1.5 text-[10px] sm:text-[11px] text-muted-foreground text-center flex items-center justify-center gap-2">
          {m.icon && <m.icon className="h-3 w-3" />}
          <span>{helperLine}</span>
        </div>
      </div>

      <Dialog open={memosOpen} onOpenChange={setMemosOpen}>
        <DialogContent className="max-w-md" data-testid="voice-memos-dialog">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Saved voice memos</DialogTitle>
            <DialogDescription>
              Every dictation is backed up here automatically — even if it never made it into a message.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto space-y-2 -mx-1 px-1">
            {memosLoading && (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <LoaderIcon className="h-5 w-5 animate-spin" />
              </div>
            )}
            {!memosLoading && memos.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-8" data-testid="voice-memos-empty">
                No saved memos yet — record or upload a voice clip and it'll show up here.
              </div>
            )}
            {!memosLoading && memos.map((memo) => (
              <div key={memo.id} className="rounded-xl border border-border p-3 space-y-2" data-testid="voice-memo-item">
                <p className="text-sm leading-snug line-clamp-4 whitespace-pre-wrap">{memo.text}</p>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    {memo.created_at ? new Date(memo.created_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}
                    {memo.duration ? ` · ${Math.round(memo.duration)}s` : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => copyMemo(memo)}
                            aria-label="Copy transcript" title="Copy" data-testid="voice-memo-copy-button">
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => insertMemo(memo)}
                            aria-label="Insert into message" title="Insert into message" data-testid="voice-memo-insert-button">
                      <PlusCircle className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteMemo(memo)}
                            disabled={memoBusyId === memo.id}
                            aria-label="Delete memo" title="Delete" data-testid="voice-memo-delete-button">
                      {memoBusyId === memo.id ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
