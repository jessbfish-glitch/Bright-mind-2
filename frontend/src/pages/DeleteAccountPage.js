import { Mail, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// Signed-in route explaining HOW to request deletion — there is no
// self-service "delete now" button yet since that needs a real backend
// deletion flow (and a cooling-off step) that doesn't exist. This just
// gives the user a clear, honest path to request it.
export default function DeleteAccountPage() {
  const { user } = useAuth();
  const mailto = `mailto:support@brightmind.dev?subject=${encodeURIComponent('Account deletion request')}&body=${encodeURIComponent(`Please delete my BrightMind account and all associated data.\n\nAccount email: ${user?.email || ''}`)}`;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6" data-testid="delete-account-page">
      <Card className="max-w-lg w-full p-8 space-y-4">
        <div className="h-11 w-11 rounded-full bg-destructive/10 flex items-center justify-center">
          <ShieldAlert className="h-5 w-5 text-destructive" />
        </div>
        <h1 className="font-display text-2xl font-semibold">Delete my account</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          We don't delete accounts instantly from this screen yet — deleting everything (conversations, saved
          items, subscription) needs a human to confirm it's really you first. Send the request below and we'll
          process it and confirm by email, typically within a few business days.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          If you have an active subscription, cancel it first from <a href="/billing" className="underline hover:text-foreground">Billing</a> to
          stop future charges — deleting your account does not automatically cancel billing.
        </p>
        <Button asChild className="gap-2 w-full" data-testid="delete-account-request-button">
          <a href={mailto}>
            <Mail className="h-4 w-4" /> Email us to request deletion
          </a>
        </Button>
      </Card>
    </div>
  );
}
