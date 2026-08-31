import { Briefcase } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';

export default function CareerPathsPage() {
  return (
    <ThemedStudioShell slug="selfimprovement/career" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-career">
      <SelfImprovementReportCard
        icon={Briefcase}
        title="Career paths worth exploring"
        description="Directions that could genuinely fit you, grounded in your own strengths and patterns — plus one concrete first step for each."
        fetchFn={(force) => SelfImprovementAPI.career(force)}
        testId="si-career-report"
        loadingLabel="Mapping out directions worth exploring…"
      />
    </ThemedStudioShell>
  );
}
