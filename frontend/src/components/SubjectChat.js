/**
 * SubjectChat — a full-width "ask about this" command bar, NOT a boxed
 * studio card. Docks to the bottom of whatever it's placed in (a page, or a
 * scrollable dialog panel) as a slim composer bar, and expands upward into a
 * short focused thread when the user starts typing.
 *
 * Always carries the user's cross-app Memory Profile + growth persona
 * (same as every studio) PLUS a specific `subjectContext` block so the AI
 * stays anchored to exactly what's on screen (a person, a report) — see
 * backend `POST /api/subject-chat` / `chat_subject()`.
 *
 * Thread history persists per `storageKey` (encrypted at rest via
 * lib/secureStorage.js) so revisiting the same person/report later picks the
 * conversation back up.
 *
 * Props:
 *   - subjectType:    short machine key, e.g. 'person' | 'selfimprovement_report'
 *   - subjectLabel:   human label shown in the chip, e.g. a person's name
 *   - subjectContext: free-text context specific to this subject (notes,
 *                      report content, etc.) sent to the backend every turn
 *   - storageKey:      stable key for persisting this thread (omit to disable persistence)
 *   - accent:          full CSS color value for the accent (e.g. 'hsl(var(--gold))'
 *                       or 'var(--studio-accent)'); defaults to the app's gold accent
 *   - placeholder:      composer placeholder override
 *   - testId:           data-testid root (default 'subject-chat')
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  MessageCircle, Send, Loader2, ChevronDown, ChevronUp, X, ArrowDown, Sparkles,
} from 'lucide-react';
import { Markdown } from '@/components/Markdown';
import { SubjectChatAPI } from '@/lib/api';
import { secureGet, secureSet } from '@/lib/secureStorage';

const ROLE_LABEL = { user: 'You', assistant: 'BrightMind' };

export function SubjectChat({
  subjectType,
  subjectLabel,
  subjectContext = '',
  storageKey,
  accent = 'hsl(var(--gold))',
  placeholder,
  testId = 'subject-chat',
  className = '',
}) {
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState([]); // {id, role, text}
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [showJump, setShowJump] = useState(false);
  const [convId, setConvId] = useState(null);

  const sessionId = useMemo(
    () => (storageKey ? `subject:${subjectType}:${storageKey}` : `subject:${subjectType}:${Math.random().toString(36).slice(2, 10)}`),
    [subjectType, storageKey],
  );

  const textareaRef = useRef(null);
  const threadRef = useRef(null);
  const barRef = useRef(null);

  // Load persisted thread (encrypted at rest).
  useEffect(() => {
    if (!storageKey) return undefined;
    let cancelled = false;
    (async () => {
      const raw = await secureGet(`sc:${sessionId}`);
      if (cancelled || !raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.messages) && parsed.messages.length) {
          setMessages(parsed.messages);
          setConvId(parsed.convId || null);
          setExpanded(true);
        }
      } catch { /* ignore corrupt cache */ }
    })();
    return () => { cancelled = true; };
  }, [sessionId, storageKey]);

  // Persist thread on change.
  useEffect(() => {
    if (!storageKey) return;
    secureSet(`sc:${sessionId}`, JSON.stringify({ messages, convId })).catch(() => {});
  }, [messages, convId, sessionId, storageKey]);

  // Auto-grow the textarea (cap height).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(160, el.scrollHeight)}px`;
  }, [input]);

  // Auto-scroll thread to bottom on new messages, unless user scrolled up.
  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (nearBottom) {
      el.scrollTop = el.scrollHeight;
      setShowJump(false);
    } else if (messages.length) {
      setShowJump(true);
    }
  }, [messages, sending]);

  const onThreadScroll = () => {
    const el = threadRef.current;
    if (!el) return;
    setShowJump(el.scrollHeight - el.scrollTop - el.clientHeight > 80);
  };

  const jumpToLatest = () => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    setShowJump(false);
  };

  const makeMsgId = () => (typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setError('');
    const userMsg = { id: makeMsgId(), role: 'user', text };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setSending(true);
    try {
      const { data } = await SubjectChatAPI.send({
        subject_type: subjectType,
        subject_label: subjectLabel,
        subject_context: subjectContext,
        messages: messages.map(({ role, text: t }) => ({ role, text: t })),
        user_message: text,
        session_id: sessionId,
        conversation_id: convId,
      });
      if (data.conversation_id) setConvId(data.conversation_id);
      setMessages((m) => [...m, { id: makeMsgId(), role: 'assistant', text: data.assistant_message || '' }]);
    } catch (e) {
      const detail = e?.response?.data?.detail || e?.message || 'Could not send that — try again';
      setError(detail);
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    } else if (e.key === 'Escape' && !input.trim() && messages.length === 0) {
      setExpanded(false);
    }
  };

  const clearThread = () => {
    if (messages.length === 0) { setExpanded(false); return; }
    if (!window.confirm('Clear this conversation?')) return;
    setMessages([]);
    setConvId(null);
  };

  // `accent` comes straight from props (default 'hsl(var(--gold))').

  return (
    <div
      ref={barRef}
      className={`sticky bottom-0 z-40 w-full ${className}`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      data-testid={testId}
    >
      {/* gold hairline — consistent with Personal Library's premium top/bottom bars */}
      <div aria-hidden className="h-px w-full" style={{ backgroundColor: accent, opacity: 0.4 }} />

      <div
        className="w-full border-t border-border bg-background/92 backdrop-blur supports-[backdrop-filter]:bg-background/75"
      >
        {/* Expanded thread panel */}
        {expanded && (
          <div className="relative border-b border-border">
            <div
              ref={threadRef}
              onScroll={onThreadScroll}
              className="max-h-[45vh] md:max-h-[55vh] overflow-y-auto px-3.5 py-3 space-y-3"
              role="log"
              aria-live="polite"
              data-testid={`${testId}-thread`}
            >
              {messages.length === 0 && !sending && (
                <div className="text-center text-xs text-muted-foreground py-6" data-testid={`${testId}-thread-empty`}>
                  <Sparkles className="h-4 w-4 mx-auto mb-1.5 opacity-60" style={{ color: accent }} />
                  Ask anything specifically about {subjectLabel}.
                </div>
              )}
              {messages.map((m, i) => (
                <div
                  key={m.id || i}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  data-testid={`${testId}-msg-${i}`}
                >
                  <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                    {ROLE_LABEL[m.role] || m.role}
                  </div>
                  <div
                    className={m.role === 'user'
                      ? 'ml-auto max-w-[85%] rounded-2xl bg-foreground text-background px-3 py-2 text-sm shadow-sm'
                      : 'mr-auto max-w-[85%] rounded-2xl bg-card text-card-foreground border border-border px-3 py-2 text-sm'}
                  >
                    {m.role === 'assistant' ? (
                      <div className="prose prose-sm max-w-none dark:prose-invert">
                        <Markdown content={m.text} />
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{m.text}</div>
                    )}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex items-start gap-2" data-testid={`${testId}-sending`}>
                  <div className="bg-card border border-border rounded-2xl px-3.5 py-2.5 text-sm flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Thinking…
                  </div>
                </div>
              )}
            </div>
            {showJump && (
              <button
                type="button"
                onClick={jumpToLatest}
                className="absolute bottom-2 right-3 h-7 px-2.5 rounded-full text-[11px] flex items-center gap-1 shadow-sm border border-border bg-card/95"
                style={{ color: accent }}
                data-testid={`${testId}-jump-to-latest-button`}
              >
                <ArrowDown className="h-3 w-3" /> Jump to latest
              </button>
            )}
            {convId && messages.length > 0 && (
              <Link to={`/c/${convId}`} className="block px-3.5 pb-2 text-[11px] text-muted-foreground hover:text-foreground underline-offset-2 hover:underline" data-testid={`${testId}-saved-link`}>
                Saved to your history — open as a full chat
              </Link>
            )}
            {error && (
              <p className="px-3.5 pb-2 text-xs text-destructive" data-testid={`${testId}-error`}>
                {error}
              </p>
            )}
          </div>
        )}

        {/* Composer bar */}
        <div className="flex items-end gap-2 px-3 py-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="shrink-0 flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-medium border border-border bg-card/60 hover:bg-card transition-colors duration-150"
            style={{ color: accent }}
            title={expanded ? 'Collapse' : 'Expand'}
            data-testid={expanded ? `${testId}-collapse-button` : `${testId}-expand-button`}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline max-w-[140px] truncate">Ask about {subjectLabel}</span>
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>

          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => setExpanded(true)}
            onKeyDown={onKeyDown}
            placeholder={placeholder || `Ask anything about ${subjectLabel}…`}
            rows={1}
            aria-label={`Ask about ${subjectLabel}`}
            className="resize-none text-sm bg-card/60 min-h-9 py-2"
            data-testid={`${testId}-composer-textarea`}
          />

          {expanded && messages.length > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={clearThread}
                  className="shrink-0 h-9 w-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground transition-colors duration-150"
                  data-testid={`${testId}-clear-button`}
                  aria-label="Clear conversation"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Clear conversation</TooltipContent>
            </Tooltip>
          )}

          <Button
            onClick={send}
            disabled={sending || !input.trim()}
            className="h-9 shrink-0 gap-1.5"
            style={{ backgroundColor: accent, color: '#000' }}
            data-testid={`${testId}-send-button`}
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default SubjectChat;
