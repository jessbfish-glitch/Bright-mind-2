/**
 * PaymentCancelPage — Stripe returns the user here if they close/cancel
 * the checkout without paying. We just offer to try again.
 */
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle } from 'lucide-react';

export default function PaymentCancelPage() {
  const nav = useNavigate();
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="max-w-md w-full text-center" data-testid="payment-cancel-card">
        <CardHeader>
          <XCircle className="h-10 w-10 mx-auto text-muted-foreground" />
          <CardTitle className="mt-2">Checkout canceled</CardTitle>
          <CardDescription>No card was charged. Take your time — your 3-day free trial is still on the table.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            className="w-full"
            data-testid="payment-cancel-back"
            onClick={() => nav('/paywall', { replace: true })}
          >
            Back to the offer
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
