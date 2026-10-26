import { useState } from 'react';
import { Flag } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';
import { SavedPlanTools } from '@/components/SavedPlanTools';
import { SubjectChat } from '@/components/SubjectChat';

export default function RedFlagsPage() {
  const [reportContent, setReportContent] = useState('');

  return (
    <ThemedStudioShell slug="selfimprovement/redflags" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-redflags">
      <SelfImprovementReportCard
        icon={Flag}
        title="My red flags"
        description="An honest, compassionate read on patterns worth your attention — a mirror, not a verdict."
        fetchFn={(force) => SelfImprovementAPI.redFlags(force)}
        testId="si-redflags-report"
        onReport={(report) => setReportContent(report?.content || '')}
        footerExtra={(
          <SavedPlanTools
            content={reportContent}
            source="si_redflags"
            label="Save these red flags"
            titlePrefix="Red flags"
            testId="si-redflags-save"
          />
        )}
      />
      {reportContent && (
        <SubjectChat
          subjectType="selfimprovement_report"
          subjectLabel="my red flags"
          subjectContext={reportContent}
          storageKey="si-redflags"
          testId="si-redflags-subject-chat"
        />
      )}
    </ThemedStudioShell>
  );
}
