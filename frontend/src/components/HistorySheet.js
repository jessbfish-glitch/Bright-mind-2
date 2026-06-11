import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, Inbox } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { MODE_BY_KEY } from '@/lib/modes';

function formatRelative(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff/86400)}d ago`;
  return d.toLocaleDateString();
}

export default function HistorySheet({
  open, onOpenChange, mode, conversations = [], onSelect,
}) {
  const navigate = useNavigate();
  const m = MODE_BY_KEY[mode] || {};

  const filtered = useMemo(() => {
    return conversations.filter((c) => (c.mode || 'chat') === mode);
  }, [conversations, mode]);

  const handlePick = (c) => {
    if (onSelect) onSelect(c);
    else navigate(`/c/${c.id}`);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col" data-testid="mode-history-sheet">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="font-display text-xl flex items-center gap-2">
            <History className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
            {m.label || 'Mode'} history
          </SheetTitle>
          <SheetDescription>
            Every {m.label?.toLowerCase() || 'past'} conversation, newest first.
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 bm-scroll space-y-1.5">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">
              <Inbox className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p>No {m.label?.toLowerCase()} conversations yet.</p>
              <p className="text-xs mt-1">Start one and it’ll show up here.</p>
            </div>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => handlePick(c)}
                className="group w-full text-left p-3 rounded-xl border border-border bg-card hover:border-[hsl(var(--gold))]/40 hover:shadow-sm transition-all"
                data-testid="mode-history-item"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{c.title || 'Untitled'}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{formatRelative(c.updated_at)}</div>
                  </div>
                  {m.icon && <m.icon className={`h-3.5 w-3.5 shrink-0 mt-1 ${m.cls?.dot ? '' : ''}`} />}
                </div>
              </button>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
