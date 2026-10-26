import { useState } from 'react';
import { Briefcase } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';
import { SavedPlanTools } from '@/components/SavedPlanTools';
import { SubjectChat } from '@/components/SubjectChat';

export default function CareerPathsPage() {
  const [reportContent, setReportContent] = useState('');

  return (
    <ThemedStudioShell slug="selfimprovement/career" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-career">
      <SelfImprovementReportCard
        icon={Briefcase}
        title="Career paths worth exploring"
        description="Directions that could genuinely fit you, grounded in your own strengths and patterns — plus one concrete first step for each."
        fetchFn={(force) => SelfImprovementAPI.career(force)}
        testId="si-career-report"
        loadingLabel="Mapping out directions worth exploring…"
        onReport={(report) => setReportContent(report?.content || '')}
        footerExtra={(
          <SavedPlanTools
            content={reportContent}
            source="si_career"
            label="Save these paths"
            titlePrefix="Career paths"
            testId="si-career-save"
          />
        )}
      />
      {reportContent && (
        <SubjectChat
          subjectType="selfimprovement_report"
          subjectLabel="my career paths"
          subjectContext={reportContent}
          storageKey="si-career"
          testId="si-career-subject-chat"
        />
      )}
    </ThemedStudioShell>
  );
}
