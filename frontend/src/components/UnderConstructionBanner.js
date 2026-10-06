/**
 * UnderConstructionBanner — shown instead of a studio's content when an
 * admin has frozen that studio via the Admin Cockpit ("Studio Freeze").
 * Regular users see this; admins always bypass it (checked by the caller).
 */
import { Link } from 'react-router-dom';
import { Construction, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const UnderConstructionBanner = ({ message }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground px-4" data-testid="under-construction-banner">
      <Card className="max-w-md w-full text-center p-8 rounded-2xl border border-border">
        <CardContent className="space-y-4 p-0">
          <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Construction className="h-7 w-7 text-muted-foreground" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-semibold" data-testid="under-construction-title">Under Construction</h1>
            <p className="text-sm text-muted-foreground" data-testid="under-construction-message">
              {message?.trim() || 'This studio is temporarily unavailable while we make it better. Check back soon!'}
            </p>
          </div>
          <Button asChild className="mt-2" data-testid="under-construction-back-button">
            <Link to="/"><ArrowLeft className="h-4 w-4 mr-2" /> Back to Studios</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default UnderConstructionBanner;
