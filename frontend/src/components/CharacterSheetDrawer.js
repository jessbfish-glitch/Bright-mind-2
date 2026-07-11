import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Users, Network, Plus, Trash2, Loader2, Save, Pencil, X, ChevronDown, ChevronRight,
  Sparkles, LineChart,
} from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { CastAPI, RelationsAPI } from '@/lib/api';
import ExtractCastDialog from '@/components/ExtractCastDialog';

const ROLE_OPTIONS = [
  'Protagonist', 'Antagonist', 'Deuteragonist', 'Foil', 'Mentor', 'Love interest',
  'Family', 'Ally', 'Comic relief', 'Background', 'Narrator', 'Other',
];

const CHAR_FIELDS = [
  { key: 'physical',    label: 'Physical',     placeholder: 'Age, build, hair, eyes, distinctive features…' },
  { key: 'personality', label: 'Personality',  placeholder: 'Temperament, values, how they react under stress…' },
  { key: 'voice',       label: 'Voice',        placeholder: 'How they speak — sentence length, idioms, what they don’t say…' },
  { key: 'backstory',   label: 'Backstory',    placeholder: 'Key history shaping who they are now…' },
  { key: 'goals',       label: 'Goals',        placeholder: 'What they want, on the surface and underneath…' },
  { key: 'fears',       label: 'Fears',        placeholder: 'What they’re trying to avoid or protect…' },
  { key: 'quirks',      label: 'Quirks',       placeholder: 'Small distinctive habits, tells, routines…' },
  { key: 'notes',       label: 'Notes',        placeholder: 'Anything else — free-form…' },
];

const EMPTY_CHAR = {
  name: '', role: '', aliases: '',
  physical: '', personality: '', voice: '',
  backstory: '', goals: '', fears: '', quirks: '', notes: '',
};

const EMPTY_REL = { character_a_id: '', character_b_id: '', nature: '', dynamic: '', why: '' };

