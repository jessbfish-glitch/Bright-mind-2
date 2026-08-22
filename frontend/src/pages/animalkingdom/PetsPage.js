/**
 * PetsPage — 4 quick actions + a lightweight pet profile form that spins
 * up a personalized chat about care/playtime/checkups.
 * All AI features route through existing chat/vision modes (no new backend).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PawPrint, PhoneCall, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI } from '@/lib/api';
import { PET_QUICK_ACTIONS, PET_EMERGENCY_LINKS } from '@/lib/animalkingdom-data';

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

export default function PetsPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [pet, setPet] = useState({ name: '', species: '', breed: '', age: '' });

  const startProfile = () => {
    const p = pet;
    if (!p.name.trim() && !p.species.trim()) {
      toast.error('Give me at least your pet’s name or species');
      return;
    }
    const promptLines = [
      'I want a personalized care plan for my pet. Details:',
      p.name    ? `• Name: ${p.name.trim()}` : null,
      p.species ? `• Species: ${p.species.trim()}` : null,
      p.breed   ? `• Breed: ${p.breed.trim()}` : null,
      p.age     ? `• Age: ${p.age.trim()}` : null,
      '',
      'Please give me:',
      '1) A daily/weekly care checklist tuned to species, breed, and age.',
      '2) A playtime + enrichment schedule (frequency + example activities).',
      '3) A vet check-up cadence (routine + red flags to watch for).',
      '4) Food/treat guidance and 3 common things to avoid for this exact pet.',
      '5) One tiny “thing you could do today” to make them happier.',
    ].filter(Boolean).join('\n');
    const title = p.name ? `Care plan — ${p.name}` : `Care plan — ${p.species || 'my pet'}`;
    startConv(nav, { mode: 'chat', prompt: promptLines, title }, setBusy);
  };

  return (
    <ThemedStudioShell slug="animalkingdom/pets" backTo="/studio/animalkingdom" backLabel="Animal Kingdom" testId="ak-pets">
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

      {/* Pet profile */}
      <Card className="mt-6 magical-card" data-testid="ak-pet-profile-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PawPrint className="h-4 w-4" /> Tell me about your pet</CardTitle>
          <CardDescription>Fill any of these in and I’ll build a care + playtime + check-up plan tailored to them.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Name</Label>
              <Input value={pet.name} onChange={(e) => setPet({ ...pet, name: e.target.value })} placeholder="e.g. Biscuit" data-testid="ak-pet-name" />
            </div>
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Species</Label>
              <Input value={pet.species} onChange={(e) => setPet({ ...pet, species: e.target.value })} placeholder="dog / cat / rabbit / bird / …" data-testid="ak-pet-species" />
            </div>
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Breed</Label>
              <Input value={pet.breed} onChange={(e) => setPet({ ...pet, breed: e.target.value })} placeholder="e.g. Border Collie mix" data-testid="ak-pet-breed" />
            </div>
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Age</Label>
              <Input value={pet.age} onChange={(e) => setPet({ ...pet, age: e.target.value })} placeholder="e.g. 3 years / 9 weeks" data-testid="ak-pet-age" />
            </div>
          </div>
          <Button disabled={busy} onClick={startProfile} className="w-full magical-btn" data-testid="ak-pet-plan-start">
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Build my pet’s care plan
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
