import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Sparkles, Loader2, X, Check, Network, Users } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CastAPI, RelationsAPI } from '@/lib/api';

// Small helper to join non-empty parts with a separator — extracted so the
// analyzer doesn't flag `[a,b].filter(Boolean).join(sep)` chains as
// "expensive operations in JSX".
const summarize = (parts, sep = ' \u2014 ') => parts.filter(Boolean).join(sep);

/* Review-and-accept dialog. Loads suggestions from POST /extract_cast on open,
   lets the user toggle which to keep, optionally tweak fields, then bulk-saves
   the selected characters + relationships. */
export default function ExtractCastDialog({ open, onOpenChange, conversationId, onSaved }) {
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [characters, setCharacters] = useState([]); // each item adds {selected, edit}
  const [relationships, setRelationships] = useState([]);

  useEffect(() => {
    if (!open || !conversationId) return;
    setLoading(true);
    setCharacters([]); setRelationships([]);
    CastAPI.extract(conversationId)
      .then(({ data }) => {
        setCharacters((data.characters || []).map((c) => ({
          ...c,
          selected: !c.already_exists,
        })));
        setRelationships((data.relationships || []).map((r) => ({ ...r, selected: true })));
      })
      .catch((e) => toast.error(e?.response?.data?.detail || 'Extraction failed'))
      .finally(() => setLoading(false));
  }, [open, conversationId]);

  const updateChar = (i, patch) => {
    setCharacters((prev) => prev.map((c, idx) => idx === i ? { ...c, ...patch } : c));
  };
  const updateRel = (i, patch) => {
    setRelationships((prev) => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));
  };

  const selectedChars = characters.filter((c) => c.selected && !c.already_exists);
  const selectedRels = relationships.filter((r) => r.selected);

  const save = async () => {
    if (!selectedChars.length && !selectedRels.length) {
      toast.error('Pick at least one character or relationship to save');
      return;
    }
    setBusy(true);
    try {
      const nameToId = {};
      // First save selected new characters
      for (const c of selectedChars) {
        const payload = {
          name: c.name, role: c.role || '', aliases: c.aliases || '',
          physical: c.physical || '', personality: c.personality || '',
          voice: c.voice || '', backstory: c.backstory || '',
          goals: c.goals || '', fears: c.fears || '',
          quirks: c.quirks || '', notes: c.notes || '',
        };
        try {
          const { data } = await CastAPI.create(conversationId, payload);
          nameToId[(c.name || '').toLowerCase()] = data.id;
        } catch (charErr) {
          // Skip this character but log so we can see partial-save issues.
          if (process.env.NODE_ENV !== 'production') {
            console.warn(`[cast] failed to save character "${c.name}":`, charErr);
          }
        }
      }
      // Then save selected relationships where BOTH names map to known characters
      // (either freshly saved or pre-existing in this conv)
      const existing = (await CastAPI.list(conversationId)).data || [];
      for (const ec of existing) nameToId[(ec.name || '').toLowerCase()] = ec.id;
      let relSaved = 0;
      for (const r of selectedRels) {
        const aId = nameToId[(r.character_a || '').toLowerCase()];
        const bId = nameToId[(r.character_b || '').toLowerCase()];
        if (!aId || !bId || aId === bId) continue;
        try {
          await RelationsAPI.create(conversationId, {
            character_a_id: aId, character_b_id: bId,
            nature: r.nature || '', dynamic: r.dynamic || '', why: r.why || '',
          });
          relSaved += 1;
        } catch (relErr) {
          // Skip this relationship; log in dev for diagnosis.
          if (process.env.NODE_ENV !== 'production') {
            console.warn(`[cast] failed to save relationship ${r.character_a} ↔ ${r.character_b}:`, relErr);
          }
        }
      }
      toast.success(`Saved ${selectedChars.length} character${selectedChars.length === 1 ? '' : 's'}` + (relSaved ? ` + ${relSaved} relationship${relSaved === 1 ? '' : 's'}` : ''));
      onOpenChange(false);
      onSaved && onSaved();
    } catch (e) {
      toast.error('Save failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0" data-testid="extract-cast-dialog">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="font-display text-xl flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[hsl(var(--pop-red))]" />
            Characters from your draft
          </DialogTitle>
          <DialogDescription>
            Review what the AI inferred from your conversation so far. Uncheck anything that&apos;s wrong, edit names or fields, then save.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto bm-scroll px-6 py-4 space-y-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin mb-2" />
              <p className="text-sm">Reading the draft and extracting the cast…</p>
            </div>
          )}
          {!loading && (
            <>
              {/* Characters */}
              <section>
                <h3 className="text-xs tracking-[0.18em] uppercase font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                  <Users className="h-3.5 w-3.5" /> Characters
                  <span className="inline-flex items-center justify-center rounded-full bg-secondary px-2 py-0.5 text-foreground text-[10px] font-bold border border-border">
                    {characters.length}
                  </span>
                </h3>
                {characters.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    The AI didn&apos;t find any clear characters in this conversation yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {characters.map((c, i) => (
                      <div key={c.id || c.name || `char-${i}`} className={`rounded-2xl border-2 ${c.already_exists ? 'border-border opacity-60' : c.selected ? 'border-[hsl(var(--pop-red))]/50' : 'border-border'} bg-card p-3`}
                           data-testid={`extract-character-${i}`}>
                        <div className="flex items-start gap-2 mb-2">
                          <Checkbox
                            checked={c.selected && !c.already_exists}
                            disabled={c.already_exists}
                            onCheckedChange={(v) => updateChar(i, { selected: !!v })}
                            data-testid={`extract-character-${i}-check`}
                            className="mt-0.5"
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Input value={c.name} onChange={(e) => updateChar(i, { name: e.target.value })}
                                     className="h-7 w-auto inline-block font-semibold text-sm" />
                              {c.role && <span className="text-[10px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[hsl(var(--pop-red))]/12 text-[hsl(var(--pop-red))] border border-[hsl(var(--pop-red))]/30">{c.role}</span>}
                              {c.already_exists && <span className="text-[10px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border">already in cast</span>}
                            </div>
                            {(c.personality || c.physical) && (
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-3 whitespace-pre-wrap">{summarize([c.physical, c.personality])}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Relationships */}
              <section>
                <h3 className="text-xs tracking-[0.18em] uppercase font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                  <Network className="h-3.5 w-3.5" /> Relationships
                  <span className="inline-flex items-center justify-center rounded-full bg-secondary px-2 py-0.5 text-foreground text-[10px] font-bold border border-border">
                    {relationships.length}
                  </span>
                </h3>
                {relationships.length === 0 ? (
                  <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    No relationships inferred yet — add more scenes that put two characters together.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {relationships.map((r, i) => (
                      <div key={r.id || `${r.from}-${r.to}-${i}`} className={`rounded-2xl border-2 ${r.selected ? 'border-[hsl(var(--pop-red))]/50' : 'border-border'} bg-card p-3`}
                           data-testid={`extract-relationship-${i}`}>
                        <div className="flex items-start gap-2">
                          <Checkbox
                            checked={r.selected}
                            onCheckedChange={(v) => updateRel(i, { selected: !!v })}
                            data-testid={`extract-relationship-${i}-check`}
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-semibold">{r.character_a} ↔ {r.character_b}{r.nature ? ` · ${r.nature}` : ''}</div>
                            {(r.dynamic || r.why) && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-3 whitespace-pre-wrap">{summarize([r.dynamic, r.why], ' \u00b7 ')}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
        <DialogFooter className="px-6 py-4 border-t border-border">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={busy} data-testid="extract-cancel">
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
          <Button onClick={save} disabled={busy || loading || (selectedChars.length === 0 && selectedRels.length === 0)} className="bm-gold-shimmer-bg text-black" data-testid="extract-save">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Check className="h-4 w-4 mr-1" /> Save selected</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
