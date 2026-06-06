import { useState, useEffect, useRef } from 'react';
import { Tag, X, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Popover, PopoverTrigger, PopoverContent,
} from '@/components/ui/popover';

const COLORS = [
  'bg-rose-500/15 text-rose-600 border-rose-500/30',
  'bg-amber-500/15 text-amber-600 border-amber-500/30',
  'bg-emerald-500/15 text-emerald-600 border-emerald-500/30',
  'bg-sky-500/15 text-sky-600 border-sky-500/30',
  'bg-indigo-500/15 text-indigo-600 border-indigo-500/30',
  'bg-fuchsia-500/15 text-fuchsia-600 border-fuchsia-500/30',
  'bg-teal-500/15 text-teal-600 border-teal-500/30',
];

export const tagColor = (tag) => {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
  return COLORS[Math.abs(h) % COLORS.length];
};

export default function TagsEditor({ tags = [], onChange, allTags = [], compact = false }) {
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  const addTag = (raw) => {
    const t = (raw || '').trim().toLowerCase().replace(/\s+/g, '-').slice(0, 32);
    if (!t) return;
    if (tags.includes(t)) return;
    onChange([...tags, t].slice(0, 12));
    setInput('');
  };

  const remove = (t) => onChange(tags.filter((x) => x !== t));

  const suggestions = allTags.filter((t) => !tags.includes(t) && t.includes(input.toLowerCase())).slice(0, 8);

  return (
    <div className="flex items-center flex-wrap gap-1.5" data-testid="tags-editor">
      {tags.map((t) => (
        <Badge
          key={t}
          variant="outline"
          className={`rounded-full px-2 py-0.5 text-[11px] gap-1 ${tagColor(t)}`}
          data-testid={`tag-${t}`}
        >
          {t}
          <button
            onClick={() => remove(t)} aria-label={`Remove ${t}`}
            className="hover:opacity-100 opacity-70"
            data-testid={`remove-tag-${t}`}
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </Badge>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost" size="sm"
            className="h-7 rounded-full px-2 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
            data-testid="add-tag-button"
          >
            <Tag className="h-3 w-3" /> {compact ? '' : 'Add tag'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2" align="start" data-testid="tag-popover">
          <Input
            ref={inputRef}
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); addTag(input); }
              if (e.key === 'Escape') setOpen(false);
            }}
            placeholder="Tag name (e.g. work, family)"
            className="h-9 rounded-lg text-sm"
            data-testid="tag-input"
          />
          {(suggestions.length > 0 || input.trim()) && (
            <div className="mt-2 space-y-1">
              {input.trim() && !allTags.includes(input.trim().toLowerCase()) && (
                <button
                  className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-md hover:bg-muted text-sm"
                  onClick={() => addTag(input)}
                  data-testid="tag-create-option"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create <span className="font-mono">{input.trim().toLowerCase()}</span>
                </button>
              )}
              {suggestions.map((s) => (
                <button
                  key={s}
                  className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded-md hover:bg-muted text-sm"
                  onClick={() => addTag(s)}
                  data-testid={`tag-suggestion-${s}`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  {s}
                </button>
              ))}
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
