/**
 * Themed sub-pages for the Analysis Studio: Conversations (analyze), Images
 * (vision), Documents (pdf). Each wraps `StudioPromptsAndProjects` in a
 * `ThemedStudioShell` with its own theme slug and the matching sub-mode
 * locked.
 */
import ThemedStudioShell from '@/components/ThemedStudioShell';
import StudioPromptsAndProjects from '@/components/StudioPromptsAndProjects';
import { STUDIO_BY_KEY } from '@/lib/studios';
import { getTheme } from '@/lib/studio-themes';

const ANALYSIS = STUDIO_BY_KEY['analysis'];
const SUB = (key) => ANALYSIS.subModes.find((s) => s.key === key);

function AnalysisSubPage({ themeSlug, subModeKey, testId }) {
  const theme = getTheme(themeSlug);
  const subMode = SUB(subModeKey);
  return (
    <ThemedStudioShell
      slug={themeSlug}
      backTo="/studio/analysis"
      backLabel="Analysis Studio"
      testId={testId}
    >
      <StudioPromptsAndProjects studio={ANALYSIS} subMode={subMode} theme={theme} />
    </ThemedStudioShell>
  );
}

export function AnalysisConversationsPage() {
  return <AnalysisSubPage themeSlug="analyze" subModeKey="analyze" testId="analysis-conversations-page" />;
}
export function AnalysisImagesPage() {
  return <AnalysisSubPage themeSlug="vision" subModeKey="vision" testId="analysis-images-page" />;
}
export function AnalysisDocumentsPage() {
  return <AnalysisSubPage themeSlug="pdf" subModeKey="pdf" testId="analysis-documents-page" />;
}
