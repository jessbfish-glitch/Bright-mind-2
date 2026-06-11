import { MessageBubble } from '@/components/MessageBubble';
import { ThinkingBubble } from '@/components/ThinkingBubble';
import { Skeleton } from '@/components/ui/skeleton';

export default function MessageList({
  messages, loading, sending,
  onIllustrate, onMessageUpdated, onRenameThroughout, onSuggestionPick,
}) {
  if (loading) {
    return (
      <div className="max-w-3xl mx-auto w-full px-4 py-6 space-y-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="max-w-3xl mx-auto w-full px-3 sm:px-6 py-6 space-y-5">
      {messages.map((m) => (
        <MessageBubble
          key={m.id}
          msg={m}
          onIllustrate={onIllustrate}
          onMessageUpdated={onMessageUpdated}
          onRenameThroughout={onRenameThroughout}
          onSuggestionPick={onSuggestionPick}
        />
      ))}
      {sending && <ThinkingBubble />}
      <div className="h-2" />
    </div>
  );
}
