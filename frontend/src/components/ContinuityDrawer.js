import { useEffect, useState, useCallback } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { CastAPI } from '@/lib/api';
import { LineChart, Clapperboard, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

/**
 * ContinuityDrawer
 * Read-only continuity view of a conversation:
 *   - per-character appearance counts + first/last scene
 *   - scene-by-scene timeline (snippet + which characters appeared)
 *
 * Props:
 *  - open, onOpenChange
 *  - conversationId
 */
export default function ContinuityDrawer({ open, onOpenChange, conversationId }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);

  const refresh = useCallback(async () => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const { data: payload } = await CastAPI.timeline(conversationId);
      setData(payload);
    } catch (e) {
      toast.error('Could not load continuity');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  const totalScenes = data?.total_scenes || 0;
  const chars = data?.characters || [];
  const scenes = data?.scenes || [];
  const hasCast = chars.length > 0;
  const hasScenes = scenes.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl flex flex-col gap-0 p-0"
        data-testid="continuity-drawer"
      >
        <SheetHeader className="p-5 pb-3 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <LineChart className="h-5 w-5 text-[hsl(var(--pop-red))]" />
            Continuity dashboard
          </SheetTitle>
          <SheetDescription>
            Scene-by-scene character tracker. Helps you spot who&apos;s been missing — or overused.
          </SheetDescription>
          <div className="flex items-center gap-2 pt-2">
            <Badge variant="outline" data-testid="continuity-total-scenes">
              <Clapperboard className="h-3 w-3 mr-1" />
              {totalScenes} {totalScenes === 1 ? 'scene' : 'scenes'}
            </Badge>
            <Badge variant="outline">{chars.length} in cast</Badge>
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto h-7 px-2 text-xs gap-1"
              onClick={refresh}
              disabled={loading}
              data-testid="continuity-refresh"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-5 space-y-5">
            {loading && (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            )}

            {!loading && !hasCast && (
              <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center">
                <Sparkles className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Add a cast first (or use “Extract from draft”). Continuity tracks character appearances scene-by-scene, so it needs characters to track.
                </p>
              </div>
            )}

            {!loading && hasCast && (
              <section data-testid="continuity-characters">
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Character arcs</h3>
                <div className="space-y-2">
                  {chars.map((c) => {
                    const pct = totalScenes ? Math.round((c.appearances / totalScenes) * 100) : 0;
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-border p-3 bg-card"
                        data-testid={`continuity-char-${c.id}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{c.name || 'Unnamed'}</div>
                            {c.role && <div className="text-[11px] text-muted-foreground">{c.role}</div>}
                          </div>
                          <Badge
                            variant={c.appearances === 0 ? 'destructive' : 'secondary'}
                            className="shrink-0"
                          >
                            {c.appearances} {c.appearances === 1 ? 'scene' : 'scenes'}
                          </Badge>
                        </div>
                        {/* Appearance bar */}
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-[hsl(var(--pop-red))]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[11px] text-muted-foreground">
                          {c.appearances === 0
                            ? <span className="text-[hsl(var(--pop-red))]">Not yet on the page.</span>
                            : (
                              <>
                                First scene #{c.first_scene} · Last scene #{c.last_scene} · {pct}% of scenes
                              </>
                            )
                          }
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!loading && hasCast && hasScenes && (
              <section data-testid="continuity-timeline">
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Scene timeline</h3>
                <ol className="relative border-l-2 border-border ml-2 space-y-3">
                  {scenes.map((s) => (
                    <li
                      key={s.scene_id}
                      className="pl-4 relative"
                      data-testid={`continuity-scene-${s.scene_number}`}
                    >
                      <span className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-[hsl(var(--pop-red))] border-2 border-background" />
                      <div className="rounded-xl border border-border bg-card p-3">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Scene #{s.scene_number}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {s.word_count} words
                          </span>
                        </div>
                        {s.prompt_snippet && (
                          <p className="text-[11px] italic text-muted-foreground line-clamp-1 mb-1">
                            Prompt: {s.prompt_snippet}
                          </p>
                        )}
                        {s.snippet && (
                          <p className="text-sm leading-snug line-clamp-2 mb-1.5">
                            {s.snippet}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1">
                          {s.character_names.length === 0 ? (
                            <span className="text-[11px] text-muted-foreground italic">
                              No named cast detected
                            </span>
                          ) : (
                            s.character_names.map((n) => (
                              <Badge
                                key={n}
                                variant="outline"
                                className="text-[10px] py-0 h-5"
                              >
                                {n}
                              </Badge>
                            ))
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {!loading && hasCast && !hasScenes && (
              <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center">
                <Clapperboard className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No scenes yet. Once the AI writes a scene, it&apos;ll show up here.
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
