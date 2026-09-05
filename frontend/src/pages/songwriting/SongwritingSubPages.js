/**
 * Themed Songwriting ("Music Studio") sub-pages — Lyrics lives at its own
 * URL with its own world. (Poetry moved to the Writing Studio.)
 */
import { useEffect, useState } from 'react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SongwritingAPI } from '@/lib/api';
import { LyricsForm } from '@/pages/SongwritingStudio';
import { toast } from 'sonner';

export function useSongwritingOpts(enabled = true) {
  const [opts, setOpts] = useState(null);
  const [loading, setLoading] = useState(enabled);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setLoading(true);
    SongwritingAPI.options()
      .then(({ data }) => { if (alive) setOpts(data); })
      .catch(() => { if (alive) toast.error('Could not load songwriting options'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [enabled]);
  return { opts, loading };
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
