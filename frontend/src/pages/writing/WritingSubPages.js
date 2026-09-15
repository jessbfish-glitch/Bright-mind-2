/**
 * Themed sub-pages for the Writing Studio: Journal, Fiction, Memoir.
 *
 * These are reached directly (e.g. a bookmark or the browser back button) —
 * normal navigation from WritingHome now skips straight to a fresh chat
 * (see WritingHome.js). So each of these immediately creates a project in
 * its sub-mode and redirects, rather than showing the old "prompt library"
 * page first.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { startProject } from '@/lib/startProject';
import { PoetryForm } from '@/pages/SongwritingStudio';
import { useSongwritingOpts } from '@/pages/songwriting/SongwritingSubPages';

const WRITING = STUDIO_BY_KEY['writing'];
const SUB = (key) => WRITING.subModes.find((s) => s.key === key);

function WritingSubPage({ themeSlug, subModeKey, testId }) {
  const nav = useNavigate();
  const subMode = SUB(subModeKey);
  const [error, setError] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    startProject(nav, subMode, WRITING.label).catch((e) => {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
      setError(true);
    });
  }, [nav, subMode]);

  return (
    <ThemedStudioShell
      slug={themeSlug}
      backTo="/studio/writing"
      backLabel="Writing Studio"
      testId={testId}
    >
      <div className="min-h-[40vh] flex items-center justify-center">
        {error ? (
          <p className="text-sm text-muted-foreground">Couldn&apos;t start this project — go back and try again.</p>
        ) : (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        )}
      </div>
    </ThemedStudioShell>
  );
}

export function WritingJournalPage() {
  return <WritingSubPage themeSlug="journal" subModeKey="journal" testId="writing-journal-page" />;
}
export function WritingFictionPage() {
  return <WritingSubPage themeSlug="story/fiction" subModeKey="fiction" testId="writing-fiction-page" />;
}
export function WritingMemoirPage() {
  return <WritingSubPage themeSlug="story/memoir" subModeKey="memoir" testId="writing-memoir-page" />;
}
export function WritingArticlePage() {
  return <WritingSubPage themeSlug="story/article" subModeKey="article" testId="writing-article-page" />;
}

// Poetry — moved here from the Songwriting Studio ("Music Studio"). Uses the
// same bespoke form (poem type/style/mood/length) as before, just re-homed
// under Writing since it's page-based writing, not music.
export function WritingPoetryPage() {
  const { opts, loading } = useSongwritingOpts();
  return (
    <ThemedStudioShell
      slug="songwriting/poetry"
      backTo="/studio/writing"
      backLabel="Writing Studio"
      testId="writing-poetry-page"
    >
      <PoetryForm opts={opts} loading={loading} />
    </ThemedStudioShell>
  );
}
