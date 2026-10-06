/**
 * PaywallPage — the first thing a signed-in but non-subscribed user sees.
 * Big beautiful "Start your 3-day free trial" CTA that spins up a Stripe
 * checkout session and redirects into it. After payment the user lands
 * on /payment/success, we poll status, then refresh the subscription
 * context and drop them into the studios.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Sparkles, Wand2, ShieldCheck, Star, Clock, LogOut } from 'lucide-react';
import { SubscriptionAPI, AuthAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';
import { toast } from 'sonner';
import { useSubscription } from '@/contexts/SubscriptionContext';

const PERKS = [
  { icon: Wand2,  title: 'Every studio unlocked',         body: 'Tarot, Star Chart, Journal, Story, Lyrics, Music Video, Ad, and Analyze — no limits.' },
  { icon: Sparkles, title: 'Multi-model AI',             body: 'GPT, Claude, and Gemini working together. Vision, PDF, and up to 20 photos at once.' },
  { icon: ShieldCheck, title: 'Private by design',        body: 'Your journals, stories and readings never train a model. Cancel any time.' },
];

export default function PaywallPage() {
  const nav = useNavigate();
  const { sub, refresh } = useSubscription();
  const [loading, setLoading] = useState(false);

  const startTrial = async () => {
    setLoading(true);
    try {
      const { data } = await SubscriptionAPI.checkout(window.location.origin);
      if (data.checkout_url) window.location.href = data.checkout_url;
      else toast.error('Could not start checkout');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not start checkout');
      setLoading(false);
    }
  };

  const signOut = async () => {
    try { await AuthAPI.logout(); } catch (err) { logSwallowed('PaywallPage: sign out', err); }
    await refresh();
    nav('/auth', { replace: true });
  };

  // Already active? Bounce home so they can't accidentally re-subscribe.
  if (sub?.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center">
          <CardHeader>
            <CardTitle>You&apos;re already subscribed</CardTitle>
            <CardDescription>Your BrightMind Pro is active.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button asChild className="w-full"><Link to="/">Return home</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Ambient jewel-tone glow */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[hsl(var(--gold-bright)/0.18)] blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[hsl(var(--pop-teal)/0.18)] blur-3xl" />
      </div>

      <div className="relative max-w-3xl mx-auto px-4 py-10 md:py-16">
        <div className="flex justify-end mb-6">
          <Button variant="ghost" size="sm" onClick={signOut} data-testid="paywall-signout" className="text-muted-foreground">
            <LogOut className="h-3.5 w-3.5 mr-1.5" /> Sign out
          </Button>
        </div>

        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <Star className="h-3 w-3 text-[hsl(var(--gold-bright))]" />
            BrightMind Pro
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-bold leading-tight">
            Start your <span className="text-[hsl(var(--gold-bright))]">3-day free trial</span>
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            The full personal AI suite — Chat, Tarot, Star Chart, Journal, Story, Lyrics, and more. Cancel anytime before the trial ends and you won&apos;t be charged.
          </p>
        </div>

        <Card className="mt-8 border-2" style={{ borderColor: 'hsl(var(--gold-bright) / 0.35)' }}>
          <CardHeader className="text-center pb-2">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-5xl font-bold">$10</span>
              <span className="text-muted-foreground">/month</span>
            </div>
            <CardDescription className="flex items-center justify-center gap-1.5 text-[hsl(var(--gold-bright))]">
              <Clock className="h-3.5 w-3.5" /> First 3 days free — card required
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PERKS.map((p) => (
                <div key={p.title} className="rounded-lg border border-border p-3 bg-card/50">
                  <div className="flex items-center gap-2 mb-1">
                    <p.icon className="h-4 w-4 text-[hsl(var(--gold-bright))]" />
                    <div className="font-medium text-sm">{p.title}</div>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">{p.body}</p>
                </div>
              ))}
            </div>

            <Button
              onClick={startTrial}
              disabled={loading}
              className="w-full h-12 text-base font-semibold magical-btn"
              data-testid="paywall-start-trial-button"
              style={{ background: 'hsl(var(--gold-bright))', color: '#1a1720' }}
            >
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Opening checkout…</> : 'Start 3-day free trial'}
            </Button>

            <p className="text-[11px] text-center text-muted-foreground">
              You&apos;ll be charged $10 on day 4 unless you cancel from your billing portal.
              Secure checkout by Stripe. Test-mode card: <code className="text-foreground/80">4242 4242 4242 4242</code> · any future expiry · any CVC.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
