/**
 * SubscriptionContext — reads the user's subscription snapshot from
 * AuthContext (which comes back on /auth/me) plus a refetch endpoint for
 * post-checkout polling. Consumed by <RequirePro> in App.js to route
 * unpaid users to /paywall.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { SubscriptionAPI } from '@/lib/api';

const SubscriptionContext = createContext(null);

function subFromUser(u) {
  if (!u) return null;
  return {
    status: u.subscription_status || 'none',
    is_active: !!u.subscription_is_active,
    trial_end: u.subscription_trial_end || null,
    current_period_end: u.subscription_current_period_end || null,
    cancel_at_period_end: !!u.subscription_cancel_at_period_end,
  };
}

export function SubscriptionProvider({ children }) {
  const { user, loading: authLoading, refresh: refreshAuth } = useAuth();
  const [overlay, setOverlay] = useState(null);   // fresher snapshot after direct /subscription/me fetch

  // Prefer the freshest source of truth.
  const sub = useMemo(() => overlay || subFromUser(user), [overlay, user]);

  // Directly refetch /subscription/me (used after Stripe redirect).
  const refreshSub = useCallback(async () => {
    try {
      const { data } = await SubscriptionAPI.me();
      setOverlay(data);
      // Also re-pull /auth/me so the rest of the app sees the same status.
      await refreshAuth?.();
    } catch { /* silently keep prior state */ }
  }, [refreshAuth]);

  // When the user logs out, drop any cached overlay.
  useEffect(() => { if (!user) setOverlay(null); }, [user]);

  return (
    <SubscriptionContext.Provider value={{ user, sub, loading: authLoading, refresh: refreshAuth, refreshSub }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used within SubscriptionProvider');
  return ctx;
}
