import { Target } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';

export default function DontSugarcoatPage() {
  return (
    <ThemedStudioShell slug="selfimprovement/no-sugarcoat" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-no-sugarcoat">
      <SelfImprovementReportCard
        icon={Target}
        title="Don't sugarcoat it"
        description="The plain, unflattering truth about what's not working — and exactly what to do about it. No cushioning."
        fetchFn={(force) => SelfImprovementAPI.noSugarcoat(force)}
        testId="si-no-sugarcoat-report"
        loadingLabel="Reading everything you've shared, plainly…"
      />
    </ThemedStudioShell>
  );
}
