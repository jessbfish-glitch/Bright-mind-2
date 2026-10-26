import { useState } from 'react';
import { Compass } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';
import { SavedPlanTools } from '@/components/SavedPlanTools';
import { SubjectChat } from '@/components/SubjectChat';

export default function OverviewPage() {
  const [reportContent, setReportContent] = useState('');

  return (
    <ThemedStudioShell slug="selfimprovement/overview" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-overview">
      <SelfImprovementReportCard
        icon={Compass}
        title="Your overall perspective"
        description="Communication style, self-awareness, self-esteem, and where to grow — based on everything you've shared across BrightMind."
        fetchFn={(force) => SelfImprovementAPI.overview(force)}
        testId="si-overview-report"
        onReport={(report) => setReportContent(report?.content || '')}
        footerExtra={(
          <SavedPlanTools
            content={reportContent}
            source="si_overview"
            label="Save this overview"
            titlePrefix="Overview"
            testId="si-overview-save"
          />
        )}
      />
      {reportContent && (
        <SubjectChat
          subjectType="selfimprovement_report"
          subjectLabel="your overall perspective"
          subjectContext={reportContent}
          storageKey="si-overview"
          testId="si-overview-subject-chat"
        />
      )}
    </ThemedStudioShell>
  );
}
