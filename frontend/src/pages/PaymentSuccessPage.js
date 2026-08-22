/**
 * PaymentSuccessPage — Stripe returns the user here after checkout.
 * We read ?session_id=..., poll /api/payments/status/{sid} until it
 * flips to 'paid' (or times out), then bounce home. The subscription
 * context is refreshed so the paywall gate lets the user through.
 */
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SubscriptionAPI } from '@/lib/api';
import { useSubscription } from '@/contexts/SubscriptionContext';

const POLL_INTERVAL_MS = 2000;
const MAX_ATTEMPTS = 15;

export default function PaymentSuccessPage() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { refreshSub } = useSubscription();
  const sessionId = sp.get('session_id');
  const [state, setState] = useState('polling'); // polling | success | timeout | error
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!sessionId) { setState('error'); return; }
    let cancelled = false;
    let tries = 0;
    const tick = async () => {
      if (cancelled) return;
      tries += 1;
      setAttempts(tries);
      try {
        const { data } = await SubscriptionAPI.status(sessionId);
        if (data.payment_status === 'paid') {
          await refreshSub();
          setState('success');
          return;
        }
        if (['expired', 'failed'].includes(data.payment_status)) {
          setState('error');
          return;
        }
      } catch { /* transient — keep polling */ }
      if (tries >= MAX_ATTEMPTS) { setState('timeout'); return; }
      setTimeout(tick, POLL_INTERVAL_MS);
    };
    tick();
    return () => { cancelled = true; };
  }, [sessionId, refreshSub]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="max-w-md w-full text-center" data-testid="payment-success-card">
        <CardHeader>
          {state === 'polling' && (
            <>
              <Loader2 className="h-10 w-10 mx-auto text-[hsl(var(--gold-bright))] animate-spin" />
              <CardTitle className="mt-2">Confirming your trial…</CardTitle>
              <CardDescription>Talking to Stripe (attempt {attempts}/{MAX_ATTEMPTS})</CardDescription>
            </>
          )}
          {state === 'success' && (
            <>
              <CheckCircle2 className="h-10 w-10 mx-auto text-[hsl(var(--gold-bright))]" />
              <CardTitle className="mt-2">You&apos;re in — welcome to BrightMind Pro</CardTitle>
              <CardDescription>Your 3-day trial has started. Enjoy the whole suite.</CardDescription>
            </>
          )}
          {(state === 'timeout' || state === 'error') && (
            <>
              <AlertTriangle className="h-10 w-10 mx-auto text-[hsl(var(--pop-red))]" />
              <CardTitle className="mt-2">Hmm, something&apos;s slow</CardTitle>
              <CardDescription>
                {state === 'timeout'
                  ? "We're still waiting on Stripe. Refresh the app in a minute — your trial is safe."
                  : 'We could not verify your checkout. Try again or contact support.'}
              </CardDescription>
            </>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {state === 'success' && (
            <Button data-testid="payment-success-continue" onClick={() => nav('/', { replace: true })} className="w-full">
              Continue to BrightMind
            </Button>
          )}
          {(state === 'timeout' || state === 'error') && (
            <>
              <Button onClick={() => nav('/', { replace: true })} className="w-full">Return home</Button>
              <Button variant="outline" onClick={() => nav('/paywall', { replace: true })} className="w-full">Back to paywall</Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
