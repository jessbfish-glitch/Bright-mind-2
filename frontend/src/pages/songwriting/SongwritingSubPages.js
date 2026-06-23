/**
 * Themed Songwriting sub-pages — Poetry & Lyrics each live at their own URL
 * with their own world.
 */
import { useEffect, useState } from 'react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SongwritingAPI } from '@/lib/api';
import { LyricsForm, PoetryForm } from '@/pages/SongwritingStudio';
import { toast } from 'sonner';

function useSongwritingOpts() {
  const [opts, setOpts] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    SongwritingAPI.options()
      .then(({ data }) => { if (alive) setOpts(data); })
      .catch(() => { if (alive) toast.error('Could not load songwriting options'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);
  return { opts, loading };
}

export function PoetryPage() {
  const { opts, loading } = useSongwritingOpts();
  return (
    <ThemedStudioShell
      slug="songwriting/poetry"
      backTo="/studio/songwriting"
      backLabel="Songwriting"
      testId="poetry-page"
    >
      <PoetryForm opts={opts} loading={loading} />
    </ThemedStudioShell>
  );
}

export function LyricsPage() {
  const { opts, loading } = useSongwritingOpts();
  return (
    <ThemedStudioShell
      slug="songwriting/lyrics"
      backTo="/studio/songwriting"
      backLabel="Songwriting"
      testId="lyrics-page"
    >
      <LyricsForm opts={opts} loading={loading} />
    </ThemedStudioShell>
  );
}
