/**
 * NotationStudioWrapper — credit-gated entry point for the standalone
 * Notation Studio (a full Canvas/AudioContext composer app served as a
 * static asset at /notation-studio.html).
 *
 * Flow:
 *   1. Show a themed "unlock" gate with cost (9 credits) + current balance.
 *   2. On confirm, POST /api/credits/spend {amount: 9} — this is the ONLY
 *      moment credits are charged. If the balance is too low, show a clear
 *      insufficient-credits state instead of silently failing.
 *   3. Only after a successful charge do we mount the iframe pointing at
 *      the raw HTML app. Leaving the route re-locks it — the charge is
 *      per visit, by design (kept simple, no session bookkeeping).
 *
 * Route: /studio/songwriting/notation
 */
import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Music, Sparkles, Coins, ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { getTheme } from '@/lib/studio-themes';
import { Button } from '@/components/ui/button';
import { CreditsAPI } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

const COST = 9;

export default function NotationStudioWrapper() {
  const theme = getTheme('songwriting/notation');
  const nav = useNavigate();
  const { user, refresh } = useAuth();

  // 'gate' -> confirm screen | 'charging' -> spend in flight | 'unlocked' -> iframe live
  const [stage, setStage] = useState('gate');
  const [balance, setBalance] = useState(user?.unlimited ? null : (typeof user?.credits === 'number' ? user.credits : null));
  const [unlimited, setUnlimited] = useState(Boolean(user?.is_admin));
  const [balanceLoaded, setBalanceLoaded] = useState(false);
  const [error, setError] = useState(null);

  const loadBalance = useCallback(async () => {
    try {
      const { data } = await CreditsAPI.me();
      setUnlimited(Boolean(data.unlimited));
      setBalance(typeof data.credits === 'number' ? data.credits : null);
    } catch (err) {
      // Non-fatal — the gate still shows, we just can't preview the balance.
      console.warn('[notation-studio] could not load credit balance', err);
    } finally {
      setBalanceLoaded(true);
    }
  }, []);

  useEffect(() => { loadBalance(); }, [loadBalance]);

  const handleUnlock = async () => {
    setStage('charging');
    setError(null);
    try {
      const { data } = await CreditsAPI.spend(COST, 'notation_studio');
      setUnlimited(Boolean(data.unlimited));
      setBalance(typeof data.credits === 'number' ? data.credits : null);
      refresh?.();
      toast.success(
        data.unlimited ? 'Notation Studio unlocked' : `Notation Studio unlocked — ${COST} credits used`,
        { description: data.unlimited ? undefined : `${data.credits} credits remaining.` }
      );
      setStage('unlocked');
    } catch (err) {
      const detail = err?.response?.data?.detail;
      if (err?.response?.status === 402 && detail?.error === 'insufficient_credits') {
        setBalance(detail.credits);
        setError({ kind: 'insufficient', credits: detail.credits, required: detail.required });
      } else {
        setError({ kind: 'generic' });
      }
      setStage('gate');
    }
  };

  if (stage === 'unlocked') {
    return (
      <div className="min-h-screen relative bg-slate-950" data-testid="notation-studio-unlocked">
        <button
          onClick={() => nav('/studio/songwriting')}
          data-testid="notation-studio-exit-btn"
          className="fixed top-3 left-3 z-50 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition-colors hover:brightness-110 focus-visible:outline focus-visible:outline-2"
          style={{ background: 'rgba(15,23,42,0.85)', color: theme.text, border: `1px solid ${theme.accent}66`, outlineColor: theme.accent }}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Exit to Songwriting
        </button>
        <iframe
          src="/notation-studio.html"
          title="Notation Studio"
          data-testid="notation-studio-iframe"
          className="w-full h-screen border-0"
          allow="autoplay"
        />
      </div>
    );
  }

  return (
    <ThemedStudioShell
      slug="songwriting/notation"
      backTo="/studio/songwriting"
      backLabel="Songwriting"
      testId="notation-studio-gate"
    >
      <div className="mt-6 max-w-xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}
          className="magical-card rounded-2xl p-7 text-center"
          style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${theme.border}` }}
        >
          <div
            className="mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-5 ring-1"
            style={{ background: `${theme.accent}18`, color: theme.accent, borderColor: `${theme.accent}44`, boxShadow: `0 0 30px ${theme.accent}30` }}
          >
            <Music className="h-7 w-7" />
          </div>

          <h2 className="font-display text-2xl font-bold" style={{ color: theme.text }}>
            Open the Notation Studio
          </h2>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.muted }}>
            A full staff-paper composer — write melodies note by note, layer lyrics under the
            staff, and play your piece back. This one's a premium tool with its own one-time cost.
          </p>

          <div
            className="mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
            style={{ background: `${theme.accent}18`, color: theme.accent, border: `1px solid ${theme.accent}44` }}
            data-testid="notation-studio-cost-badge"
          >
            <Sparkles className="h-4 w-4" /> Costs {COST} credits to open
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs" style={{ color: theme.muted }}>
            <Coins className="h-3.5 w-3.5" />
            {!balanceLoaded && <span data-testid="notation-studio-balance">Checking your balance…</span>}
            {balanceLoaded && unlimited && (
              <span data-testid="notation-studio-balance">Admin access — unlimited credits</span>
            )}
            {balanceLoaded && !unlimited && (
              <span data-testid="notation-studio-balance">
                You have <span className="font-semibold" style={{ color: theme.text }}>{balance ?? 0}</span> credits
              </span>
            )}
          </div>

          <AnimatePresence>
            {error?.kind === 'insufficient' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 rounded-xl p-3 text-sm flex items-start gap-2 text-left"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5' }}
                data-testid="notation-studio-insufficient-error"
              >
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>
                  Not enough credits — you have {error.credits}, this needs {error.required}.
                  Credits refresh with your plan, or check Billing for options.
                </span>
              </motion.div>
            )}
            {error?.kind === 'generic' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 rounded-xl p-3 text-sm flex items-start gap-2 text-left"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5' }}
                data-testid="notation-studio-generic-error"
              >
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>Something went wrong unlocking the studio. Please try again.</span>
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            onClick={handleUnlock}
            disabled={stage === 'charging' || (balanceLoaded && !unlimited && (balance ?? 0) < COST)}
            className="magical-btn mt-6 w-full h-12 gap-2 text-white font-semibold text-sm tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
            data-testid="notation-studio-unlock-btn"
          >
            {stage === 'charging'
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Unlocking…</>
              : <><Sparkles className="h-4 w-4" /> Unlock for {COST} credits</>}
          </Button>

          {balanceLoaded && !unlimited && (balance ?? 0) < COST && (
            <p className="mt-3 text-xs" style={{ color: theme.muted }} data-testid="notation-studio-cannot-afford">
              You don't have enough credits yet to open this tool.
            </p>
          )}
        </motion.div>
      </div>
    </ThemedStudioShell>
  );
}
