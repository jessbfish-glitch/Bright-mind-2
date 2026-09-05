/**
 * Themed sub-pages for the Writing Studio: Journal, Fiction, Memoir.
 * Each wraps the shared `StudioPromptsAndProjects` body in `ThemedStudioShell`
 * with its own theme slug and the matching sub-mode locked.
 */
import ThemedStudioShell from '@/components/ThemedStudioShell';
import StudioPromptsAndProjects from '@/components/StudioPromptsAndProjects';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { getTheme } from '@/lib/studio-themes';
import { PoetryForm } from '@/pages/SongwritingStudio';
import { useSongwritingOpts } from '@/pages/songwriting/SongwritingSubPages';

const WRITING = STUDIO_BY_KEY['writing'];
const SUB = (key) => WRITING.subModes.find((s) => s.key === key);

function WritingSubPage({ themeSlug, subModeKey, testId }) {
  const theme = getTheme(themeSlug);
  const subMode = SUB(subModeKey);
  return (
    <ThemedStudioShell
      slug={themeSlug}
      backTo="/studio/writing"
      backLabel="Writing Studio"
      testId={testId}
    >
      <StudioPromptsAndProjects studio={WRITING} subMode={subMode} theme={theme} />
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
