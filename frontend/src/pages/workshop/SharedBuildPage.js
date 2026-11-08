import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Hammer, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { WorkshopAPI } from '@/lib/api';
import { DISCLAIMER_TEXT } from '@/pages/workshop/WorkshopHome';

const WorkshopBench = lazy(() => import('@/components/workshop/WorkshopBench'));

export default function SharedBuildPage() {
  const { token } = useParams();
  const [build, setBuild] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    WorkshopAPI.shared(token)
      .then(({ data }) => setBuild(data))
      .catch((e) => setError(e?.response?.data?.detail || 'This build link was turned off or does not exist.'));
  }, [token]);

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="shared-build-page">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <img src="/logo-icon.png" alt="" className="h-8 w-8 object-contain" />
            <div className="min-w-0">
              <div className="font-display text-base font-semibold leading-tight">BrightMind Workshop</div>
              <div className="text-[10px] text-muted-foreground tracking-[0.14em] uppercase">Shared build · view only</div>
            </div>
          </Link>
          <Link to="/auth"><Button size="sm" data-testid="shared-build-cta">Make your own</Button></Link>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-4 space-y-3">
        {error && <p className="text-center py-16 text-muted-foreground" data-testid="shared-build-error">{error}</p>}
        {!error && !build && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin" /></div>}
        {build && (
          <>
            <h1 className="text-2xl sm:text-3xl font-display font-bold flex items-center gap-2" data-testid="shared-build-title">
              <Hammer className="h-5 w-5 shrink-0" /> {build.project}
            </h1>
            <Suspense fallback={<div className="h-[58vh] min-h-[360px] rounded-2xl bg-muted animate-pulse" />}>
              <WorkshopBench build={build} readOnly />
            </Suspense>
            <p className="text-xs text-muted-foreground">{DISCLAIMER_TEXT}</p>
          </>
        )}
      </main>
    </div>
  );
}
