/**
 * CommunityPage — homeless animals + feral cat TNR. Static info + "find
 * local help/volunteer" chat starters.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HeartHandshake, Cat, ExternalLink, Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI } from '@/lib/api';
import { TNR_STEPS, TNR_FAQ, COMMUNITY_RESOURCES } from '@/lib/animalkingdom-data';

export default function CommunityPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const start = async (title, prompt) => {
    setBusy(true);
    try {
      const { data: conv } = await ConvAPI.create(title, 'chat');
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode: 'chat', genre: null, prompt }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedStudioShell slug="animalkingdom/community" backTo="/studio/animalkingdom" backLabel="Animal Kingdom" testId="ak-community">
      <div className="mt-4 space-y-6">

        {/* What is TNR */}
        <Card className="magical-card" data-testid="ak-tnr-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Cat className="h-4 w-4" /> Feral cat colonies + TNR</CardTitle>
            <CardDescription>
              <b>TNR = Trap – Neuter – Return.</b> It’s the humane, evidence-backed way to stabilize and shrink outdoor cat populations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {TNR_STEPS.map((s) => (
                <div key={s.step} className="rounded-lg border border-border p-3 bg-card/50">
                  <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Step {s.step}</div>
                  <div className="text-lg font-display font-bold mt-0.5">{s.title}</div>
                  <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{s.body}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="text-sm font-semibold mb-2">Common questions</div>
              <ul className="space-y-2">
                {TNR_FAQ.map((f, i) => (
                  <li key={i} className="text-sm">
                    <div className="font-medium">{f.q}</div>
                    <div className="text-muted-foreground text-xs mt-0.5 leading-relaxed">{f.a}</div>
                  </li>
                ))}
              </ul>
            </div>
            <Button
              disabled={busy}
              onClick={() => start(
                'Start a TNR project near me',
                'I want to help feral cats in my area with TNR (Trap – Neuter – Return). Ask me my city/region, then walk me through: 1) how to find local low-cost/free spay-neuter clinics, 2) trap rental or purchase options, 3) any local TNR volunteer groups I could join, 4) my first realistic project (one colony of 3–5 cats) with a timeline.',
              )}
              className="magical-btn"
              data-testid="ak-tnr-start"
            >
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Help me start a TNR project near me
            </Button>
          </CardContent>
        </Card>

        {/* Homeless animals — places to help */}
        <Card data-testid="ak-community-resources-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><HeartHandshake className="h-4 w-4" /> Volunteer, donate, adopt</CardTitle>
            <CardDescription>Trusted organizations working on homeless animals across the US and beyond.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {COMMUNITY_RESOURCES.map((n) => (
              <a
                key={n.name}
                href={n.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-secondary transition-colors"
                data-testid={`ak-com-${n.name.split(' ')[0].toLowerCase()}`}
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
                'Local shelters and rescues near me',
                'I want to volunteer, donate, or foster with animal rescues near me. Ask me my city/region and what I have to offer (time, money, foster space, transport, skills). Then recommend 5–8 specific local orgs with what they need most, and one “first thing you could do this week” for each.',
              )}
              data-testid="ak-com-local-start"
            >
              Find local shelters + volunteer options
            </Button>
          </CardContent>
        </Card>
      </div>
    </ThemedStudioShell>
  );
}
