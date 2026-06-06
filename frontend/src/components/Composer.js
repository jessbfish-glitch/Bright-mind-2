import { useRef, useState, useEffect } from 'react';
import {
  MessageSquare, Image as ImageIcon, FileText, Sparkles, Send, Mic, MicOff, Paperclip, X,
  HeartHandshake, AudioLines,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const PLACEHOLDERS = {
  chat: 'Ask anything\u2026 (Shift+Enter for newline)',
  vision: 'What do you want to know about this image?',
  pdf: 'Ask a question about your PDF, or leave blank for a summary',
  image: 'Describe the image you want to generate\u2026',
  analyze: 'Paste a conversation, email, or message\u2026 (you can also tap the mic to dictate)',
};

const ANALYZE_ACCEPT = '.txt,.eml,.md,text/plain,message/rfc822';

export default function Composer({
  mode, onChangeMode, sending, onSend, imageProvider, onChangeImageProvider, onOpenAudio,
}) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [listening, setListening] = useState(false);
  const fileInputRef = useRef(null);
  const taRef = useRef(null);
  const recogRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    const maxHeight = mode === 'analyze' ? 360 : 200;
    ta.style.height = Math.min(ta.scrollHeight, maxHeight) + 'px';
  }, [text, mode]);

  // Clear attachment when mode changes (analyze ingests file as text, so no chip)
  useEffect(() => {
    setFile(null);
  }, [mode]);

  const handleSend = () => {
    if (sending) return;
    onSend({ text: text.trim(), file });
    setText('');
    setFile(null);
    if (taRef.current) taRef.current.style.height = 'auto';
  };

  const onKey = (e) => {
    // In analyze mode, allow plain Enter for newlines; Ctrl/Cmd+Enter sends.
    if (mode === 'analyze') {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        handleSend();
      }
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const pickFile = () => fileInputRef.current?.click();

  const onFileChange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (mode === 'vision') {
      if (!f.type.startsWith('image/')) { toast.error('Please pick an image'); return; }
      setFile(f);
    } else if (mode === 'pdf') {
      if (f.type !== 'application/pdf') { toast.error('Please pick a PDF'); return; }
      setFile(f);
    } else if (mode === 'analyze') {
      // Read text content and append to textarea
      try {
        const t = await f.text();
        if (!t.trim()) { toast.error('That file looks empty'); return; }
        setText((prev) => (prev ? prev + '\n\n' : '') + t);
        toast.success(`Loaded ${f.name}`);
      } catch (err) {
        toast.error('Could not read file');
      }
    }
    e.target.value = '';
  };

  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error('Voice input not supported in this browser'); return; }
    if (listening) {
      recogRef.current?.stop();
      return;
    }
    const r = new SR();
    r.lang = 'en-US';
    r.interimResults = true;
    // In analyze mode, use continuous to capture longer dictations.
    r.continuous = mode === 'analyze';
    let appended = '';
    r.onresult = (ev) => {
      let finalT = '';
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalT += t + ' ';
        else interim += t;
      }
      if (finalT) {
        appended += finalT;
        setText((prev) => {
          const base = prev.endsWith(' ') || prev === '' ? prev : prev + ' ';
          return base + finalT;
        });
      } else if (interim && mode !== 'analyze') {
        // Show interim only in short modes
        setText((prev) => prev + (appended ? '' : '') + ''); // no-op, keep silent for analyze
      }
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
    mode === 'analyze' ? ANALYZE_ACCEPT : '*/*';

  const showAttach = mode === 'vision' || mode === 'pdf' || mode === 'analyze';
  const attachLabel =
    mode === 'vision' ? 'Attach image' :
    mode === 'pdf' ? 'Attach PDF' :
    'Attach .txt / .eml';

  const sendLabel = mode === 'image' ? 'Generate' : mode === 'analyze' ? 'Analyze' : 'Send';

  return (
    <div className="sticky bottom-0 z-20 bg-background/90 backdrop-blur border-t border-border">
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-3">
        {/* Mode tabs */}
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <Tabs value={mode} onValueChange={onChangeMode} className="w-auto">
            <TabsList className="rounded-2xl bg-secondary p-1 h-auto flex-wrap" data-testid="composer-mode-tabs">
              <TabsTrigger value="chat" className="rounded-xl gap-1.5 px-3 py-1.5 text-xs sm:text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="mode-tab-chat">
                <MessageSquare className="h-3.5 w-3.5" /> Chat
              </TabsTrigger>
              <TabsTrigger value="analyze" className="rounded-xl gap-1.5 px-3 py-1.5 text-xs sm:text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="mode-tab-analyze">
                <HeartHandshake className="h-3.5 w-3.5" /> Analyze
              </TabsTrigger>
              <TabsTrigger value="vision" className="rounded-xl gap-1.5 px-3 py-1.5 text-xs sm:text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="mode-tab-vision">
                <ImageIcon className="h-3.5 w-3.5" /> Vision
              </TabsTrigger>
              <TabsTrigger value="pdf" className="rounded-xl gap-1.5 px-3 py-1.5 text-xs sm:text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="mode-tab-pdf">
                <FileText className="h-3.5 w-3.5" /> PDF
              </TabsTrigger>
              <TabsTrigger value="image" className="rounded-xl gap-1.5 px-3 py-1.5 text-xs sm:text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm" data-testid="mode-tab-image">
                <Sparkles className="h-3.5 w-3.5" /> Image
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {mode === 'image' && (
            <Select value={imageProvider} onValueChange={onChangeImageProvider}>
              <SelectTrigger className="h-9 rounded-xl w-[170px] text-xs" data-testid="image-provider-picker">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai">OpenAI gpt-image-1</SelectItem>
                <SelectItem value="gemini">Gemini Nano Banana</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Vision/PDF attachment chip */}
        {file && (mode === 'vision' || mode === 'pdf') && (
          <div className="mb-2 inline-flex items-center gap-2 bg-secondary border border-border rounded-xl px-3 py-1.5 text-sm" data-testid="composer-file-chip">
            {mode === 'vision' ? <ImageIcon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
            <span className="truncate max-w-[16rem]">{file.name}</span>
            <button onClick={() => setFile(null)} aria-label="Remove attachment" data-testid="composer-remove-file-button">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Helper line for analyze mode */}
        {mode === 'analyze' && (
          <div className="mb-2 text-xs text-muted-foreground">
            Paste any conversation, email, or message. We'll surface intent, healthy vs unhealthy patterns, and how you could respond.
          </div>
        )}

        {/* Input row */}
        <div className="flex items-end gap-2 rounded-2xl border border-input bg-background p-1.5 shadow-sm">
          {showAttach && (
            <>
              <input
                ref={fileInputRef} type="file" accept={accept}
                onChange={onFileChange} className="hidden"
                data-testid="composer-file-input"
              />
              <Button
                variant="ghost" size="icon"
                className="h-10 w-10 shrink-0"
                onClick={pickFile}
                aria-label={attachLabel}
                title={attachLabel}
                data-testid="composer-attach-button"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
            </>
          )}
          <textarea
            ref={taRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKey}
            placeholder={PLACEHOLDERS[mode]}
            rows={mode === 'analyze' ? 4 : 1}
            className="flex-1 resize-none bg-transparent outline-none px-2 py-2 text-[15px] leading-[1.55] min-h-[40px] max-h-[360px]"
            data-testid="composer-textarea"
          />
          <Button
            variant="ghost" size="icon"
            className={`h-10 w-10 shrink-0 ${listening ? 'bm-mic-listening' : ''}`}
            onClick={toggleMic}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            data-testid="composer-mic-button"
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          {mode === 'analyze' && onOpenAudio && (
            <Button
              variant="ghost" size="icon"
              className="h-10 w-10 shrink-0"
              onClick={onOpenAudio}
              aria-label="Add audio clip"
              title="Record or upload an audio clip"
              data-testid="composer-audio-clip-button"
            >
              <AudioLines className="h-4 w-4" />
            </Button>
          )}
          <Button
            onClick={handleSend}
            disabled={sending}
            className="h-10 rounded-xl px-3 sm:px-4 gap-1.5"
            data-testid="composer-send-button"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{sendLabel}</span>
          </Button>
        </div>

        <div className="mt-1.5 text-[11px] text-muted-foreground text-center">
          {sending
            ? (mode === 'image' ? 'Generating image\u2026 this can take ~10s'
              : mode === 'analyze' ? 'Reading carefully\u2026 this can take ~15s'
              : 'Thinking\u2026')
            : mode === 'analyze'
              ? 'Press Cmd/Ctrl+Enter to analyze. Your text is private to your account.'
              : 'AI can make mistakes \u2014 verify important info.'}
        </div>
      </div>
    </div>
  );
}
