import { Bot } from 'lucide-react';

export function ThinkingBubble() {
  return (
    <div className="flex gap-3" data-testid="thinking-bubble">
      <div className="h-9 w-9 shrink-0 rounded-xl bm-gold-shimmer-bg flex items-center justify-center border border-transparent ring-1 ring-black/10">
        <Bot className="h-4 w-4 text-black" />
      </div>
      <div className="rounded-2xl border border-border bg-card px-4 py-3 flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Thinking</span>
        <span className="flex gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '120ms' }} />
          <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '240ms' }} />
        </span>
      </div>
    </div>
  );
}
