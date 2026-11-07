import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User as UserIcon, FileText, Download, Sparkles, Wand2,
  Pencil, Check, X, Replace, Copy, Edit3, UserPlus, ArrowUpRight, Loader2, Boxes as BoxesIcon,
} from 'lucide-react';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { MessagesAPI, ConvAPI } from '@/lib/api';
import { parseSuggestions, suggestionsForMode } from '@/lib/suggestions';
import SuggestionChips from '@/components/SuggestionChips';
import Workshop3DParts, { parseCutList } from '@/components/Workshop3DParts';

// PersonMentionChip — surfaces when a studio's reply mentions a name that
// matches an existing Contact (detected server-side, no extra LLM call).
// Lets the user jump to that person's Self-Improvement "People" profile, or
// link this whole conversation to them, without any auto-linking happening
// silently (per "suggest, don't auto-link" requirement).
function PersonMentionChip({ mention, conversationId }) {
  const nav = useNavigate();
  const [linking, setLinking] = useState(false);
  const [linked, setLinked] = useState(false);

  const linkConversation = async () => {
    if (!conversationId) return;
    setLinking(true);
    try {
      await ConvAPI.update(conversationId, { contact_id: mention.contact_id });
      setLinked(true);
      toast.success(`Linked this chat to ${mention.name}`);
    } catch {
      toast.error('Could not link this conversation');
    } finally {
      setLinking(false);
    }
  };

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/60 pl-2.5 pr-1 py-1 text-xs"
      data-testid={`person-mention-chip-${mention.contact_id}`}
    >
      <UserPlus className="h-3 w-3 text-muted-foreground shrink-0" />
      <span className="text-muted-foreground">Mentioned:</span>
      <span className="font-medium">{mention.name}</span>
      <button
        type="button"
        onClick={() => nav(`/people?contact=${mention.contact_id}`)}
        className="ml-1 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 hover:bg-background/80 hover:text-foreground"
        title={`View ${mention.name}'s profile`}
        data-testid={`person-mention-view-${mention.contact_id}`}
      >
        View <ArrowUpRight className="h-2.5 w-2.5" />
      </button>
      {!linked ? (
        <button
          type="button"
          onClick={linkConversation}
          disabled={linking}
          className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 hover:bg-background/80 hover:text-foreground disabled:opacity-60"
          title="Link this conversation to them"
          data-testid={`person-mention-link-${mention.contact_id}`}
        >
          {linking ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : 'Link chat'}
        </button>
      ) : (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-muted-foreground">
          <Check className="h-2.5 w-2.5" /> Linked
        </span>
      )}
    </div>
  );
}

