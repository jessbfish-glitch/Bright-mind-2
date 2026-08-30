import { Flag } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';

export default function RedFlagsPage() {
  return (
    <ThemedStudioShell slug="selfimprovement/redflags" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-redflags">
      <SelfImprovementReportCard
        icon={Flag}
        title="My red flags"
        description="An honest, compassionate read on patterns worth your attention — a mirror, not a verdict."
        fetchFn={(force) => SelfImprovementAPI.redFlags(force)}
        testId="si-redflags-report"
      />
    </ThemedStudioShell>
  );
}
