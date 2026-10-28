import { useNavigate } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-6" data-testid="not-found-page">
      <Card className="max-w-md w-full p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mx-auto">
          <Compass className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="font-display text-2xl font-semibold">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          That page doesn't exist or may have moved. Let's get you back to somewhere useful.
        </p>
        <Button className="gap-2 mx-auto" onClick={() => navigate('/')} data-testid="not-found-home-button">
          <Home className="h-4 w-4" /> Back to BrightMind
        </Button>
      </Card>
    </div>
  );
}