function extractIllustrationPrompts(text) {
  if (!text) return [];
  const out = [];
  const re = /Illustration prompt:\s*(.+?)(?=\n(?:[-*]|##|\n)|$)/gis;
  let m;
  while ((m = re.exec(text)) !== null) {
    const p = (m[1] || '').trim().replace(/\s+/g, ' ').replace(/[*_`>]+$/, '').trim();
    if (p && p.length > 8 && p.length < 1200) out.push(p);
  }
  return out.slice(0, 5);
}

export function MessageBubble({
  msg, onIllustrate, onMessageUpdated, onRenameThroughout, onSuggestionPick,
}) {
  const isUser = msg.role === 'user';
  const isAssistant = msg.role === 'assistant';

  // Strip the suggestions block from the rendered text; show chips separately.
  // suggestionsForMode pads with the FALLBACK_SUGGESTIONS bank if the LLM
  // produced fewer than 15 contextual ones, so the chip row always reaches
  // the user's required minimum.
  const { cleanText, suggestions } = useMemo(
    () => isAssistant ? suggestionsForMode(msg.text, msg.mode) : { cleanText: msg.text, suggestions: [] },
    [msg.text, msg.mode, isAssistant]
  );

  const promptsAvail = useMemo(
    () => (isAssistant && (msg.mode === 'story' || msg.mode === 'journal')
      ? extractIllustrationPrompts(cleanText)
      : []),
    [cleanText, msg.mode, isAssistant]
  );
  const cutListParts = useMemo(
    () => (isAssistant ? parseCutList(cleanText) : []),
    [cleanText, isAssistant]
  );
  const [view3dOpen, setView3dOpen] = useState(false);
  const [busyIdx, setBusyIdx] = useState(null);

  // Inline edit state
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const bubbleRef = useRef(null);
  const textareaRef = useRef(null);

  // Selection toolbar
  const [selectionTool, setSelectionTool] = useState(null); // { x, y, text }

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      const ta = textareaRef.current;
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 600) + 'px';
    }
  }, [editing]);

  const startEdit = () => {
    setDraft(cleanText || msg.text || '');
    setEditing(true);
  };

  const cancelEdit = () => {
    setDraft('');
    setEditing(false);
  };

  const saveEdit = async () => {
    const newText = draft.trim();
    if (!newText) { toast.error('Text cannot be empty'); return; }
    if (newText === (cleanText || msg.text || '').trim()) {
      setEditing(false);
      return;
    }
    setSavingEdit(true);
    try {
      // Preserve any suggestions block at the end of the original message.
      const originalSuggestionsMatch = (msg.text || '').match(/\n?<!--\s*bm-suggestions[\s\S]*?-->\s*$/i);
      const fullText = originalSuggestionsMatch ? `${newText}\n${originalSuggestionsMatch[0].trimStart()}` : newText;
      const { data } = await MessagesAPI.edit(msg.id, fullText);
      onMessageUpdated && onMessageUpdated(data);
      toast.success('Message updated');
      setEditing(false);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save edit');
    } finally {
      setSavingEdit(false);
    }
  };

  const triggerIllu = async (idx, prompt) => {
    if (!onIllustrate) return;
    setBusyIdx(idx);
    try { await onIllustrate(prompt); } finally { setBusyIdx(null); }
  };

  // Track mouseup inside bubble to detect selection
  const handleMouseUp = (e) => {
    if (editing) return;
    const sel = window.getSelection?.();
    const txt = sel?.toString?.().trim();
    if (!txt || txt.length < 1 || txt.length > 200) {
      setSelectionTool(null);
      return;
    }
    // Verify the selection is within this bubble
    if (!bubbleRef.current) return;
    const range = sel.rangeCount ? sel.getRangeAt(0) : null;
    if (range && !bubbleRef.current.contains(range.commonAncestorContainer)) {
      setSelectionTool(null);
      return;
    }
    setSelectionTool({ x: e.clientX, y: e.clientY, text: txt });
  };

  const closeSelectionTool = () => {
    setSelectionTool(null);
    window.getSelection?.()?.removeAllRanges?.();
  };

  const copySelection = async () => {
    if (!selectionTool) return;
    try {
      await navigator.clipboard.writeText(selectionTool.text);
      toast.success('Copied');
    } catch { toast.error('Copy failed'); }
    closeSelectionTool();
  };

  const renameThroughout = () => {
    if (!selectionTool || !onRenameThroughout) return;
    onRenameThroughout({
      find: selectionTool.text,
      anchor: { x: selectionTool.x, y: selectionTool.y },
    });
    closeSelectionTool();
  };

  const askAboutSelection = () => {
    if (!selectionTool || !onSuggestionPick) return;
    onSuggestionPick(`About "${selectionTool.text}": `);
    closeSelectionTool();
  };

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
         data-testid="chat-message" data-role={msg.role} data-mode={msg.mode || ''}>
      <div className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center border overflow-hidden ${
        isUser ? 'bg-secondary border-border' : 'bg-white/10 backdrop-blur-md ring-1 ring-white/15 border-transparent'
      }`}>
        {isUser ? <UserIcon className="h-4 w-4" /> : <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-6 w-6 object-contain" data-testid="assistant-avatar-logo" />}
      </div>
      <div className={`max-w-[85%] sm:max-w-[78%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-2 min-w-0`}>
        {(cleanText || (isUser && msg.text)) ? (
          <div
            ref={bubbleRef}
            onMouseUp={handleMouseUp}
            className={`group relative rounded-2xl border border-border px-4 py-3 ${
              isUser ? 'bg-secondary' : 'bg-card'
            }`}
          >
            {/* Edit pencil (assistant only) */}
            {isAssistant && !editing && (
              <button
                type="button"
                onClick={startEdit}
                title="Edit this response"
                aria-label="Edit"
                className="absolute top-2 right-2 h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-secondary hover:text-foreground transition-opacity"
                data-testid={`message-edit-button-${msg.id}`}
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}

            {editing ? (
              <div className="space-y-2" data-testid={`message-edit-form-${msg.id}`}>
                <Textarea
                  ref={textareaRef}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (e.target.style) {
                      e.target.style.height = 'auto';
                      e.target.style.height = Math.min(e.target.scrollHeight, 600) + 'px';
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') { e.preventDefault(); cancelEdit(); }
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); saveEdit(); }
                  }}
                  rows={Math.min(20, Math.max(3, (draft.match(/\n/g) || []).length + 2))}
                  className="text-[15px] leading-relaxed min-h-[5rem] max-h-[600px]"
                  data-testid={`message-edit-textarea-${msg.id}`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                    <Edit3 className="h-3 w-3" /> Cmd/Ctrl+Enter to save · Esc to cancel
                  </span>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={cancelEdit} disabled={savingEdit}
                            data-testid={`message-edit-cancel-${msg.id}`}>
                      <X className="h-3.5 w-3.5 mr-1" /> Cancel
                    </Button>
                    <Button size="sm" onClick={saveEdit} disabled={savingEdit}
                            className="bm-gold-shimmer-bg text-black"
                            data-testid={`message-edit-save-${msg.id}`}>
                      {savingEdit ? <Sparkles className="h-3.5 w-3.5 animate-pulse" /> : <Check className="h-3.5 w-3.5 mr-1" />} Save
                    </Button>
                  </div>
                </div>
              </div>
            ) : isUser ? (
              <div className="whitespace-pre-wrap text-[15px] leading-relaxed pr-2">{msg.text}</div>
            ) : (
              <Markdown content={cleanText} />
            )}

            {/* "View in 3D" — appears whenever this reply contains a cut-list
                table (Workshop build plans), parsed client-side, no new AI call */}
            {isAssistant && !editing && cutListParts.length > 0 && (
              <Button
                size="sm" variant="outline" className="mt-2 h-7 gap-1.5 text-xs"
                onClick={() => setView3dOpen(true)}
                data-testid="message-view-in-3d-btn"
              >
                <BoxesIcon className="h-3.5 w-3.5" /> View cut list in 3D
              </Button>
            )}

            {/* Selection toolbar (for assistant bubbles only, when something is selected and we have a conv) */}
            {isAssistant && !editing && selectionTool && (
              <div
                className="fixed z-50 inline-flex items-center gap-1 rounded-full border border-border bg-popover shadow-lg px-1 py-1"
                style={{
                  top: Math.max(8, selectionTool.y - 44),
                  left: Math.max(8, Math.min(selectionTool.x - 100, (typeof window !== 'undefined' ? window.innerWidth - 220 : 0))),
                }}
                data-testid="selection-toolbar"
                onMouseDown={(e) => e.preventDefault()}
              >
                <button onClick={copySelection} title="Copy"
                        className="h-7 px-2 inline-flex items-center gap-1 rounded-full hover:bg-secondary text-xs"
                        data-testid="selection-copy">
                  <Copy className="h-3 w-3" /> Copy
                </button>
                <button onClick={renameThroughout} title="Rename throughout the conversation"
                        className="h-7 px-2 inline-flex items-center gap-1 rounded-full hover:bg-[hsl(var(--gold))]/15 text-xs text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]"
                        data-testid="selection-rename-throughout">
                  <Replace className="h-3 w-3" /> Rename throughout
                </button>
                <button onClick={askAboutSelection} title="Ask about this"
                        className="h-7 px-2 inline-flex items-center gap-1 rounded-full hover:bg-secondary text-xs"
                        data-testid="selection-ask-about">
                  <Wand2 className="h-3 w-3" /> Ask
                </button>
                <button onClick={closeSelectionTool} title="Close"
                        className="h-7 w-7 inline-flex items-center justify-center rounded-full hover:bg-secondary text-muted-foreground"
                        data-testid="selection-close">
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        ) : null}

        {msg.attachments?.map((att, i) => (
          <Attachment att={att} key={att.id || att.data_uri || att.name || `att-${i}`} />
        ))}

        {/* Illustrate chips (story / journal) */}
        {promptsAvail.length > 0 && (
          <div className="flex flex-wrap gap-1.5 max-w-full" data-testid="illustrate-chips">
            {promptsAvail.map((p, i) => (
              <button
                key={p || `prompt-${i}`}
                onClick={() => triggerIllu(i, p)}
                disabled={busyIdx !== null}
                title={p}
                className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--gold))]/40 bg-[hsl(var(--gold))]/8 hover:bg-[hsl(var(--gold))]/15 text-[12px] px-3 py-1 max-w-full disabled:opacity-50"
                data-testid={`illustrate-chip-${i}`}
              >
                {busyIdx === i ? <Sparkles className="h-3 w-3 animate-pulse" /> : <Wand2 className="h-3 w-3" />}
                <span className="truncate max-w-[18rem]">
                  {busyIdx === i ? 'Generating\u2026' : `Illustrate: ${p.length > 70 ? p.slice(0, 70) + '\u2026' : p}`}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Contextual follow-up suggestion chips */}
        {isAssistant && !editing && suggestions.length > 0 && (
          <SuggestionChips
            suggestions={suggestions}
            mode={msg.mode}
            onPick={(s) => onSuggestionPick && onSuggestionPick(s)}
          />
        )}

        {/* Person mention chips — suggest linking to an existing Contact */}
        {isAssistant && !editing && msg.people_mentions?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 max-w-full" data-testid="person-mention-row">
            {msg.people_mentions.map((p) => (
              <PersonMentionChip key={p.contact_id} mention={p} conversationId={msg.conversation_id} />
            ))}
          </div>
        )}

        {msg.model && (
          <div className="text-[11px] text-muted-foreground px-1">
            {isAssistant ? `Replied with ${msg.model}${msg.edited_at ? ' \u00b7 edited' : ''}` : (msg.edited_at ? 'edited' : '')}
          </div>
        )}
      </div>

      <Dialog open={view3dOpen} onOpenChange={setView3dOpen}>
        <DialogContent className="max-w-2xl w-[95vw]" data-testid="view-in-3d-dialog">
          <DialogHeader>
            <DialogTitle className="font-display">Cut list, in 3D</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground -mt-2 mb-1">
            Drag to rotate, scroll to zoom. Uncheck a piece to hide it and try a variation.
          </p>
          {view3dOpen && <Workshop3DParts parts={cutListParts} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Attachment({ att }) {
  if (att.kind === 'image' && att.data_uri) {
    return (
      <div className="rounded-2xl overflow-hidden border border-border bg-card max-w-md" data-testid="attachment-image">
        <img loading="lazy" decoding="async" src={att.data_uri} alt={att.name || 'image'} className="block w-full h-auto" />
        <div className="flex items-center justify-between px-3 py-2 text-xs text-muted-foreground">
          <span className="truncate">{att.name || 'image.png'}</span>
          <a
            href={att.data_uri}
            download={att.name || 'image.png'}
            className="inline-flex items-center gap-1 hover:text-foreground"
            data-testid="image-download-button"
          >
            <Download className="h-3.5 w-3.5" /> Download
          </a>
        </div>
      </div>
    );
  }
  if (att.kind === 'pdf') {
    return (
      <div className="rounded-xl border border-border bg-card px-3 py-2 inline-flex items-center gap-2 text-sm" data-testid="attachment-pdf">
        <FileText className="h-4 w-4 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
        <span className="truncate max-w-[12rem]">{att.name}</span>
      </div>
    );
  }
  return null;
}
