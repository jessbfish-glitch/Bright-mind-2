/**
 * StudioCanvasChat — reusable canvas + chat block for standalone studio outputs.
 *
 * Wraps a generated piece of markdown text as a "canvas" the user can:
 *   1. View (rendered markdown)
 *   2. Edit inline (textarea)
 *   3. Refine via back-and-forth chat with the AI
 *   4. Accept AI-proposed revisions ("Apply to canvas")
 *
 * Props:
 *   - kind:           studio kind id (e.g. 'star_chart', 'spirit_quiz', 'song_poetry')
 *   - title:          display title above the canvas (optional)
 *   - canvas:         current canvas markdown (controlled)
 *   - onCanvasChange: (newCanvas: string) => void
 *   - storageKey:     optional localStorage key to persist chat thread + edits
 *   - emptyHint:      optional text shown when canvas is empty
 *   - accentVar:      CSS var for the canvas accent (default 'gold-bright')
 *   - testId:         optional data-testid root
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Pencil, Save, X, MessageCircle, Sparkles, Send, Loader2, ArrowDownToLine,
  Check, RotateCcw, Trash2, ChevronDown, ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { Markdown } from '@/components/Markdown';
import { SpeechControls } from '@/components/SpeechControls';
import { QuickShareButton } from '@/components/QuickShareButton';
import { StudioAPI } from '@/lib/api';
import { secureGet, secureSet } from '@/lib/secureStorage';

const ROLE_LABEL = { user: 'You', assistant: 'BrightMind' };

export function StudioCanvasChat({
  kind,
  title = 'Working canvas',
  canvas,
  onCanvasChange,
  storageKey,
  emptyHint = '',
  accentVar = 'gold-bright',
  testId = 'studio-canvas-chat',
}) {
  // Edit-mode state
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(canvas || '');

  // Chat thread state
  const [messages, setMessages] = useState([]); // {role, text, proposedCanvas?: string}
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Stable session id per (kind + storageKey) so the LLM can keep context
  const sessionId = useMemo(
    () => storageKey ? `studio:${kind}:${storageKey}` : `studio:${kind}:${Math.random().toString(36).slice(2, 10)}`,
    [kind, storageKey],
  );

  // Load persisted thread once when storageKey changes. Threads are
  // encrypted at rest (see lib/secureStorage.js) — this transparently reads
  // legacy plaintext too, and the very next save (below) re-writes it
  // encrypted, migrating it silently.
  useEffect(() => {
    if (!storageKey) return;
    let cancelled = false;
    (async () => {
      try {
        const raw = await secureGet(`scc:${storageKey}`);
        if (cancelled || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.messages)) {
          // Back-fill stable ids for any older messages saved before this change
          let counter = 0;
          const ensureId = () => {
            counter += 1;
            return (typeof crypto !== 'undefined' && crypto.randomUUID)
              ? crypto.randomUUID()
              : `m-load-${Date.now()}-${counter}`;
          };
          setMessages(parsed.messages.map(m => m.id ? m : { ...m, id: ensureId() }));
        }
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn(`[canvas-chat] failed to load thread "${storageKey}":`, err);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [storageKey]);

  // Persist thread when it changes (encrypted at rest).
  useEffect(() => {
    if (!storageKey) return;
    secureSet(`scc:${storageKey}`, JSON.stringify({ messages })).catch((err) => {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`[canvas-chat] failed to persist thread "${storageKey}":`, err);
      }
    });
  }, [messages, storageKey]);

  // Keep draft in sync when canvas changes from outside
  useEffect(() => {
    if (!editing) setDraft(canvas || '');
  }, [canvas, editing]);

  // Auto-scroll thread on new message
  const threadRef = useRef(null);
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages, sending]);

  // ─── Edit actions ───────────────────────────────────────────
  const startEdit = () => { setDraft(canvas || ''); setEditing(true); };
  const cancelEdit = () => { setEditing(false); setDraft(canvas || ''); };
  const saveEdit = () => {
    onCanvasChange?.(draft);
    setEditing(false);
    toast.success('Canvas updated');
  };

  // ─── Chat actions ───────────────────────────────────────────
  // Stable id generator for chat messages (used as React `key`).
  // crypto.randomUUID is widely available; we fall back to a counter-based id.
  const idCounterRef = useRef(0);
  const makeMsgId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    idCounterRef.current += 1;
    return `m-${Date.now()}-${idCounterRef.current}`;
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    if (sending) return;
    const nextUserMsg = { id: makeMsgId(), role: 'user', text };
    setMessages((m) => [...m, nextUserMsg]);
    setInput('');
    setSending(true);
    try {
      const { data } = await StudioAPI.refine({
        kind,
        canvas_text: canvas || '',
        messages: messages.map(({ role, text }) => ({ role, text })),
        user_message: text,
        session_id: sessionId,
      });
      const assistantMsg = {
        id: makeMsgId(),
        role: 'assistant',
        text: data.assistant_message || '',
        proposedCanvas: data.updated_canvas || null,
      };
      setMessages((m) => [...m, assistantMsg]);
    } catch (e) {
      const detail = e?.response?.data?.detail || e?.message || 'Refine failed';
      toast.error(detail);
      setMessages((m) => [...m, {
        id: makeMsgId(),
        role: 'assistant',
        text: `_Error: ${detail}_`,
      }]);
    } finally {
      setSending(false);
    }
  };

  const applyRevision = (proposedCanvas) => {
    if (!proposedCanvas) return;
    onCanvasChange?.(proposedCanvas);
    toast.success('Applied to canvas');
  };

  const clearThread = () => {
    if (messages.length === 0) return;
    if (!window.confirm('Clear the chat thread for this canvas?')) return;
    setMessages([]);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      sendMessage();
    }
  };

  const accent = `hsl(var(--${accentVar}))`;
  const hasCanvas = (canvas || '').trim().length > 0;

  return (
    <Card data-testid={testId} className="overflow-hidden">
      {/* Header */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <Sparkles className="h-4 w-4" style={{ color: accent }} />
              {title}
            </CardTitle>
            <CardDescription className="text-xs">
              Edit the text directly, or chat with BrightMind to refine it together.
            </CardDescription>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {hasCanvas && !editing && (
              <QuickShareButton title={title} content={canvas} source={kind} testId={`${testId}-share`} />
            )}
            {hasCanvas && !editing && (
              <SpeechControls
                text={canvas}
                testId={`${testId}-speech`}
                accentVar={accentVar}
              />
            )}
            {!editing && hasCanvas && (
              <Button
                variant="outline"
                size="sm"
                onClick={startEdit}
                className="h-8 gap-1.5"
                data-testid={`${testId}-edit-btn`}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
            {editing && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={cancelEdit}
                  className="h-8 gap-1.5"
                  data-testid={`${testId}-cancel-edit-btn`}
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={saveEdit}
                  className="h-8 gap-1.5"
                  style={{ backgroundColor: accent, color: '#000' }}
                  data-testid={`${testId}-save-edit-btn`}
                >
                  <Save className="h-3.5 w-3.5" /> Save
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>

      {/* Canvas body */}
      <CardContent className="space-y-4">
        <div
          className="rounded-xl border-2 p-4 bg-card/40"
          style={{ borderColor: `${accent}` }}
          data-testid={`${testId}-canvas`}
        >
          {editing ? (
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={Math.min(28, Math.max(10, (draft?.split('\n').length || 10)))}
              className="font-mono text-sm leading-relaxed bg-background"
              data-testid={`${testId}-edit-textarea`}
              placeholder="Write or paste your draft here…"
              spellCheck
            />
          ) : hasCanvas ? (
            <div className="prose prose-sm max-w-none dark:prose-invert leading-relaxed">
              <Markdown content={canvas} />
            </div>
          ) : (
            <div className="text-center text-sm text-muted-foreground py-8" data-testid={`${testId}-empty`}>
              {emptyHint || 'No content yet.'}
            </div>
          )}
        </div>

        {/* Chat thread */}
        <div className="rounded-xl border border-border bg-muted/20">
          {/* Thread header */}
          <button
            onClick={() => setCollapsed(c => !c)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-left hover:bg-muted/40 rounded-t-xl"
            data-testid={`${testId}-thread-toggle`}
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Refine in chat
              </span>
              {messages.length > 0 && (
                <Badge variant="outline" className="text-[10px] h-5">
                  {messages.length}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {messages.length > 0 && !collapsed && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => { e.stopPropagation(); clearThread(); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); clearThread(); } }}
                  className="text-muted-foreground hover:text-foreground p-1 rounded cursor-pointer"
                  data-testid={`${testId}-clear-thread`}
                  title="Clear thread"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </span>
              )}
              {collapsed
                ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                : <ChevronUp   className="h-3.5 w-3.5 text-muted-foreground" />}
            </div>
          </button>

          {!collapsed && (
            <div className="border-t border-border">
              {/* Messages */}
              <div
                ref={threadRef}
                className="max-h-[360px] overflow-y-auto px-3.5 py-3 space-y-3"
                data-testid={`${testId}-thread`}
              >
                {messages.length === 0 && !sending && (
                  <div className="text-center text-xs text-muted-foreground py-6" data-testid={`${testId}-thread-empty`}>
                    Ask BrightMind to rewrite, expand, shorten, change tone, explain a section,
                    add a stanza, soften a line — anything. Use <kbd className="px-1 py-0.5 border border-border rounded text-[10px]">⌘/Ctrl + Enter</kbd> to send.
                  </div>
                )}
                {messages.map((m, i) => (
                  <div
                    key={m.id || `legacy-${i}`}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                    data-testid={`${testId}-msg-${i}`}
                  >
                    <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                      {ROLE_LABEL[m.role] || m.role}
                    </div>
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-foreground text-background'
                          : 'bg-card border border-border'
                      }`}
                    >
                      {m.role === 'assistant' ? (
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                          <Markdown content={m.text} />
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap">{m.text}</div>
                      )}
                    </div>
                    {m.role === 'assistant' && m.proposedCanvas && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => applyRevision(m.proposedCanvas)}
                        className="mt-1.5 h-7 gap-1.5 text-[11px]"
                        style={{ borderColor: accent, color: accent }}
                        data-testid={`${testId}-apply-${i}`}
                      >
                        <ArrowDownToLine className="h-3 w-3" /> Apply to canvas
                      </Button>
                    )}
                  </div>
                ))}
                {sending && (
                  <div className="flex items-start gap-2" data-testid={`${testId}-sending`}>
                    <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      BrightMind
                    </div>
                    <div className="bg-card border border-border rounded-2xl px-3.5 py-2.5 text-sm flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Thinking…
                    </div>
                  </div>
                )}
              </div>

              {/* Composer */}
              <div className="border-t border-border p-2.5 flex items-end gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder={
                    hasCanvas
                      ? 'Ask for a tweak, a question about a section, or a full rewrite…'
                      : 'Generate something first, then refine it here.'
                  }
                  rows={2}
                  className="resize-none text-sm bg-background"
                  disabled={sending || !hasCanvas}
                  data-testid={`${testId}-composer-input`}
                />
                <Button
                  onClick={sendMessage}
                  disabled={sending || !input.trim() || !hasCanvas}
                  className="h-10 gap-1.5"
                  style={{ backgroundColor: accent, color: '#000' }}
                  data-testid={`${testId}-send-btn`}
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default StudioCanvasChat;
