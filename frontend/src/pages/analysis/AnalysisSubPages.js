/**
 * Themed sub-pages for the Analysis Studio: Conversations (analyze), Images
 * (vision), Documents (pdf).
 *
 * These are reached directly (e.g. a bookmark or the browser back button) —
 * normal navigation from AnalysisHome now skips straight to a fresh chat
 * (see AnalysisHome.js). So each of these immediately creates a project in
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

const ANALYSIS = STUDIO_BY_KEY['analysis'];
const SUB = (key) => ANALYSIS.subModes.find((s) => s.key === key);

function AnalysisSubPage({ themeSlug, subModeKey, testId }) {
  const nav = useNavigate();
  const subMode = SUB(subModeKey);
  const [error, setError] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    startProject(nav, subMode, ANALYSIS.label).catch((e) => {
      toast.error(e?.response?.data?.detail || 'Could not start a new project');
      setError(true);
    });
  }, [nav, subMode]);

  return (
    <ThemedStudioShell
      slug={themeSlug}
      backTo="/studio/analysis"
      backLabel="Analysis Studio"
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

export function AnalysisConversationsPage() {
  return <AnalysisSubPage themeSlug="analyze" subModeKey="analyze" testId="analysis-conversations-page" />;
}
export function AnalysisImagesPage() {
  return <AnalysisSubPage themeSlug="vision" subModeKey="vision" testId="analysis-images-page" />;
}
export function AnalysisDocumentsPage() {
  return <AnalysisSubPage themeSlug="pdf" subModeKey="pdf" testId="analysis-documents-page" />;
}
