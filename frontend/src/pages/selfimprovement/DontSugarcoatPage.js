import { useState, useCallback } from 'react';
import { Target, AlertTriangle } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';
import { SavedPlanTools } from '@/components/SavedPlanTools';
import { SubjectChat } from '@/components/SubjectChat';

// Pulls just the "## What you actually need to do" section out of the full
// generated markdown so it can be saved/shared on its own, separate from the
// (overwritten-on-regenerate) full report.
function extractSection(markdown, headingMatch) {
  if (!markdown) return '';
  const lines = markdown.split('\n');
  let capturing = false;
  const out = [];
  for (const line of lines) {
    const isH2 = /^##\s+/.test(line);
    if (isH2) {
      if (capturing) break;
      if (line.toLowerCase().includes(headingMatch.toLowerCase())) { capturing = true; }
      continue;
    }
    if (capturing) out.push(line);
  }
  return out.join('\n').trim();
}

function ContentNoticeBanner() {
  return (
    <Alert className="mt-4 border-none" style={{ background: 'var(--studio-surface2, rgba(255,255,255,0.04))', borderColor: 'var(--studio-border)' }} data-testid="no-sugarcoat-notice">
      <AlertTriangle className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
      <AlertTitle style={{ color: 'var(--studio-text)' }}>Blunt by design</AlertTitle>
      <AlertDescription style={{ color: 'var(--studio-muted)' }}>
        This room skips the cushioning on purpose — it names patterns plainly so you can actually act on them.
        It is <strong>not</strong> a crisis resource. If you're in danger or thinking about harming yourself,
        please stop and reach out for real help right now — call or text{' '}
        <a href="tel:988" className="underline font-semibold" data-testid="no-sugarcoat-crisis-tel" style={{ color: 'inherit' }}>988</a>{' '}
        (US) or your local emergency line.
      </AlertDescription>
    </Alert>
  );
}

export default function DontSugarcoatPage() {
  const [reportContent, setReportContent] = useState('');

  const actionSection = useCallback(() => extractSection(reportContent, 'what you actually need to do'), [reportContent]);
  const actionText = actionSection();

  return (
    <ThemedStudioShell slug="selfimprovement/no-sugarcoat" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-no-sugarcoat">
      <SelfImprovementReportCard
        icon={Target}
        title="Don't sugarcoat it"
        description="The plain, unflattering truth about what's not working — and exactly what to do about it. No cushioning."
        fetchFn={(force) => SelfImprovementAPI.noSugarcoat(force)}
        testId="si-no-sugarcoat-report"
        loadingLabel="Reading everything you've shared, plainly…"
        headerExtra={<ContentNoticeBanner />}
        onReport={(report) => setReportContent(report?.content || '')}
        footerExtra={(
          <SavedPlanTools
            content={actionText || reportContent}
            source="no_sugarcoat"
            label="Save this plan"
            titlePrefix="Action plan"
            helpText={'Save just the "what you actually need to do" list so you can check back on it later, even after you regenerate the full read.'}
            testId="no-sugarcoat-action-plan"
          />
        )}
      />
      {reportContent && (
        <SubjectChat
          subjectType="selfimprovement_report"
          subjectLabel="the plain truth about what's not working"
          subjectContext={reportContent}
          storageKey="si-no-sugarcoat"
          testId="si-no-sugarcoat-subject-chat"
        />
      )}
    </ThemedStudioShell>
  );
}
