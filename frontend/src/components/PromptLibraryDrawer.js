import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  BookOpen, Feather, Megaphone, Film, Library, Search, ArrowRight, Loader2, Newspaper,
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PromptsAPI } from '@/lib/api';

const ICON_MAP = { BookOpen, Feather, Megaphone, Film, Newspaper };

export default function PromptLibraryDrawer({ open, onOpenChange, onUsePrompt }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('journal');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    PromptsAPI.library()
      .then(({ data }) => setGroups(data.groups || []))
      .catch(() => toast.error('Could not load prompt library'))
      .finally(() => setLoading(false));
  }, [open]);

  const filtered = useMemo(() => {
    if (!query.trim()) return groups;
    const q = query.toLowerCase();
    return groups.map((g) => ({
      ...g,
      prompts: g.prompts.filter((p) => p.toLowerCase().includes(q)),
    }));
  }, [groups, query]);

  const activeGroup = filtered.find((g) => g.key === tab);
  const totalAcrossSearch = filtered.reduce((n, g) => n + g.prompts.length, 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col" data-testid="prompt-library-drawer">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="font-display text-xl flex items-center gap-2">
            <Library className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
            Prompt library
          </SheetTitle>
          <SheetDescription>
            Curated starting points. Click any prompt to drop it into the composer.
          </SheetDescription>
          <div className="relative mt-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prompts…"
              className="pl-8 h-9"
              data-testid="prompt-library-search"
            />
          </div>
          {query.trim() && (
            <p className="text-[11px] text-muted-foreground mt-1">{totalAcrossSearch} match{totalAcrossSearch === 1 ? '' : 'es'}</p>
          )}
        </SheetHeader>

        <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="mx-5 mt-3 grid grid-cols-6 h-9 shrink-0">
            {(filtered.length ? filtered : groups).map((g) => {
              const Ic = ICON_MAP[g.icon] || BookOpen;
              return (
                <TabsTrigger key={g.key} value={g.key} className="text-[11px] gap-1" data-testid={`prompt-library-tab-${g.key}`}>
                  <Ic className="h-3 w-3" />
                  <span className="hidden sm:inline">{g.label.split(' · ').pop()}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 bm-scroll">
            {loading && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            )}
            {!loading && (filtered.length ? filtered : groups).map((g) => (
              <TabsContent key={g.key} value={g.key} className="mt-0 space-y-1.5">
                <div className="text-[11px] tracking-[0.14em] uppercase text-muted-foreground mb-2">{g.label}</div>
                {g.prompts.length === 0 ? (
                  <div className="text-sm text-muted-foreground italic py-6 text-center">No matches.</div>
                ) : (
                  g.prompts.map((p, i) => (
                    <button
                      key={p || `${g.key}-${i}`}
                      onClick={() => {
                        onUsePrompt && onUsePrompt({ prompt: p, mode: g.mode, genre: ['fiction', 'memoir', 'article'].includes(g.key) ? g.key : undefined });
                        onOpenChange(false);
                      }}
                      className="group w-full text-left p-3 rounded-xl border border-border bg-card hover:border-[hsl(var(--gold))]/40 hover:shadow-sm transition-all flex items-start gap-3"
                      data-testid="prompt-library-item"
                    >
                      <span className="flex-1 text-sm leading-snug">{p}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-[hsl(var(--gold-dark))] dark:group-hover:text-[hsl(var(--gold-bright))] shrink-0 mt-0.5" />
                    </button>
                  ))
                )}
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
