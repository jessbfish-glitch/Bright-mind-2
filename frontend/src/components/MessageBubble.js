import { Bot, User as UserIcon, FileText, Download } from 'lucide-react';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/button';

export function MessageBubble({ msg }) {
  const isUser = msg.role === 'user';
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
        <FileText className="h-4 w-4 text-[hsl(var(--accent-peach))]" />
        <span className="truncate max-w-[12rem]">{att.name}</span>
      </div>
    );
  }
  return null;
}
