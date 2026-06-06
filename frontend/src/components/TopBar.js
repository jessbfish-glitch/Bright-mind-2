import { useState, useEffect } from 'react';
import { Menu, Eye, EyeOff, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const MODE_LABEL = {
  chat: 'Chat',
  vision: 'Vision',
  pdf: 'PDF',
  image: 'Image',
  analyze: 'Analyze',
};

const MODE_COLOR = {
  chat: 'bg-primary/10 text-primary border-primary/20',
  vision: 'bg-[hsl(var(--accent-sky))]/15 text-[hsl(var(--accent-sky))] border-[hsl(var(--accent-sky))]/30',
  pdf: 'bg-[hsl(var(--accent-peach))]/15 text-[hsl(var(--accent-peach))] border-[hsl(var(--accent-peach))]/30',
  image: 'bg-fuchsia-500/10 text-fuchsia-600 border-fuchsia-500/30',
  analyze: 'bg-rose-500/10 text-rose-600 border-rose-500/30',
};

export default function TopBar({
  conv, model, onChangeModel, models, mode,
  focusMode, onToggleFocus, onOpenMobileSidebar, onRename,
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(conv?.title || '');
  useEffect(() => { setTitle(conv?.title || ''); }, [conv?.id, conv?.title]);

  const commit = () => {
    setEditing(false);
    if (title && title !== conv?.title) onRename(title);
  };

  return (
    <div className="sticky top-0 z-20 bg-background/85 backdrop-blur border-b border-border">
      <div className="flex items-center gap-2 px-3 sm:px-4 py-2.5">
        <Button
          variant="ghost" size="icon"
          className="md:hidden"
          onClick={onOpenMobileSidebar}
          aria-label="Open menu"
          data-testid="open-mobile-sidebar-button"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="flex-1 min-w-0 flex items-center gap-2">
          {editing && conv ? (
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setEditing(false); setTitle(conv.title); } }}
              className="h-9 text-sm max-w-md"
              data-testid="conversation-title-input"
            />
          ) : (
            <button
              onClick={() => conv && setEditing(true)}
              className="font-display text-base sm:text-lg font-semibold truncate hover:underline underline-offset-4 decoration-dotted"
              title={conv?.title || 'New chat'}
              data-testid="conversation-title-display"
            >
              {conv?.title || 'New chat'}
            </button>
          )}
          <Badge
            variant="outline"
            className={`shrink-0 hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-xs ${MODE_COLOR[mode] || ''}`}
            data-testid="mode-badge"
          >
            {MODE_LABEL[mode]}
          </Badge>
        </div>

        <Select value={model} onValueChange={onChangeModel}>
          <SelectTrigger
            className="h-9 rounded-xl w-[160px] sm:w-[200px] text-sm"
            data-testid="model-picker"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {models.map((m) => (
              <SelectItem key={m.key} value={m.key} data-testid={`model-option-${m.key}`}>
                <div className="flex flex-col">
                  <span className="font-medium">{m.label}</span>
                  <span className="text-[11px] text-muted-foreground">{m.provider}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          variant="ghost" size="icon"
          onClick={onToggleFocus}
          aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
          title={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
          data-testid="focus-mode-toggle"
        >
          {focusMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}
