import { Bot, User as UserIcon, FileText, Download, Sparkles, Wand2 } from 'lucide-react';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/button';
import { useMemo, useState } from 'react';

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

export function MessageBubble({ msg, onIllustrate }) {
  const isUser = msg.role === 'user';
  const promptsAvail = useMemo(
    () => (!isUser && (msg.mode === 'story' || msg.mode === 'journal')
      ? extractIllustrationPrompts(msg.text)
      : []),
    [msg, isUser]
  );
  const [busyIdx, setBusyIdx] = useState(null);

  const triggerIllu = async (idx, prompt) => {
    if (!onIllustrate) return;
    setBusyIdx(idx);
    try {
      await onIllustrate(prompt);
    } finally {
      setBusyIdx(null);
    }
  };

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`} data-testid="chat-message" data-role={msg.role} data-mode={msg.mode || ''}>
      <div className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center border border-border ${
        isUser ? 'bg-secondary' : 'bm-gold-shimmer-bg ring-1 ring-black/10 border-transparent'
      }`}>
        {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4 text-black" />}
      </div>
      <div className={`max-w-[85%] sm:max-w-[78%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
        {msg.text ? (
          <div className={`rounded-2xl border border-border px-4 py-3 ${
            isUser ? 'bg-secondary' : 'bg-card'
          }`}>
            {isUser ? (
              <div className="whitespace-pre-wrap text-[15px] leading-relaxed">{msg.text}</div>
            ) : (
              <Markdown content={msg.text} />
            )}
          </div>
        ) : null}
        {msg.attachments?.map((att, i) => (
          <Attachment att={att} key={i} />
        ))}
        {promptsAvail.length > 0 && (
          <div className="flex flex-wrap gap-1.5 max-w-full" data-testid="illustrate-chips">
            {promptsAvail.map((p, i) => (
              <button
                key={i}
                onClick={() => triggerIllu(i, p)}
                disabled={busyIdx !== null}
                title={p}
                className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--gold))]/40 bg-[hsl(var(--gold))]/8 hover:bg-[hsl(var(--gold))]/15 text-[12px] px-3 py-1 max-w-full disabled:opacity-50"
                data-testid={`illustrate-chip-${i}`}
              >
                {busyIdx === i ? <Sparkles className="h-3 w-3 animate-pulse" /> : <Wand2 className="h-3 w-3" />}
                <span className="truncate max-w-[18rem]">
                  {busyIdx === i ? 'Generating…' : `Illustrate: ${p.length > 70 ? p.slice(0, 70) + '…' : p}`}
                </span>
              </button>
            ))}
          </div>
        )}
        {msg.model && (
          <div className="text-[11px] text-muted-foreground px-1">
            {msg.role === 'assistant' ? `Replied with ${msg.model}` : ''}
          </div>
        )}
      </div>
    </div>
  );
}

function Attachment({ att }) {
  if (att.kind === 'image' && att.data_uri) {
    return (
      <div className="rounded-2xl overflow-hidden border border-border bg-card max-w-md" data-testid="attachment-image">
        <img src={att.data_uri} alt={att.name || 'image'} className="block w-full h-auto" />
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
