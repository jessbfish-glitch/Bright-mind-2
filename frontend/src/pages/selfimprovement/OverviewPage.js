import { Compass } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';

export default function OverviewPage() {
  return (
    <ThemedStudioShell slug="selfimprovement/overview" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-overview">
      <SelfImprovementReportCard
        icon={Compass}
        title="Your overall perspective"
        description="Communication style, self-awareness, self-esteem, and where to grow — based on everything you've shared across BrightMind."
        fetchFn={(force) => SelfImprovementAPI.overview(force)}
        testId="si-overview-report"
      />
    </ThemedStudioShell>
  );
}
