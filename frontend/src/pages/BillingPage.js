import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { SubscriptionAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  ArrowLeft, CreditCard, Loader2, ShieldCheck, Sparkles, CalendarClock, Undo2, XCircle,
  Gift, Copy, Users,
} from 'lucide-react';

const fmtDate = (iso) => {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  } catch { return null; }
};

const STATUS_LABELS = {
  trialing: { label: 'Free trial', tone: 'gold' },
  active: { label: 'Active', tone: 'gold' },
  past_due: { label: 'Payment issue', tone: 'muted' },
  canceled: { label: 'Canceled', tone: 'muted' },
  none: { label: 'No subscription', tone: 'muted' },
};

export default function BillingPage() {
  const { user } = useAuth();
  const { sub, refreshSub } = useSubscription();
  const [busy, setBusy] = useState('');

  // Pull a fresh, complete snapshot (trial_end, period end, cancel flag) on mount.
  useEffect(() => { refreshSub?.(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  // Referral code — only for admins / active subscribers (403 otherwise → hide card).
  const [referral, setReferral] = useState(null);
  const eligibleForReferral = !!user?.is_admin || !!sub?.is_active;
  useEffect(() => {
    if (!eligibleForReferral) { setReferral(null); return; }
    let cancel = false;
    SubscriptionAPI.referral()
      .then(({ data }) => { if (!cancel) setReferral(data); })
      .catch(() => { if (!cancel) setReferral(null); });
    return () => { cancel = true; };
  }, [eligibleForReferral]);

  const copyReferral = async () => {
    if (!referral?.code) return;
    try {
      await navigator.clipboard.writeText(referral.code);
      toast.success(`Code ${referral.code} copied — share it with a friend!`);
    } catch {
      toast.error('Could not copy — long-press the code to copy it manually');
    }
  };

  const status = sub?.status || 'none';
  const meta = STATUS_LABELS[status] || STATUS_LABELS.none;
  const isActive = !!sub?.is_active;
  const cancelScheduled = !!sub?.cancel_at_period_end;
  const trialEnd = fmtDate(sub?.trial_end);
  const periodEnd = fmtDate(sub?.current_period_end);

  const openPortal = async () => {
    setBusy('portal');
    try {
      const { data } = await SubscriptionAPI.portal(window.location.origin + '/billing');
      window.location.href = data.portal_url;
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not open the billing portal');
      setBusy('');
    }
  };

  const doCancel = async () => {
    setBusy('cancel');
    try {
      await SubscriptionAPI.cancel();
      await refreshSub?.();
      toast.success('Cancellation scheduled — you keep access until the end of your period');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not cancel — try the billing portal instead');
    } finally {
      setBusy('');
    }
  };

  const doResume = async () => {
    setBusy('resume');
    try {
      await SubscriptionAPI.resume();
      await refreshSub?.();
      toast.success('Welcome back — your subscription will continue');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not resume the subscription');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground bm-hero-glow">
      <div className="max-w-2xl mx-auto px-5 py-8" data-testid="billing-page">
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6"
              data-testid="billing-back-link">
          <ArrowLeft className="h-3 w-3" /> Back to studios
        </Link>

        <div className="flex items-center gap-2 mb-1">
          <CreditCard className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
          <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Billing</span>
        </div>
        <h1 className="font-display text-3xl font-semibold mb-1">Manage your subscription</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Update your card, view invoices, or change your plan — no emails needed.
        </p>

        <Card className="p-6 rounded-2xl border border-border space-y-5" data-testid="billing-status-card">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground">BrightMind Pro · $10 / month</div>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline"
                       className={meta.tone === 'gold'
                         ? 'border-[hsl(var(--gold))] text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]'
                         : 'text-muted-foreground'}
                       data-testid="billing-status-badge">
                  {meta.label}
                </Badge>
                {cancelScheduled && (
                  <Badge variant="outline" className="text-muted-foreground" data-testid="billing-cancel-scheduled-badge">
                    Ends {periodEnd || 'at period end'}
                  </Badge>
                )}
              </div>
            </div>
            <Sparkles className="h-6 w-6 text-[hsl(var(--gold))]" aria-hidden />
          </div>

          {(trialEnd || periodEnd) && (
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <CalendarClock className="h-4 w-4 mt-0.5 shrink-0" />
              <div data-testid="billing-dates">
                {status === 'trialing' && trialEnd && <div>Your free trial ends on <span className="text-foreground font-medium">{trialEnd}</span> — your card is charged then.</div>}
                {status === 'active' && periodEnd && !cancelScheduled && <div>Next renewal: <span className="text-foreground font-medium">{periodEnd}</span></div>}
                {cancelScheduled && periodEnd && <div>You keep full access until <span className="text-foreground font-medium">{periodEnd}</span>. No further charges after that.</div>}
              </div>
            </div>
          )}

          {user?.is_admin && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground rounded-xl border border-border p-3">
              <ShieldCheck className="h-4 w-4 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
              You're the admin — you always have full access, no subscription needed.
            </div>
          )}

          <Separator />

          {isActive ? (
            <div className="space-y-3">
              <Button onClick={openPortal} disabled={!!busy} className="w-full bm-gold-shimmer-bg text-black gap-2"
                      data-testid="billing-portal-button">
                {busy === 'portal' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                Update card · view invoices
              </Button>

              {cancelScheduled ? (
                <Button variant="outline" onClick={doResume} disabled={!!busy} className="w-full gap-2"
                        data-testid="billing-resume-button">
                  {busy === 'resume' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />}
                  Resume subscription
                </Button>
              ) : (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" disabled={!!busy} className="w-full gap-2 text-muted-foreground"
                            data-testid="billing-cancel-button">
                      <XCircle className="h-4 w-4" /> Cancel subscription
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent data-testid="billing-cancel-dialog">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
                      <AlertDialogDescription>
                        You'll keep full access until {periodEnd || 'the end of your current period'} and won't be
                        charged again. You can resume anytime before then.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-testid="billing-cancel-dialog-keep">Keep my subscription</AlertDialogCancel>
                      <AlertDialogAction onClick={doCancel} data-testid="billing-cancel-dialog-confirm">
                        Yes, cancel
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          ) : !user?.is_admin && (
            <div className="space-y-3" data-testid="billing-no-subscription">
              <p className="text-sm text-muted-foreground">
                {sub?.has_customer
                  ? 'Your subscription has ended. Restart anytime — your history is safe.'
                  : 'You don\u2019t have a subscription yet. Start your free 3-day trial to unlock everything.'}
              </p>
              <Button asChild className="w-full bm-gold-shimmer-bg text-black gap-2" data-testid="billing-start-trial-button">
                <Link to="/paywall"><Sparkles className="h-4 w-4" /> Start free trial</Link>
              </Button>
              {sub?.has_customer && (
                <Button variant="outline" onClick={openPortal} disabled={!!busy} className="w-full gap-2"
                        data-testid="billing-portal-button">
                  {busy === 'portal' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  View past invoices
                </Button>
              )}
            </div>
          )}
        </Card>

        {referral && (
          <Card className="p-6 rounded-2xl border border-border mt-4 space-y-4" data-testid="billing-referral-card">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
              <h2 className="font-display text-xl font-semibold">Share BrightMind</h2>
            </div>
            <p className="text-sm text-muted-foreground -mt-2">
              Give friends <span className="text-foreground font-medium">{referral.percent_off}% off their first month</span> with
              your personal code. Their discount applies automatically at checkout.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-xl border border-dashed border-[hsl(var(--gold))] px-4 py-3 font-mono font-semibold tracking-wider text-center select-all"
                   data-testid="billing-referral-code">
                {referral.code}
              </div>
              <Button variant="outline" onClick={copyReferral} className="gap-1 shrink-0 h-12"
                      data-testid="billing-referral-copy">
                <Copy className="h-4 w-4" /> Copy
              </Button>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="billing-referral-stats">
              <Users className="h-4 w-4" />
              {referral.times_redeemed > 0
                ? <span><span className="text-foreground font-semibold">{referral.times_redeemed}</span> friend{referral.times_redeemed === 1 ? '' : 's'} joined with your code so far</span>
                : <span>No redemptions yet — send your code to a friend to get started</span>}
            </div>
          </Card>
        )}

        <p className="text-xs text-muted-foreground text-center mt-4">
          Payments are processed securely by Stripe. We never see your card number.
        </p>
      </div>
    </div>
  );
}
