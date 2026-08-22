/**
 * PaywallGate — router wrapper. Redirects any signed-in user without an
 * active subscription to /paywall, and unauthenticated users to /auth.
 * Payment pages and the paywall itself are always allowed through so the
 * checkout flow can complete.
 */
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';

const OPEN_PATHS = new Set(['/auth', '/paywall', '/payment/success', '/payment/cancel']);

export default function PaywallGate({ children }) {
  const { user, sub, loading } = useSubscription();
  const location = useLocation();
  const path = location.pathname;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Unauthenticated → let /auth through, block everything else.
  if (!user) {
    if (path === '/auth') return children;
    return <Navigate to="/auth" replace state={{ from: path }} />;
  }

  // Admin bypasses paywall (support / ops).
  if (user.is_admin) return children;

  // Payment-flow pages are always allowed.
  if (OPEN_PATHS.has(path) || path.startsWith('/payment/')) return children;

  const active = sub?.is_active;
  if (!active) return <Navigate to="/paywall" replace />;

  return children;
}
