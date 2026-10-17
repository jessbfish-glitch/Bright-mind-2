/**
 * ProductsPage — ingredient decoder, recall lookup, health-concern reader.
 * Every action seeds a chat/vision conversation (no new backend).
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShoppingBag, Loader2, Sparkles, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { ConvAPI, AuthAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const ACTIONS = [
  {
    id: 'ingredients_photo',
    title: 'Read the ingredients (photo)',
    body: 'Snap the ingredient panel — I’ll flag every questionable additive in plain English.',
    mode: 'vision',
    prompt: 'Look at this ingredient / nutrition label carefully. List every ingredient with a 1-line plain-English note (what it is, why it’s used). Then call out anything with meaningful health concerns (allergens, banned-elsewhere, hormone-disrupters, controversial dyes, hidden sugars, seed oils, MSG variants, sulfites, PFAS-adjacent, etc.) with the strength of evidence. End with a “would I buy it? cheat sheet” for common diets (kid-safe, pregnancy-safe, keto, low-histamine, low-FODMAP).',
  },
  {
    id: 'recall_lookup',
    title: 'Is this product recalled?',
    body: 'Ask about any food, drug, cosmetic, appliance, or car seat — get the latest recall history.',
    mode: 'chat',
    prompt: 'I want to know if a product has been recalled or has a history of recalls. I’ll name the brand and product in my next message. Please check known recall sources (FDA, USDA FSIS, CPSC, NHTSA where relevant) with the most recent action first, list severity, affected lot / model numbers if you know them, and tell me what to do if I already own it.',
  },
  {
    id: 'health_concern',
    title: 'What are the health concerns?',
    body: 'Ingredient- and use-based risks explained without fear-mongering.',
    mode: 'chat',
    prompt: 'For a product I’ll name next, give me: 1) documented health concerns (with source strength: FDA/EU regulator, peer-reviewed, blog-level), 2) who should absolutely avoid it (kids, pregnancy, meds interactions), 3) safer everyday alternatives, and 4) how I’d know if it’s actually causing me issues (symptoms to watch for). No hype, no fear-mongering — evidence-weighted.',
  },
  {
    id: 'best_price',
    title: 'Where’s the best price + dupes?',
    body: 'Compare retailers, memberships, and the top 3 cheaper dupes people actually love.',
    mode: 'chat',
    prompt: 'For a product I’ll name next, tell me: 1) typical price range and which major retailer (Amazon, Target, Walmart, Costco, Sephora, Ulta, brand DTC) usually beats the others, 2) whether the subscribe-and-save or store-brand version is actually the same formula, and 3) the top 3 dupes people rate close to the original with the trade-offs.',
  },
];

export default function ProductsPage() {
  const nav = useNavigate();
  const { user, refresh } = useAuth();
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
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

  const withLocation = (prompt) => {
    const loc = location.trim();
    return loc
      ? `${prompt}\n\nMy location / area: ${loc}. Please tailor retailer names, local store availability, and typical local pricing to this area where relevant.`
      : prompt;
  };

  const start = async (mode, prompt, title, extra = {}) => {
    setBusy(true);
    try {
      const { data: conv } = await ConvAPI.create(title, mode);
      sessionStorage.setItem(`bm-seed-${conv.id}`, JSON.stringify({ mode, genre: null, prompt: withLocation(prompt), ...extra }));
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start');
    } finally {
      setBusy(false);
    }
  };

  const quickAsk = () => {
    const text = q.trim();
    if (!text) { toast.error('Type a product name first'); return; }
    start('chat',
      `I want a full report on this product: "${text}". Include: what it is, what it’s in (ingredients or components), any concerning ingredients or design flaws, any recall history, who should avoid it, better dupes, and where to get it cheapest. Answer in short scannable sections.`,
      `Product report — ${text.slice(0, 50)}`);
  };

  return (
    <ThemedStudioShell slug="shopping/products" backTo="/studio/shopping" backLabel="Shopping" testId="shop-products">
      {/* Local personalization — saved to your account, used across studios */}
      <Card className="mt-4 magical-card" data-testid="shop-location-card">
        <CardContent className="py-3 flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            onBlur={saveLocation}
            placeholder="Your city or zip (optional) — get locally relevant stores & pricing"
            className="h-9 text-sm"
            data-testid="shop-location-input"
          />
          {savingLocation && <Loader2 className="h-4 w-4 animate-spin shrink-0 text-muted-foreground" />}
        </CardContent>
      </Card>

      {/* Quick ask */}
      <Card className="mt-4 magical-card" data-testid="shop-quick-ask-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg"><ShoppingBag className="h-4 w-4" /> Ask about any product</CardTitle>
          <CardDescription>Brand + product name, or just a paste of what you’re looking at.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. Kirkland Signature Ashwagandha, Tide Pods, iPhone 15 Pro case…"
            onKeyDown={(e) => { if (e.key === 'Enter') quickAsk(); }}
            data-testid="shop-quick-input"
          />
          <Button disabled={busy || !q.trim()} onClick={quickAsk} className="w-full magical-btn" data-testid="shop-quick-go">
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
            Get the full report
          </Button>
        </CardContent>
      </Card>

      {/* Quick action tiles */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {ACTIONS.map((a) => (
          <Card key={a.id} className="magical-card" data-testid={`shop-action-${a.id}`}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{a.title}</CardTitle>
              <CardDescription>{a.body}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                disabled={busy}
                onClick={() => start(a.mode, a.prompt, a.title)}
                className="w-full magical-btn"
                data-testid={`shop-start-${a.id}`}
              >
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                Start
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </ThemedStudioShell>
  );
}
