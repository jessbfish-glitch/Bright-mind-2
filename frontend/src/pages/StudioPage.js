/**
 * StudioPage — landing route for studios that don't have a dedicated themed
 * home (Chat, Ad, Music Video, Imagine, Financial, ...). These are all
 * single-sub-mode studios, so there's nothing to choose here — we
 * immediately create a fresh conversation and land the user straight in the
 * chat, instead of stopping them on a "prompt library" page they'd have to
 * click through (a "+ Blank" button) just to start typing.
 *
 * Curated prompts for the studio are still one tap away inside the chat via
 * the "Library" button (opens a closable drawer), and past projects via the
 * "History" button — so nothing is lost, just the extra click-through gate.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { startProject } from '@/lib/startProject';

export default function StudioPage() {
  const { key } = useParams();
  const studio = STUDIO_BY_KEY[key];
  const nav = useNavigate();
  const [error, setError] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!studio || startedRef.current) return;
    startedRef.current = true;
    startProject(nav, studio.subModes[0], studio.label).catch((e) => {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
      setError(true);
    });
  }, [studio, nav]);

  if (!studio) {
    return (
      <div className="min-h-screen flex items-center justify-center text-foreground">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Unknown studio.</p>
          <Link to="/" className="text-sm underline">Back to Studios</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground" data-testid="studio-page-redirecting">
      <div className="text-center">
        {error ? (
          <>
            <p className="text-muted-foreground mb-4">Couldn&apos;t start {studio.label}.</p>
            <Link to="/" className="text-sm underline">Back to Studios</Link>
          </>
        ) : (
          <>
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Opening {studio.label}…</p>
          </>
        )}
      </div>
    </div>
  );
}
