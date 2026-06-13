import { useRef, useState, useEffect } from 'react';
import {
  Send, Mic, MicOff, Paperclip, X, AudioLines, FileText, Image as ImageIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { MODE_BY_KEY } from '@/lib/modes';

const PLACEHOLDERS = {
  chat: 'Ask anything\u2026 (Shift+Enter for newline)',
  vision: 'What do you want to know about this image?',
  pdf: 'Ask a question about your PDF, or leave blank for a summary',
  image: 'Describe the image you want to generate\u2026',
  analyze: 'Paste a conversation, email, or message\u2026',
  journal: 'Today I\u2026 (text, mic, photo, or document)',
  story: 'Open the scene, paste what you have, or describe what you want next\u2026',
  ad: 'Describe the brand, audience, format, or vibe\u2026 (e.g. \u201c30s TikTok script for an indie coffee brand\u201d)',
  music_video: 'Tell me the song \u2014 title, genre, BPM, lyrics, or just the vibe\u2026',
};

const ANALYZE_ACCEPT = '.txt,.eml,.md,text/plain,message/rfc822';

const BIG_MODES = ['analyze', 'journal', 'story', 'ad', 'music_video'];

export default function Composer({
  mode, sending, onSend, onOpenAudio, storyGenre, seed, aboveInput = null,
}) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [listening, setListening] = useState(false);
  const fileInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const taRef = useRef(null);
  const recogRef = useRef(null);

  // Auto-resize
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const maxHeight = BIG_MODES.includes(mode) ? 360 : 200;
    ta.style.height = Math.min(ta.scrollHeight, maxHeight) + 'px';
  }, [text, mode]);

  // External seed (suggestions, library, get-a-prompt) pre-fills + focuses the input
  useEffect(() => {
    if (!seed || seed.key === undefined) return;
    if (typeof seed.text === 'string') {
      setText(seed.text);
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
  }, [seed?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset attachments on mode change
  useEffect(() => { setFile(null); setPdfFile(null); }, [mode]);

  const handleSend = () => {
    if (sending) return;
    onSend({ text: text.trim(), file, pdf: pdfFile });
    setText('');
    setFile(null);
    setPdfFile(null);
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
    const f = e.target.files?.[0];
    if (!f) return;
    if (mode === 'vision' || mode === 'journal' || mode === 'story') {
      if (!f.type.startsWith('image/')) { toast.error('Please pick an image'); return; }
      setFile(f);
    } else if (mode === 'pdf') {
      if (f.type !== 'application/pdf') { toast.error('Please pick a PDF'); return; }
      setFile(f);
    } else if (mode === 'analyze') {
      try {
        const t = await f.text();
        if (!t.trim()) { toast.error('That file looks empty'); return; }
        setText((prev) => (prev ? prev + '\n\n' : '') + t);
        toast.success(`Loaded ${f.name}`);
      } catch { toast.error('Could not read file'); }
    }
    e.target.value = '';
  };
  const onPdfChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.type !== 'application/pdf') { toast.error('Please pick a PDF'); return; }
    setPdfFile(f);
    e.target.value = '';
  };

  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error('Voice input not supported in this browser'); return; }
    if (listening) { recogRef.current?.stop(); return; }
    const r = new SR();
    r.lang = 'en-US';
    r.interimResults = true;
    r.continuous = BIG_MODES.includes(mode);
    r.onresult = (ev) => {
      let finalT = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalT += ev.results[i][0].transcript + ' ';
      }
      if (finalT) setText((prev) => (prev && !prev.endsWith(' ') ? prev + ' ' : prev) + finalT);
    };
    r.onend = () => setListening(false);
    r.onerror = (e) => { if (e.error !== 'no-speech') toast.error('Voice error: ' + e.error); setListening(false); };
    recogRef.current = r;
    setListening(true);
    r.start();
  };

  const accept =
    mode === 'vision' ? 'image/*' :
    mode === 'pdf' ? 'application/pdf' :
    mode === 'analyze' ? ANALYZE_ACCEPT :
    (mode === 'journal' || mode === 'story' || mode === 'ad' || mode === 'music_video') ? 'image/*' : '*/*';

  const showAttach = ['vision', 'pdf', 'analyze', 'journal', 'story', 'ad', 'music_video'].includes(mode);
  const attachLabel =
    mode === 'vision' ? 'Attach image' :
    mode === 'pdf' ? 'Attach PDF' :
    mode === 'analyze' ? 'Attach .txt / .eml' :
    mode === 'journal' ? 'Attach photo' :
    mode === 'story' ? 'Reference image' :
    mode === 'ad' ? 'Reference image (product, mood board)' :
    mode === 'music_video' ? 'Reference image (mood, frame, artwork)' :
    'Attach file';

  const showPdfButton = mode === 'journal';
  const showAudio = BIG_MODES.includes(mode) && !!onOpenAudio;

  const m = MODE_BY_KEY[mode] || {};

  const sendLabel =
    mode === 'image' ? 'Generate' :
    mode === 'analyze' ? 'Analyze' :
    mode === 'journal' ? 'Save entry' :
    mode === 'story' ? 'Write' :
    mode === 'ad' ? 'Write ad' :
    mode === 'music_video' ? 'Design MV' : 'Send';

  const helperLine = (() => {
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
    <div className="sticky bottom-0 z-20 bg-background/95 backdrop-blur border-t border-border">
      {aboveInput && (
        <div className="max-w-3xl mx-auto pt-2">
          {aboveInput}
        </div>
      )}
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-3">
        {/* Attachment chips */}
        {(file && ['vision', 'pdf', 'journal', 'story'].includes(mode)) && (
          <div className="mb-2 inline-flex items-center gap-2 bg-secondary border border-border rounded-xl px-3 py-1.5 text-sm mr-2" data-testid="composer-file-chip">
            {mode === 'pdf' ? <FileText className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}
            <span className="truncate max-w-[14rem]">{file.name}</span>
            <button onClick={() => setFile(null)} aria-label="Remove attachment" data-testid="composer-remove-file-button">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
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
                     onChange={onFileChange} className="hidden" data-testid="composer-file-input" />
              <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label={attachLabel} title={attachLabel}
                      data-testid="composer-attach-button">
                <Paperclip className="h-4 w-4" />
              </Button>
            </>
          )}
          {showPdfButton && (
            <>
              <input ref={pdfInputRef} type="file" accept="application/pdf"
                     onChange={onPdfChange} className="hidden" data-testid="composer-pdf-input" />
              <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0"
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
            placeholder={PLACEHOLDERS[mode]}
            rows={BIG_MODES.includes(mode) ? 3 : 1}
            className="flex-1 resize-none bg-transparent outline-none px-2 py-2 text-[15px] leading-[1.55] min-h-[40px] max-h-[360px]"
            data-testid="composer-textarea"
          />
          <Button variant="ghost" size="icon"
                  className={`h-10 w-10 shrink-0 ${listening ? 'bm-mic-listening' : ''}`}
                  onClick={toggleMic}
                  aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                  data-testid="composer-mic-button">
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          {showAudio && (
            <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0"
                    onClick={onOpenAudio}
                    aria-label="Add audio clip" title="Record or upload an audio clip"
                    data-testid="composer-audio-clip-button">
              <AudioLines className="h-4 w-4" />
            </Button>
          )}
          <Button onClick={handleSend} disabled={sending}
                  className="h-10 rounded-xl px-3 sm:px-4 gap-1.5"
                  data-testid="composer-send-button">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{sendLabel}</span>
          </Button>
        </div>

        <div className="mt-1.5 text-[11px] text-muted-foreground text-center flex items-center justify-center gap-2">
          {m.icon && <m.icon className="h-3 w-3" />}
          <span>{helperLine}</span>
        </div>
      </div>
    </div>
  );
}
