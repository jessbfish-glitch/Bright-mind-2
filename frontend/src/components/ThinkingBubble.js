export function ThinkingBubble() {
  return (
    <div className="flex gap-3" data-testid="thinking-bubble">
      <div className="relative h-9 w-9 shrink-0 rounded-xl flex items-center justify-center border border-transparent ring-1 ring-black/10 bg-white/95 overflow-hidden bm-think-avatar">
        <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-6 w-6 object-contain" />
        {/* Orbiting sparks — purely decorative, reinforce "it's actually working on this" */}
        <span className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <span
            className="bm-think-orbit-dot h-1 w-1 rounded-full"
            style={{ background: 'hsl(var(--gold))', animationDelay: '0ms' }}
          />
          <span
            className="bm-think-orbit-dot h-1 w-1 rounded-full"
            style={{ background: 'hsl(var(--pop-teal))', animationDelay: '-800ms' }}
          />
        </span>
      </div>
      <div className="rounded-2xl border border-border bg-card px-4 py-3 flex items-center gap-2">
        <span className="text-sm font-medium bm-think-shimmer-text" data-testid="thinking-bubble-label">Thinking</span>
        <span className="flex gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--gold))] animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--pop-teal))] animate-bounce" style={{ animationDelay: '120ms' }} />
          <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--gold))] animate-bounce" style={{ animationDelay: '240ms' }} />
        </span>
      </div>
    </div>
  );
}
