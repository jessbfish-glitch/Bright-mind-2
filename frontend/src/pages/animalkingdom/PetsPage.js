/**
 * PetsPage — 4 quick actions + Save-My-Pets (persistent) + vaccinations.
 * All AI features route through existing chat/vision modes (no new backend).
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  PawPrint, PhoneCall, ExternalLink, Loader2, Sparkles, Plus, Trash2,
  Save, Syringe, ChevronDown, ChevronRight, AlertTriangle, Dog, BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI, PetsAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';
import { PET_QUICK_ACTIONS, PET_EMERGENCY_LINKS, DOG_RESOURCES, DOG_TRAINING_TIPS } from '@/lib/animalkingdom-data';

function startConv(nav, { mode, prompt, title }, setBusy) {
  setBusy(true);
  (async () => {
    try {
      const { data: conv } = await ConvAPI.create(title, mode);
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode, genre: null, prompt }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  })();
}

function petSummary(p) {
  return [p.species, p.breed, p.age].filter(Boolean).join(' · ') || 'No details yet';
}

function buildCarePlanPrompt(p) {
  return [
    'I want a personalized care plan for my pet. Details:',
    p.name    ? `• Name: ${p.name}` : null,
    p.species ? `• Species: ${p.species}` : null,
    p.breed   ? `• Breed: ${p.breed}` : null,
    p.age     ? `• Age: ${p.age}` : null,
    p.notes   ? `• Notes: ${p.notes}` : null,
    (p.vaccinations && p.vaccinations.length)
      ? `• Vaccinations on record: ${p.vaccinations.map(v => `${v.name}${v.date ? ' ('+v.date+')' : ''}`).join(', ')}`
      : null,
    '',
    'Please give me:',
    '1) A daily/weekly care checklist tuned to species, breed, and age.',
    '2) A playtime + enrichment schedule (frequency + example activities).',
    '3) A vet check-up cadence (routine + red flags to watch for).',
    '4) Vaccination reminders + what to schedule next based on age/record above.',
    '5) Food/treat guidance and 3 common things to avoid for this exact pet.',
    '6) One tiny “thing you could do today” to make them happier.',
  ].filter(Boolean).join('\n');
}

function VaccinationRow({ v, onChange, onRemove }) {
  return (
    <div className="grid grid-cols-12 gap-2 items-center">
      <Input
        className="col-span-4 h-8 text-sm"
        placeholder="Vaccine (e.g. Rabies)"
        value={v.name || ''}
        onChange={(e) => onChange({ ...v, name: e.target.value })}
        data-testid="pet-vax-name"
      />
      <Input
        className="col-span-3 h-8 text-sm"
        type="date"
        value={v.date || ''}
        onChange={(e) => onChange({ ...v, date: e.target.value })}
        data-testid="pet-vax-date"
      />
      <Input
        className="col-span-3 h-8 text-sm"
        type="date"
        placeholder="Next due"
        value={v.next_due || ''}
        onChange={(e) => onChange({ ...v, next_due: e.target.value })}
        data-testid="pet-vax-next"
      />
      <button
        type="button"
        onClick={onRemove}
        className="col-span-2 h-8 rounded-md border border-border text-muted-foreground hover:border-[hsl(var(--pop-red))] inline-flex items-center justify-center"
        aria-label="Remove vaccination"
        data-testid="pet-vax-remove"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function PetCard({ pet, onSave, onDelete, onStartPlan, busy }) {
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState(pet);
  useEffect(() => { setDraft(pet); }, [pet]);
  const setField = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const setVax = (i, v) => setDraft((d) => {
    const list = [...(d.vaccinations || [])];
    list[i] = v;
    return { ...d, vaccinations: list };
  });
  const addVax = () => setDraft((d) => ({ ...d, vaccinations: [...(d.vaccinations || []), { name: '' }] }));
  const removeVax = (i) => setDraft((d) => ({ ...d, vaccinations: (d.vaccinations || []).filter((_, idx) => idx !== i) }));

  return (
    <Card className="magical-card" data-testid={`pet-card-${pet.id}`}>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left p-4 flex items-center gap-3"
      >
        <div className="h-10 w-10 rounded-full flex items-center justify-center bg-secondary shrink-0">
          <PawPrint className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-medium truncate">{pet.name}</div>
          <div className="text-xs text-muted-foreground truncate">{petSummary(pet)}</div>
        </div>
        {pet.vaccinations?.length ? (
          <span className="text-[10px] uppercase tracking-wider bg-secondary rounded-full px-2 py-0.5">
            <Syringe className="inline h-3 w-3 mr-1" />{pet.vaccinations.length}
          </span>
        ) : null}
        {expanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
      </button>

      {expanded && (
        <CardContent className="space-y-3 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <Label className="text-[10px] uppercase tracking-wider">Name</Label>
              <Input value={draft.name || ''} onChange={(e) => setField('name', e.target.value)} data-testid="pet-edit-name" />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider">Species</Label>
              <Input value={draft.species || ''} onChange={(e) => setField('species', e.target.value)} data-testid="pet-edit-species" />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider">Breed</Label>
              <Input value={draft.breed || ''} onChange={(e) => setField('breed', e.target.value)} data-testid="pet-edit-breed" />
            </div>
            <div>
              <Label className="text-[10px] uppercase tracking-wider">Age</Label>
              <Input value={draft.age || ''} onChange={(e) => setField('age', e.target.value)} data-testid="pet-edit-age" />
            </div>
          </div>
          <div>
            <Label className="text-[10px] uppercase tracking-wider">Notes</Label>
            <Input value={draft.notes || ''} onChange={(e) => setField('notes', e.target.value)} placeholder="Allergies, vet name, quirks…" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="text-[10px] uppercase tracking-wider flex items-center gap-1">
                <Syringe className="h-3 w-3" /> Vaccinations
              </Label>
              <Button size="sm" variant="ghost" onClick={addVax} className="h-7 px-2 text-xs" data-testid="pet-vax-add">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add
              </Button>
            </div>
            <div className="space-y-1.5">
              {(draft.vaccinations || []).map((v, i) => (
                <VaccinationRow
                  key={v.id || i}
                  v={v}
                  onChange={(nv) => setVax(i, nv)}
                  onRemove={() => removeVax(i)}
                />
              ))}
              {(!draft.vaccinations || draft.vaccinations.length === 0) && (
                <p className="text-xs text-muted-foreground italic">No vaccinations logged yet.</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
            <Button size="sm" onClick={() => onSave(draft)} disabled={busy} data-testid="pet-save-button">
              <Save className="h-3.5 w-3.5 mr-1" /> Save
            </Button>
            <Button size="sm" variant="outline" onClick={() => onStartPlan(draft)} disabled={busy} data-testid="pet-plan-button">
              <Sparkles className="h-3.5 w-3.5 mr-1" /> Care plan
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onDelete(pet)}
              disabled={busy}
              className="ml-auto text-muted-foreground hover:text-[hsl(var(--pop-red))]"
              data-testid="pet-delete-button"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function PetsPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [pets, setPets] = useState([]);
  const [draft, setDraft] = useState({ name: '', species: '', breed: '', age: '' });
  const [reminders, setReminders] = useState([]);

  const refresh = async () => {
    try {
      const [{ data: pl }, { data: rl }] = await Promise.all([
        PetsAPI.list(),
        PetsAPI.reminders(30),
      ]);
      setPets(pl.pets || []);
      setReminders(rl.reminders || []);
    } catch (err) { logSwallowed('PetsPage: refresh pets/reminders', err); }
  };
  useEffect(() => { refresh(); }, []);

  const savePet = async (p) => {
    if (!p.name?.trim()) { toast.error('Name required'); return; }
    setBusy(true);
    try {
      if (p.id) {
        const { data } = await PetsAPI.update(p.id, p);
        setPets((prev) => prev.map((x) => x.id === data.id ? data : x));
        toast.success(`${data.name} saved`);
      } else {
        const { data } = await PetsAPI.create(p);
        setPets((prev) => [data, ...prev]);
        setDraft({ name: '', species: '', breed: '', age: '' });
        toast.success(`${data.name} added`);
      }
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save');
    } finally {
      setBusy(false);
    }
  };
  const deletePet = async (p) => {
    if (!confirm(`Remove ${p.name}?`)) return;
    setBusy(true);
    try {
      await PetsAPI.remove(p.id);
      setPets((prev) => prev.filter((x) => x.id !== p.id));
      toast.success('Removed');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not delete');
    } finally {
      setBusy(false);
    }
  };
  const startPlan = async (p) => {
    if (!p?.id) {
      toast.error('Save this pet first, then start a care plan');
      return;
    }
    setBusy(true);
    try {
      // Backend auto-injects the pet profile + vaccinations on every turn of
      // this conversation, so we can send a tiny opener instead of pasting
      // the whole profile in the first message.
      const { data: conv } = await ConvAPI.create(`Care plan — ${p.name}`, 'chat', { pet_id: p.id });
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({
        mode: 'chat',
        genre: null,
        prompt:
          `Build a full care plan for ${p.name}. Give me a daily/weekly care checklist, ` +
          `playtime + enrichment schedule, vet check-up cadence with red flags, vaccination ` +
          `reminders based on the record on file, food/treat guidance and 3 things to avoid, ` +
          `and one tiny thing I could do today.`,
      }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedStudioShell slug="animalkingdom/pets" backTo="/studio/animalkingdom" backLabel="Animal Kingdom" testId="ak-pets">
      {/* Vaccination reminder banner */}
      {reminders.length > 0 && (
        <Card
          className="mt-4 border-2"
          style={{ borderColor: 'hsl(var(--pop-red))' }}
          data-testid="ak-vax-reminders"
        >
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-[hsl(var(--pop-red))]" />
              Vaccination nudge
            </CardTitle>
            <CardDescription>
              {reminders.filter((r) => r.overdue).length > 0
                ? `${reminders.filter((r) => r.overdue).length} overdue · ${reminders.filter((r) => !r.overdue).length} coming up in 30 days`
                : `${reminders.length} vaccination${reminders.length > 1 ? 's' : ''} coming up in the next 30 days`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {reminders.map((r) => (
              <div
                key={`${r.pet_id}-${r.vaccine_id}`}
                className="flex items-center justify-between gap-2 text-sm rounded-md border border-border p-2"
                data-testid={`ak-vax-reminder-${r.vaccine_id}`}
              >
                <div className="min-w-0">
                  <span className="font-medium">{r.pet_name}</span>
                  <span className="text-muted-foreground"> · {r.vaccine_name}</span>
                </div>
                <span
                  className={`text-[11px] uppercase tracking-wider shrink-0 ${
                    r.overdue ? 'text-[hsl(var(--pop-red))]' : 'text-muted-foreground'
                  }`}
                >
                  {r.overdue
                    ? `${Math.abs(r.days_until_due)}d overdue`
                    : r.days_until_due === 0
                      ? 'Due today'
                      : `In ${r.days_until_due}d`}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {PET_QUICK_ACTIONS.map((a) => (
          <Card key={a.id} className="magical-card" data-testid={`ak-pet-action-${a.id}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{a.title}</CardTitle>
              <CardDescription>{a.body}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                disabled={busy}
                onClick={() => startConv(nav, { mode: a.mode, prompt: a.prompt, title: a.title }, setBusy)}
                className="w-full magical-btn"
                data-testid={`ak-pet-start-${a.id}`}
              >
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                Start
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Saved pets */}
      <Card className="mt-6" data-testid="ak-saved-pets-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PawPrint className="h-4 w-4" /> My pets</CardTitle>
          <CardDescription>Save each pet once. Tap any card to edit details, log vaccinations, and reload the care plan next time.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {pets.length === 0 && (
            <p className="text-sm text-muted-foreground italic">No pets saved yet. Add your first below.</p>
          )}
          {pets.map((p) => (
            <PetCard
              key={p.id}
              pet={p}
              onSave={savePet}
              onDelete={deletePet}
              onStartPlan={startPlan}
              busy={busy}
            />
          ))}

          {/* Add new pet */}
          <div className="pt-3 border-t border-border">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">Add a new pet</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input placeholder="Name (required)" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} data-testid="ak-pet-name" />
              <Input placeholder="Species (dog / cat / …)" value={draft.species} onChange={(e) => setDraft({ ...draft, species: e.target.value })} data-testid="ak-pet-species" />
              <Input placeholder="Breed" value={draft.breed} onChange={(e) => setDraft({ ...draft, breed: e.target.value })} data-testid="ak-pet-breed" />
              <Input placeholder="Age (e.g. 3 years)" value={draft.age} onChange={(e) => setDraft({ ...draft, age: e.target.value })} data-testid="ak-pet-age" />
            </div>
            <Button
              disabled={busy || !draft.name.trim()}
              onClick={() => savePet(draft)}
              className="w-full mt-2 magical-btn"
              data-testid="ak-pet-add-button"
            >
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              Save pet
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Dog resources */}
      <Card className="mt-6" data-testid="ak-dog-resources-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Dog className="h-4 w-4" /> Dog resources</CardTitle>
          <CardDescription>Training, breed info, health & nutrition, and rescue orgs — curated, no fluff.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {Object.entries(
            DOG_RESOURCES.reduce((acc, r) => {
              (acc[r.category] = acc[r.category] || []).push(r);
              return acc;
            }, {})
          ).map(([category, items]) => (
            <div key={category}>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">{category}</div>
              <div className="space-y-2">
                {items.map((l) => (
                  <a
                    key={l.name}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
                    data-testid={`ak-dog-resource-${l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{l.name}</div>
                      <div className="text-xs text-muted-foreground">{l.focus}</div>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </a>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-2 border-t border-border">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
              <BookOpen className="h-3 w-3" /> Quick training & behavior tips
            </div>
            <ul className="space-y-1.5">
              {DOG_TRAINING_TIPS.map((tip, i) => (
                <li key={i} className="text-sm flex gap-2" data-testid={`ak-dog-tip-${i}`}>
                  <span className="text-muted-foreground shrink-0">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          <Button
            variant="outline"
            className="w-full"
            disabled={busy}
            onClick={() => startConv(nav, {
              mode: 'chat',
              title: 'Dog training plan',
              prompt: 'Build me a personalized training plan for my dog. Ask me the dog\u2019s age, breed, and the specific behavior(s) I want to work on, then give a week-by-week plan with concrete exercises.',
            }, setBusy)}
            data-testid="ak-dog-training-plan-button"
          >
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Build a training plan for my dog
          </Button>
        </CardContent>
      </Card>

      {/* Emergency links */}
      <Card className="mt-6" data-testid="ak-pet-emergency-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PhoneCall className="h-4 w-4" /> Emergency help</CardTitle>
          <CardDescription>Call these first when it looks bad. Never wait if you’re unsure.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {PET_EMERGENCY_LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target={l.href.startsWith('http') ? '_blank' : undefined}
              rel={l.href.startsWith('http') ? 'noreferrer' : undefined}
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
              data-testid={`ak-emergency-${l.label.split(' ')[0].toLowerCase()}`}
            >
              <div className="min-w-0">
                <div className="font-medium truncate">{l.label}</div>
                <div className="text-xs text-muted-foreground">{l.hint}</div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
            </a>
          ))}
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
