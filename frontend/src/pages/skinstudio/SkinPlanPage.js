/**
 * SkinPlanPage — quick quiz + optional lit photo → seeds a vision-chat with a
 * fully-loaded routine + dupes + budget picks. Zero backend cost.
 *
 * (Moved here from the old `shopping/skin` sub-page now that Skin Studio is
 * its own top-level studio — same quiz, same backend `/api/skin/profile`.)
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Sparkles, Loader2, Camera, Save } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI, SkinAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

const SKIN_TYPES  = ['Oily', 'Dry', 'Combination', 'Normal', 'Sensitive'];
const CONCERNS    = ['Acne', 'Blackheads', 'Redness / Rosacea', 'Dark spots', 'Fine lines', 'Dullness', 'Dehydration', 'Large pores', 'Melasma', 'Eczema', 'Sun damage'];
const BUDGETS     = ['Drugstore (< $15)', 'Mid ($15–40)', 'High-end ($40+)', 'No cap'];
const SENSITIVITIES = ['Fragrance', 'Alcohol', 'Essential oils', 'Retinol (past reaction)', 'AHAs / BHAs', 'None known'];

function Chip({ on, onClick, children, testid }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testid}
      className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
        on
          ? 'bg-[hsl(var(--pop-red))] text-white border-[hsl(var(--pop-red))]'
          : 'border-border text-muted-foreground hover:border-[hsl(var(--pop-red))]/60'
      }`}
    >
      {children}
    </button>
  );
}

export default function SkinPlanPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [type, setType] = useState('');
  const [concerns, setConcerns] = useState(new Set());
  const [sens, setSens] = useState(new Set());
  const [budget, setBudget] = useState('');
  const [age, setAge] = useState('');
  const [routine, setRoutine] = useState('');

  // Autoload the saved profile from the backend on mount.
  useEffect(() => {
    (async () => {
      try {
        const { data } = await SkinAPI.get();
        const p = data.profile;
        if (!p) return;
        if (p.type) setType(p.type);
        if (Array.isArray(p.concerns)) setConcerns(new Set(p.concerns));
        if (Array.isArray(p.sensitivities)) setSens(new Set(p.sensitivities));
        if (p.budget) setBudget(p.budget);
        if (p.age) setAge(p.age);
        if (p.routine) setRoutine(p.routine);
      } catch (err) { logSwallowed('SkinPlanPage: load saved profile', err); /* keep empty defaults */ }
    })();
  }, []);

  const collectProfile = () => ({
    type: type || null,
    concerns: [...concerns],
    sensitivities: [...sens],
    budget: budget || null,
    age: age || null,
    routine: routine || null,
  });

  const saveProfile = async () => {
    setSaving(true);
    try {
      await SkinAPI.put(collectProfile());
      toast.success('Profile saved — it will autoload next time');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const toggle = (set, setter) => (v) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v); else next.add(v);
    setter(next);
  };

  const buildPrompt = () => {
    const bullets = [
      type   ? `• Skin type: ${type}` : null,
      concerns.size ? `• Concerns: ${[...concerns].join(', ')}` : null,
      sens.size     ? `• Known sensitivities / avoid: ${[...sens].join(', ')}` : null,
      budget ? `• Budget: ${budget}` : null,
      age    ? `• Age: ${age}` : null,
      routine ? `• Current routine: ${routine}` : null,
    ].filter(Boolean).join('\n');
    return [
      'I need a real skincare plan based on my profile. If I attached a well-lit face photo, use it to sanity-check my self-assessment (undertone, visible concerns, texture).',
      '',
      bullets || '• (No profile details provided yet — ask me what you need to know.)',
      '',
      'Please deliver:',
      '1) A morning + evening routine with specific step order (cleanser → treatment → moisturizer → SPF), tailored to my type + concerns.',
      '2) DOs and DON’Ts — behaviours and 5+ ingredients to actively avoid for my profile.',
      '3) 3 concrete product recommendations per step, spanning drugstore → mid → high-end. Include real product names, size, typical price, and where it’s cheapest right now (Amazon, Target, Sephora, brand DTC, Costco, etc.).',
      '4) For any high-end pick, give me 2 near-identical dupes with trade-offs.',
      '5) A “trouble-shooting the first 2 weeks” note: what irritation is normal, what means stop.',
      '6) End with 3 things I could add later once the base routine is stable.',
      '',
      'Talk to me plainly. Cite evidence strength if a claim is contested (e.g., snail mucin vs peptides).',
    ].join('\n');
  };

  const start = async () => {
    if (!type && concerns.size === 0) {
      toast.error('Pick at least a skin type or a concern');
      return;
    }
    setBusy(true);
    try {
      // Use vision mode so the user can drop a photo when they land in chat.
      const { data: conv } = await ConvAPI.create(`Skin plan — ${type || 'quiz'}`, 'chat');
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({
        mode: 'chat',
        genre: null,
        prompt: buildPrompt(),
      }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedStudioShell slug="skinstudio/plan" backTo="/studio/skinstudio" backLabel="Skin Studio" testId="skin-plan">
      <Card className="mt-4 magical-card" data-testid="skin-plan-quiz-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> Skin quiz</CardTitle>
          <CardDescription>
            Fill in what you know — the more you tell me, the more specific the routine.
            You can add a well-lit face photo on the next screen for a visual read.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Skin type */}
          <div>
            <Label className="text-[11px] uppercase tracking-wider">Skin type</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {SKIN_TYPES.map((t) => (
                <Chip key={t} on={type === t} onClick={() => setType(type === t ? '' : t)} testid={`skin-type-${t.toLowerCase()}`}>{t}</Chip>
              ))}
            </div>
          </div>

          {/* Concerns */}
          <div>
            <Label className="text-[11px] uppercase tracking-wider">Main concerns (pick any)</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {CONCERNS.map((c) => (
                <Chip
                  key={c}
                  on={concerns.has(c)}
                  onClick={() => toggle(concerns, setConcerns)(c)}
                  testid={`skin-concern-${c.toLowerCase().replace(/[^a-z]/g, '-')}`}
                >{c}</Chip>
              ))}
            </div>
          </div>

          {/* Sensitivities */}
          <div>
            <Label className="text-[11px] uppercase tracking-wider">Sensitivities / avoid</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {SENSITIVITIES.map((s) => (
                <Chip
                  key={s}
                  on={sens.has(s)}
                  onClick={() => toggle(sens, setSens)(s)}
                  testid={`skin-sens-${s.toLowerCase().replace(/[^a-z]/g, '-')}`}
                >{s}</Chip>
              ))}
            </div>
          </div>

          {/* Budget + Age */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Budget</Label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {BUDGETS.map((b) => (
                  <Chip key={b} on={budget === b} onClick={() => setBudget(budget === b ? '' : b)} testid={`skin-budget-${b.split(' ')[0].toLowerCase()}`}>{b}</Chip>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Age (optional)</Label>
              <Input value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 34" data-testid="skin-age" />
            </div>
          </div>

          {/* Current routine */}
          <div>
            <Label className="text-[11px] uppercase tracking-wider">Current routine (optional)</Label>
            <Textarea
              value={routine}
              onChange={(e) => setRoutine(e.target.value)}
              placeholder="e.g. Cerave cleanser, The Ordinary niacinamide 10%, Cetaphil moisturizer at night, no SPF right now"
              rows={2}
              data-testid="skin-routine"
            />
          </div>

          <div className="rounded-md bg-secondary/50 border border-border p-2.5 text-xs flex items-start gap-2">
            <Camera className="h-3.5 w-3.5 mt-0.5 text-[hsl(var(--pop-red))] shrink-0" />
            <span>Once we start the chat, drop a face photo in <b>natural, front-lit</b> lighting (no filter, no makeup) using the paperclip icon — I’ll cross-check it against your quiz answers before building the routine.</span>
          </div>

          <Button disabled={busy} onClick={start} className="w-full magical-btn" data-testid="skin-start-plan">
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Build my skin plan
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={saveProfile}
            className="w-full"
            data-testid="skin-save-profile"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />}
            Save my profile
          </Button>
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
