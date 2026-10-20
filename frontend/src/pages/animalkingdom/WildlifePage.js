/**
 * WildlifePage — animal facts + veganism intro + wildlife nonprofits.
 * Facts have a "tell me more" button that opens a chat seeded with a deep-dive.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Leaf, Heart, ExternalLink, Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI } from '@/lib/api';
import { WILDLIFE_FACTS, WILDLIFE_NONPROFITS, VEGAN_WHY, VEGAN_TIPS } from '@/lib/animalkingdom-data';

function useStarter() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const start = async (title, prompt, mode = 'chat') => {
    setBusy(true);
    try {
      const { data: conv } = await ConvAPI.create(title, mode);
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode, genre: null, prompt }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };
  return { start, busy };
}

export default function WildlifePage() {
  const { start, busy } = useStarter();

  return (
    <ThemedStudioShell slug="animalkingdom/wildlife" backTo="/studio/animalkingdom" backLabel="Animal Kingdom" testId="ak-wildlife">
      {/* Fascinating facts */}
      <div className="mt-4">
        <h3 className="text-lg font-display font-bold">Fascinating animal facts</h3>
        <p className="text-sm text-muted-foreground">Tap “Tell me more” on any card to keep exploring in a chat.</p>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {WILDLIFE_FACTS.map((f) => (
            <Card key={f.animal} className="magical-card" data-testid={`ak-fact-${f.animal.toLowerCase().replace(/\s/g, '-')}`}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{f.animal}</CardTitle>
                <CardDescription className="text-sm">{f.fact}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => start(
                    `${f.animal} — tell me more`,
                    `I just learned this about the ${f.animal}: "${f.fact}" — tell me 5 more surprising things about them, one myth people believe that’s wrong, and one way they’re threatened today.`,
                  )}
                  data-testid={`ak-fact-more-${f.animal.toLowerCase().replace(/\s/g, '-')}`}
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 mr-2" />}
                  Tell me more
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Veganism intro */}
      <Card className="mt-8 magical-card" data-testid="ak-vegan-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Leaf className="h-4 w-4" /> Why veganism is good for the planet</CardTitle>
          <CardDescription>The short version, then a few easy places to start.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VEGAN_WHY.map((w) => (
              <div key={w.title} className="rounded-lg border border-border p-3 bg-card/50">
                <div className="text-sm font-semibold mb-1">{w.title}</div>
                <div className="text-xs text-muted-foreground leading-relaxed">{w.body}</div>
              </div>
            ))}
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">Easy tips to start</div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc list-inside marker:text-[hsl(var(--pop-lime))]">
              {VEGAN_TIPS.map((t, i) => <li key={`${i}-${t.slice(0, 24)}`}>{t}</li>)}
            </ul>
          </div>
          <Button
            disabled={busy}
            onClick={() => start(
              'A 7-day vegan starter plan',
              'Give me a friendly 7-day “mostly-plants” starter plan: 7 breakfasts, 7 lunches, 7 dinners. Cheap ingredients, quick prep (<25 min each), and a shopping list at the end. Assume I know how to cook basics but nothing fancy.',
            )}
            className="magical-btn"
            data-testid="ak-vegan-plan-start"
          >
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Make me a 7-day starter plan
          </Button>
        </CardContent>
      </Card>

      {/* Nonprofits */}
      <Card className="mt-8" data-testid="ak-wildlife-nonprofits-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Heart className="h-4 w-4" /> Nonprofits worth donating to</CardTitle>
          <CardDescription>Vetted global orgs. Prefer local? Ask the chat below for options near you.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {WILDLIFE_NONPROFITS.map((n) => (
            <a
              key={n.name}
              href={n.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
              data-testid={`ak-np-${n.name.split(' ')[0].toLowerCase()}`}
            >
              <div className="min-w-0">
                <div className="font-medium truncate">{n.name}</div>
                <div className="text-xs text-muted-foreground">{n.focus}</div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
            </a>
          ))}
          <Button
            variant="outline"
            disabled={busy}
            className="w-full mt-2"
            onClick={() => start(
              'Local wildlife nonprofits near me',
              'I want to donate to or volunteer with wildlife nonprofits near me. Ask me my city/region, then suggest 5–8 vetted local + regional orgs with what they focus on, how to donate, and any that need in-person volunteers.',
            )}
            data-testid="ak-np-local-start"
          >
            Find local nonprofits near me
          </Button>
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
