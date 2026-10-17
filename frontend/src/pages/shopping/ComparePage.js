/**
 * ComparePage — two modes:
 *   "This vs That" — deep side-by-side comparison
 *   "This or That" — quick single-winner pick with a 1-sentence why
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Scale, Zap, Loader2, Sparkles, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI, AuthAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

export default function ComparePage() {
  const nav = useNavigate();
  const { user, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [context, setContext] = useState('');
  const [pick, setPick] = useState('');
  const [location, setLocation] = useState(user?.location || '');
  const [savingLocation, setSavingLocation] = useState(false);

  useEffect(() => { setLocation(user?.location || ''); }, [user?.location]);

  const saveLocation = async () => {
    const trimmed = location.trim();
    if (trimmed === (user?.location || '')) return;
    setSavingLocation(true);
    try {
      await AuthAPI.updateProfile(trimmed);
      await refresh?.();
    } catch {
      toast.error('Could not save your location');
    } finally {
      setSavingLocation(false);
    }
  };

  const startVs = async () => {
    if (!a.trim() || !b.trim()) { toast.error('Fill both items'); return; }
    setBusy(true);
    try {
      const loc = location.trim();
      const prompt = [
        `Compare these two options head-to-head: "${a.trim()}" VS "${b.trim()}".`,
        context.trim() ? `Context / what I actually need: ${context.trim()}` : null,
        loc ? `My location / area: ${loc} — tailor availability and pricing to this area where relevant.` : null,
        '',
        'Please deliver:',
        '1) A short one-line verdict up front.',
        '2) Side-by-side scorecard with clear categories (price, quality, ingredients or specs, reliability, resale/return, warranty, ethics if relevant).',
        '3) The best 2 things and worst 2 things about each.',
        '4) Who each option is actually right for (real personas).',
        '5) 1–2 alternatives to consider that beat both on any axis.',
        '6) A concrete “I would buy _____” recommendation if you were in my shoes.',
      ].filter(Boolean).join('\n');
      const { data: conv } = await ConvAPI.create(`Compare — ${a.slice(0, 25)} vs ${b.slice(0, 25)}`, 'chat');
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode: 'chat', genre: null, prompt }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  const startPick = async () => {
    if (!pick.trim()) { toast.error('List at least two options'); return; }
    setBusy(true);
    try {
      const loc = location.trim();
      const prompt = [
        `This or that — one-shot pick. Options: ${pick.trim()}`,
        context.trim() ? `Context: ${context.trim()}` : null,
        loc ? `My location / area: ${loc} — tailor availability and pricing to this area where relevant.` : null,
        '',
        'Rules:',
        '• Pick ONE winner up front, in one clear sentence.',
        '• Follow with 3 tight bullets on why it wins for me.',
        '• Then a 1-line “only pick the other one if…” caveat for each of the alternatives.',
        '• Keep it under 200 words.',
      ].filter(Boolean).join('\n');
      const { data: conv } = await ConvAPI.create(`Quick pick — ${pick.slice(0, 40)}`, 'chat');
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode: 'chat', genre: null, prompt }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedStudioShell slug="shopping/compare" backTo="/studio/shopping" backLabel="Shopping" testId="shop-compare">
      {/* Local personalization */}
      <Card className="mt-4 magical-card" data-testid="compare-location-card">
        <CardContent className="py-3 flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            value={location}
            onChange={(e) => saveLocation(e.target.value)}
            placeholder="Your city or zip (optional) — get locally relevant stores & pricing"
            className="h-9 text-sm"
            data-testid="compare-location-input"
          />
        </CardContent>
      </Card>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* This vs That */}
        <Card className="magical-card" data-testid="compare-vs-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Scale className="h-4 w-4" /> This vs That</CardTitle>
            <CardDescription>Deep side-by-side scorecard with real verdict.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input value={a} onChange={(e) => setA(e.target.value)} placeholder="Option A (brand + model / product name)" data-testid="compare-a" />
            <Input value={b} onChange={(e) => setB(e.target.value)} placeholder="Option B" data-testid="compare-b" />
            <Textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Optional: what matters most to you (price, longevity, kids-safe, apartment-sized, quiet, resale…)"
              rows={2}
              data-testid="compare-context"
            />
            <Button disabled={busy} onClick={startVs} className="w-full magical-btn" data-testid="compare-vs-start">
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Compare deeply
            </Button>
          </CardContent>
        </Card>

        {/* This or That */}
        <Card className="magical-card" data-testid="compare-pick-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Zap className="h-4 w-4" /> This or That</CardTitle>
            <CardDescription>Two or more options, one winner, under a minute.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Textarea
              value={pick}
              onChange={(e) => setPick(e.target.value)}
              placeholder="e.g. Kindle Paperwhite, Kobo Clara, boox palma — for a light reader who reads library books mostly"
              rows={3}
              data-testid="compare-pick-input"
            />
            <Textarea
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Optional context (uses the same context box)"
              rows={2}
              data-testid="compare-pick-context"
            />
            <Button disabled={busy} onClick={startPick} className="w-full magical-btn" data-testid="compare-pick-start">
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
              Pick for me
            </Button>
          </CardContent>
        </Card>
      </div>
    </ThemedStudioShell>
  );
}
