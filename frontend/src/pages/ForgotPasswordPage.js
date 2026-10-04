/**
 * ForgotPasswordPage — email in, reset link out. No old password needed.
 *
 * SendGrid isn't connected yet, so the backend returns `dev_reset_link`
 * directly in the response — we show it on-screen (with a copy button) so
 * the whole flow is testable today. Once SendGrid credentials are added to
 * backend/.env, `dev_reset_link` simply stops coming back and a real email
 * is sent instead — no frontend changes needed.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Mail, ArrowLeft, ArrowRight, Copy, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { AuthAPI } from '@/lib/api';

export default function ForgotPasswordPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { toast.error('Enter your email first'); return; }
    setBusy(true);
    try {
      const { data } = await AuthAPI.forgotPassword(email.trim());
      setSent(true);
      setDevLink(data?.dev_reset_link || null);
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Something went wrong — try again');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!devLink) return;
    try {
      await navigator.clipboard.writeText(devLink);
      setCopied(true);
      toast.success('Link copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — select and copy manually');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md p-7 rounded-2xl shadow-sm border-border" data-testid="forgot-password-card">
        <Link to="/auth" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-5" data-testid="forgot-password-back-link">
          <ArrowLeft className="h-3 w-3" /> Back to sign in
        </Link>

        {!sent ? (
          <>
            <h2 className="font-display text-2xl font-semibold mb-1">Forgot your password?</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Enter your account email — we'll send a link to set a new one. No need to remember the old one.
            </p>
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="fp-email" className="text-sm">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="fp-email" type="email" required autoFocus
                    placeholder="you@example.com"
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    className="pl-9 h-11 rounded-xl"
                    data-testid="forgot-password-email-input"
                  />
                </div>
              </div>
              <Button
                type="submit" disabled={busy}
                className="w-full h-11 rounded-xl text-base font-medium gap-2"
                data-testid="forgot-password-submit-button"
              >
                {busy ? 'Sending…' : 'Send reset link'}
                {!busy && <ArrowRight className="h-4 w-4" />}
              </Button>
            </form>
          </>
        ) : (
          <div data-testid="forgot-password-sent-state">
            <div className="h-11 w-11 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </div>
            <h2 className="font-display text-2xl font-semibold mb-1">Check your email</h2>
            <p className="text-sm text-muted-foreground mb-4">
              If an account exists for <span className="font-medium text-foreground">{email}</span>, a reset link is on its way. It expires in 30 minutes.
            </p>

            {devLink && (
              <div className="rounded-xl border border-dashed border-border bg-secondary/40 p-3.5 space-y-2" data-testid="forgot-password-dev-link-box">
                <p className="text-xs text-muted-foreground">
                  Email delivery isn't connected yet, so here's your reset link directly — click it or copy it:
                </p>
                <div className="flex items-center gap-2">
                  <Input readOnly value={devLink} className="text-xs h-9" data-testid="forgot-password-dev-link-input" />
                  <Button type="button" size="icon" variant="outline" className="h-9 w-9 shrink-0" onClick={copyLink} data-testid="forgot-password-copy-button">
                    {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
                <Button
                  type="button" className="w-full h-10 rounded-lg"
                  onClick={() => { const url = new URL(devLink); nav(`${url.pathname}${url.search}`); }}
                  data-testid="forgot-password-open-dev-link-button"
                >
                  Open reset link
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
