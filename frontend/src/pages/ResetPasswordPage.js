/**
 * ResetPasswordPage — lands here from the emailed (or on-screen dev-mode)
 * reset link, e.g. /reset-password?token=.... No old password required.
 */
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Lock, ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { AuthAPI } from '@/lib/api';

export default function ResetPasswordPage() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) { toast.error('This reset link is missing its token'); return; }
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (password !== confirm) { toast.error("Passwords don't match"); return; }
    setBusy(true);
    try {
      await AuthAPI.resetPassword(token, password);
      setDone(true);
      toast.success('Password updated — sign in with your new password');
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Could not reset password — the link may have expired');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md p-7 rounded-2xl shadow-sm border-border" data-testid="reset-password-card">
        <Link to="/auth" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-5" data-testid="reset-password-back-link">
          <ArrowLeft className="h-3 w-3" /> Back to sign in
        </Link>

        {!token && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive mb-4" data-testid="reset-password-missing-token">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>This link is missing its reset token. Request a new one from the <Link to="/forgot-password" className="underline">forgot password</Link> page.</span>
          </div>
        )}

        {!done ? (
          <>
            <h2 className="font-display text-2xl font-semibold mb-1">Set a new password</h2>
            <p className="text-sm text-muted-foreground mb-6">No need to remember the old one — just pick a new password below.</p>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rp-password" className="text-sm">New password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="rp-password" type="password" required autoFocus minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password} onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 h-11 rounded-xl"
                    data-testid="reset-password-new-input"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rp-confirm" className="text-sm">Confirm new password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="rp-confirm" type="password" required minLength={6}
                    autoComplete="new-password"
                    placeholder="Type it again"
                    value={confirm} onChange={(e) => setConfirm(e.target.value)}
                    className="pl-9 h-11 rounded-xl"
                    data-testid="reset-password-confirm-input"
                  />
                </div>
              </div>
              <Button
                type="submit" disabled={busy || !token}
                className="w-full h-11 rounded-xl text-base font-medium gap-2"
                data-testid="reset-password-submit-button"
              >
                {busy ? 'Updating…' : 'Update password'}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>
          </>
        ) : (
          <div data-testid="reset-password-done-state">
            <div className="h-11 w-11 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </div>
            <h2 className="font-display text-2xl font-semibold mb-1">Password updated</h2>
            <p className="text-sm text-muted-foreground mb-5">You're all set — sign in with your new password.</p>
            <Button className="w-full h-11 rounded-xl" onClick={() => nav('/auth')} data-testid="reset-password-go-to-login-button">
              Go to sign in
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