export default function CharacterSheetDrawer({ open, onOpenChange, conversationId, onCountChange, onOpenContinuity }) {
  const [characters, setCharacters] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('characters');

  const refresh = useCallback(async () => {
    if (!conversationId) {
      setCharacters([]); setRelationships([]);
      return;
    }
    setLoading(true);
    try {
      const [c, r] = await Promise.all([
        CastAPI.list(conversationId),
        RelationsAPI.list(conversationId),
      ]);
      setCharacters(c.data || []);
      setRelationships(r.data || []);
    } catch (e) {
      toast.error('Could not load the cast');
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => { if (open) refresh(); }, [open, refresh]);

  useEffect(() => {
    if (onCountChange) onCountChange({ characters: characters.length, relationships: relationships.length });
  }, [characters.length, relationships.length, onCountChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-xl p-0 flex flex-col" data-testid="cast-drawer">
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border">
          <SheetTitle className="font-display text-xl flex items-center gap-2">
            <Users className="h-5 w-5 text-[hsl(var(--pop-red))]" />
            Cast & Relationships
          </SheetTitle>
          <SheetDescription>
            The AI will honor every character’s voice and dynamic in this conversation — and gently flag out-of-character moments.
          </SheetDescription>
        </SheetHeader>

        <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col min-h-0">
          <TabsList className="mx-5 mt-3 grid grid-cols-2 h-9 shrink-0">
            <TabsTrigger value="characters" className="gap-1.5 text-xs" data-testid="cast-tab-characters">
              <Users className="h-3.5 w-3.5" /> Characters
              <span className="ml-1 inline-flex items-center justify-center rounded-full bg-secondary px-1.5 text-[10px] font-bold border border-border">{characters.length}</span>
            </TabsTrigger>
            <TabsTrigger value="relationships" className="gap-1.5 text-xs" data-testid="cast-tab-relationships">
              <Network className="h-3.5 w-3.5" /> Relationships
              <span className="ml-1 inline-flex items-center justify-center rounded-full bg-secondary px-1.5 text-[10px] font-bold border border-border">{relationships.length}</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 min-h-0 overflow-y-auto bm-scroll px-5 py-4">
            {loading && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            )}
            {!loading && (
              <>
                <TabsContent value="characters" className="mt-0">
                  <CharactersPanel
                    conversationId={conversationId}
                    characters={characters}
                    onChange={refresh}
                    onOpenContinuity={onOpenContinuity}
                  />
                </TabsContent>
                <TabsContent value="relationships" className="mt-0">
                  <RelationshipsPanel
                    conversationId={conversationId}
                    characters={characters}
                    relationships={relationships}
                    onChange={refresh}
                  />
                </TabsContent>
              </>
            )}
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

/* -------------------- Characters Panel -------------------- */

function CharactersPanel({ conversationId, characters, onChange, onOpenContinuity }) {
  const [editing, setEditing] = useState(null); // character object being edited, or { ...EMPTY_CHAR } for new
  const [busy, setBusy] = useState(false);
  const [extractOpen, setExtractOpen] = useState(false);

  const openNew = () => setEditing({ ...EMPTY_CHAR });
  const openEdit = (c) => setEditing({ ...c });
  const close = () => setEditing(null);

  const save = async () => {
    if (!editing?.name?.trim()) { toast.error('Give them a name first'); return; }
    setBusy(true);
    try {
      const payload = { ...editing };
      delete payload.id; delete payload.conversation_id;
      delete payload.created_at; delete payload.updated_at;
      if (editing.id) {
        await CastAPI.update(editing.id, payload);
        toast.success(`Updated ${editing.name}`);
      } else {
        await CastAPI.create(conversationId, payload);
        toast.success(`Added ${editing.name}`);
      }
      close();
      onChange();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save character');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.name}? This also removes their relationships.`)) return;
    try {
      await CastAPI.remove(c.id);
      toast.success(`${c.name} removed`);
      onChange();
    } catch {
      toast.error('Could not delete');
    }
  };

  return (
    <div className="space-y-3">
      {/* Extract-from-draft CTA — always available when a conversation is open */}
      {conversationId && (
        <div className="space-y-2">
          <div className="rounded-2xl border-2 border-[hsl(var(--pop-red))]/40 bg-[hsl(var(--pop-red))]/5 p-3 flex items-start gap-3" data-testid="cast-extract-banner">
            <span className="h-8 w-8 shrink-0 rounded-xl bg-[hsl(var(--pop-red))]/15 border border-[hsl(var(--pop-red))]/40 text-[hsl(var(--pop-red))] inline-flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold leading-tight">Auto-build your cast</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Read the draft so far and propose characters + relationships. You review and accept — nothing is saved without your OK.
              </p>
            </div>
            <Button
              onClick={() => setExtractOpen(true)}
              size="sm"
              className="bm-gold-shimmer-bg text-black gap-1.5 shrink-0 h-8"
              data-testid="cast-extract-open"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Extract from draft
            </Button>
          </div>
          {onOpenContinuity && characters.length > 0 && (
            <Button
              onClick={onOpenContinuity}
              variant="outline"
              size="sm"
              className="w-full justify-center gap-1.5 h-8 text-xs"
              data-testid="cast-open-continuity"
            >
              <LineChart className="h-3.5 w-3.5" />
              View continuity dashboard
            </Button>
          )}
        </div>
      )}

      {characters.length === 0 && !editing && (
        <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center">
          <Users className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-3">No characters yet. Build a cast and the AI will write each one in voice.</p>
          <Button onClick={openNew} className="bm-gold-shimmer-bg text-black gap-1.5" data-testid="cast-add-first-character">
            <Plus className="h-4 w-4" /> Add a character
          </Button>
        </div>
      )}

      {characters.map((c) => (
        <CharacterCard key={c.id} character={c} onEdit={() => openEdit(c)} onRemove={() => remove(c)} />
      ))}

      {!editing && characters.length > 0 && (
        <Button onClick={openNew} variant="outline" className="w-full gap-1.5 border-2 border-dashed h-12" data-testid="cast-add-character-button">
          <Plus className="h-4 w-4" /> Add another character
        </Button>
      )}

      {editing && (
        <CharacterForm
          value={editing}
          onChange={setEditing}
          onCancel={close}
          onSave={save}
          busy={busy}
        />
      )}

      <ExtractCastDialog
        open={extractOpen}
        onOpenChange={setExtractOpen}
        conversationId={conversationId}
        onSaved={onChange}
      />
    </div>
  );
}

function CharacterCard({ character, onEdit, onRemove }) {
  const [open, setOpen] = useState(false);
  const c = character;
  const initials = (c.name || '?').split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  const summary = [c.physical, c.personality].filter(Boolean).join(' — ').slice(0, 140);

  return (
    <div className="rounded-2xl border-2 border-border bg-card overflow-hidden" data-testid={`character-card-${c.id}`}>
      <button
        onClick={() => setOpen((x) => !x)}
        className="w-full p-3 flex items-start gap-3 hover:bg-secondary/40 text-left"
      >
        <span className="h-10 w-10 shrink-0 rounded-xl bg-[hsl(var(--pop-red))]/15 border border-[hsl(var(--pop-red))]/40 text-[hsl(var(--pop-red))] inline-flex items-center justify-center font-bold text-sm">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{c.name}</span>
            {c.role && (
              <span className="text-[10px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[hsl(var(--pop-red))]/12 text-[hsl(var(--pop-red))] border border-[hsl(var(--pop-red))]/30">
                {c.role}
              </span>
            )}
          </div>
          {summary && <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{summary}</div>}
        </div>
        {open ? <ChevronDown className="h-4 w-4 text-muted-foreground mt-1" /> : <ChevronRight className="h-4 w-4 text-muted-foreground mt-1" />}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-1.5 text-xs">
          {CHAR_FIELDS.map(({ key, label }) => (
            c[key] ? (
              <div key={key}>
                <span className="uppercase tracking-[0.12em] text-[10px] font-semibold text-muted-foreground">{label}</span>
                <p className="text-foreground whitespace-pre-wrap leading-relaxed">{c[key]}</p>
              </div>
            ) : null
          ))}
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button size="sm" variant="outline" onClick={onEdit} className="gap-1 h-8 text-xs" data-testid={`character-edit-${c.id}`}>
              <Pencil className="h-3 w-3" /> Edit
            </Button>
            <Button size="sm" variant="ghost" onClick={onRemove} className="gap-1 h-8 text-xs text-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/10" data-testid={`character-delete-${c.id}`}>
              <Trash2 className="h-3 w-3" /> Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function CharacterForm({ value, onChange, onCancel, onSave, busy }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <div className="rounded-2xl border-2 border-[hsl(var(--pop-red))]/50 bg-card p-4 space-y-3" data-testid="character-form">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-semibold inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--pop-red))]" />
          {value.id ? `Edit ${value.name || 'character'}` : 'New character'}
        </h3>
        <button onClick={onCancel} aria-label="Close" className="h-7 w-7 rounded inline-flex items-center justify-center hover:bg-secondary">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Name</Label>
          <Input value={value.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Mara" autoFocus data-testid="character-form-name" />
        </div>
        <div>
          <Label className="text-xs">Role</Label>
          <Select value={value.role || ''} onValueChange={(v) => set('role', v)}>
            <SelectTrigger data-testid="character-form-role"><SelectValue placeholder="(optional)" /></SelectTrigger>
            <SelectContent>{ROLE_OPTIONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label className="text-xs">Also known as / aliases</Label>
        <Input value={value.aliases} onChange={(e) => set('aliases', e.target.value)} placeholder="e.g. Mar, Maren, Dr. Reed" data-testid="character-form-aliases" />
      </div>
      <div className="space-y-3">
        {CHAR_FIELDS.map(({ key, label, placeholder }) => (
          <div key={key}>
            <Label className="text-xs">{label}</Label>
            <Textarea rows={2} value={value[key] || ''}
                      onChange={(e) => set(key, e.target.value)}
                      placeholder={placeholder}
                      data-testid={`character-form-${key}`} />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={busy} data-testid="character-form-cancel">Cancel</Button>
        <Button onClick={onSave} disabled={busy || !value.name?.trim()} className="bm-gold-shimmer-bg text-black gap-1.5" data-testid="character-form-save">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
        </Button>
      </div>
    </div>
  );
}

/* -------------------- Relationships Panel -------------------- */

function RelationshipsPanel({ conversationId, characters, relationships, onChange }) {
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const byId = useMemo(() => Object.fromEntries(characters.map((c) => [c.id, c])), [characters]);

  const canCreate = characters.length >= 2;

  const openNew = () => setEditing({ ...EMPTY_REL });
  const openEdit = (r) => setEditing({ ...r });
  const close = () => setEditing(null);

  const save = async () => {
    if (!editing?.character_a_id || !editing?.character_b_id) {
      toast.error('Pick both characters first'); return;
    }
    if (editing.character_a_id === editing.character_b_id) {
      toast.error('A relationship needs two different characters'); return;
    }
    setBusy(true);
    try {
      const payload = {
        character_a_id: editing.character_a_id,
        character_b_id: editing.character_b_id,
        nature: editing.nature || '',
        dynamic: editing.dynamic || '',
        why: editing.why || '',
      };
      if (editing.id) {
        await RelationsAPI.update(editing.id, payload);
        toast.success('Relationship updated');
      } else {
        await RelationsAPI.create(conversationId, payload);
        toast.success('Relationship added');
      }
      close();
      onChange();
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save relationship');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r) => {
    if (!window.confirm('Delete this relationship?')) return;
    try {
      await RelationsAPI.remove(r.id);
      toast.success('Relationship removed');
      onChange();
    } catch {
      toast.error('Could not delete');
    }
  };

  if (characters.length < 2 && !editing) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center">
        <Network className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Relationships connect two characters. Add at least 2 characters first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {relationships.length === 0 && !editing && (
        <div className="rounded-2xl border-2 border-dashed border-border p-6 text-center">
          <Network className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-3">No relationships defined yet.</p>
          {canCreate && (
            <Button onClick={openNew} className="bm-gold-shimmer-bg text-black gap-1.5" data-testid="relationship-add-first">
              <Plus className="h-4 w-4" /> Define a relationship
            </Button>
          )}
        </div>
      )}

      {relationships.map((r) => {
        const a = byId[r.character_a_id]; const b = byId[r.character_b_id];
        if (!a || !b) return null;
        const summary = [r.dynamic, r.why].filter(Boolean).join(' · ').slice(0, 200);
        return (
          <div key={r.id} className="rounded-2xl border-2 border-border bg-card p-3" data-testid={`relationship-card-${r.id}`}>
            <div className="flex items-start gap-3">
              <Network className="h-4 w-4 text-[hsl(var(--pop-red))] shrink-0 mt-1" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm">{a.name} ↔ {b.name}</span>
                  {r.nature && (
                    <span className="text-[10px] uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[hsl(var(--pop-red))]/12 text-[hsl(var(--pop-red))] border border-[hsl(var(--pop-red))]/30">
                      {r.nature}
                    </span>
                  )}
                </div>
                {summary && <div className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap line-clamp-3">{summary}</div>}
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                <button onClick={() => openEdit(r)} aria-label="Edit"
                        className="h-7 w-7 rounded-md inline-flex items-center justify-center hover:bg-secondary"
                        data-testid={`relationship-edit-${r.id}`}>
                  <Pencil className="h-3 w-3" />
                </button>
                <button onClick={() => remove(r)} aria-label="Delete"
                        className="h-7 w-7 rounded-md inline-flex items-center justify-center text-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/10"
                        data-testid={`relationship-delete-${r.id}`}>
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {!editing && relationships.length > 0 && canCreate && (
        <Button onClick={openNew} variant="outline" className="w-full gap-1.5 border-2 border-dashed h-12" data-testid="relationship-add-button">
          <Plus className="h-4 w-4" /> Add another relationship
        </Button>
      )}

      {editing && (
        <RelationshipForm
          value={editing}
          characters={characters}
          onChange={setEditing}
          onCancel={close}
          onSave={save}
          busy={busy}
        />
      )}
    </div>
  );
}

function RelationshipForm({ value, characters, onChange, onCancel, onSave, busy }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  // Precompute the "Character B" list (everything except Character A) so the
  // filter doesn't rerun inside JSX on every render.
  const charactersForB = useMemo(
    () => characters.filter((c) => c.id !== value.character_a_id),
    [characters, value.character_a_id],
  );
  return (
    <div className="rounded-2xl border-2 border-[hsl(var(--pop-red))]/50 bg-card p-4 space-y-3" data-testid="relationship-form">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-semibold inline-flex items-center gap-1.5">
          <Network className="h-3.5 w-3.5 text-[hsl(var(--pop-red))]" />
          {value.id ? 'Edit relationship' : 'New relationship'}
        </h3>
        <button onClick={onCancel} aria-label="Close" className="h-7 w-7 rounded inline-flex items-center justify-center hover:bg-secondary">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Character A</Label>
          <Select value={value.character_a_id} onValueChange={(v) => set('character_a_id', v)}>
            <SelectTrigger data-testid="relationship-form-a"><SelectValue placeholder="Pick one…" /></SelectTrigger>
            <SelectContent>{characters.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Character B</Label>
          <Select value={value.character_b_id} onValueChange={(v) => set('character_b_id', v)}>
            <SelectTrigger data-testid="relationship-form-b"><SelectValue placeholder="Pick one…" /></SelectTrigger>
            <SelectContent>{charactersForB.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label className="text-xs">Nature</Label>
        <Input value={value.nature || ''} onChange={(e) => set('nature', e.target.value)}
               placeholder="e.g. estranged siblings, boss & employee, ex-lovers"
               data-testid="relationship-form-nature" />
      </div>
      <div>
        <Label className="text-xs">Dynamic</Label>
        <Textarea rows={3} value={value.dynamic || ''} onChange={(e) => set('dynamic', e.target.value)}
                  placeholder="How they actually interact — power balance, what triggers them, what they protect…"
                  data-testid="relationship-form-dynamic" />
      </div>
      <div>
        <Label className="text-xs">Why (history)</Label>
        <Textarea rows={3} value={value.why || ''} onChange={(e) => set('why', e.target.value)}
                  placeholder="What happened between them that made the dynamic what it is…"
                  data-testid="relationship-form-why" />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={busy} data-testid="relationship-form-cancel">Cancel</Button>
        <Button onClick={onSave} disabled={busy} className="bm-gold-shimmer-bg text-black gap-1.5" data-testid="relationship-form-save">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
        </Button>
      </div>
    </div>
  );
}
