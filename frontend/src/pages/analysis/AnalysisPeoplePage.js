/**
 * AnalysisPeoplePage — the fourth "room" in Analysis Studio: a private
 * memory of the people you talk/write about, each with linked Analyze
 * conversations and an on-demand AI relationship breakdown.
 */
import ThemedStudioShell from '@/components/ThemedStudioShell';
import ContactsPanel from '@/components/ContactsPanel';
import { getTheme } from '@/lib/studio-themes';

const THEME_SLUG = 'analyze';

export default function AnalysisPeoplePage() {
  const theme = getTheme(THEME_SLUG);
  return (
    <ThemedStudioShell
      slug={THEME_SLUG}
      backTo="/studio/analysis"
      backLabel="Analysis"
      testId="analysis-people-page"
    >
      <ContactsPanel theme={theme} />
    </ThemedStudioShell>
  );
}
