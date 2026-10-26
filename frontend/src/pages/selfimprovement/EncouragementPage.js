import { Sunrise } from 'lucide-react';
import { useState } from 'react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';
import { SubjectChat } from '@/components/SubjectChat';

export default function EncouragementPage() {
  const [reportContent, setReportContent] = useState('');

  return (
    <ThemedStudioShell slug="selfimprovement/encouragement" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-encouragement">
      <SelfImprovementReportCard
        icon={Sunrise}
        title="Today's encouragement"
        description="A short, honest message and one thing to sit with today. Refreshes automatically once a day."
        fetchFn={(force) => (force ? SelfImprovementAPI.dailyRefresh() : SelfImprovementAPI.daily())}
        testId="si-encouragement-report"
        regenerateLabel="New message"
        loadingLabel="Writing today's message…"
        onReport={(report) => setReportContent(report?.content || '')}
      />
      {reportContent && (
        <SubjectChat
          subjectType="selfimprovement_report"
          subjectLabel="today's encouragement"
          subjectContext={reportContent}
          storageKey="si-encouragement"
          testId="si-encouragement-subject-chat"
        />
      )}
    </ThemedStudioShell>
  );
}
