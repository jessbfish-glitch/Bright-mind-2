import { useState } from 'react';
import { Briefcase } from 'lucide-react';
import { toast } from 'sonner';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Checkbox } from '@/components/ui/checkbox';
import { SelfImprovementAPI } from '@/lib/api';
import { SelfImprovementReportCard } from './SelfImprovementReportCard';
import { SavedPlanTools } from '@/components/SavedPlanTools';
import { SubjectChat } from '@/components/SubjectChat';

function CareerChecklist({ items, onToggle }) {
  if (!items || items.length === 0) return null;
  const doneCount = items.filter((i) => i.done).length;
  return (
    <div className="mt-4 rounded-xl border border-border p-4 bg-card/50" data-testid="si-career-checklist">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold">Track your progress</h3>
        <span className="text-xs text-muted-foreground" data-testid="si-career-checklist-progress">{doneCount} of {items.length} done</span>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => (
          <label key={item.id} className="flex items-start gap-2.5 text-sm cursor-pointer" data-testid={`si-career-checklist-item-${item.id}`}>
            <Checkbox
              checked={!!item.done}
              onCheckedChange={(v) => onToggle(item.id, !!v)}
              className="mt-0.5"
              data-testid={`si-career-checklist-checkbox-${item.id}`}
            />
            <span className={item.done ? 'line-through text-muted-foreground' : ''}>{item.text}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default function CareerPathsPage() {
  const [reportContent, setReportContent] = useState('');
  const [checklist, setChecklist] = useState([]);

  const toggleItem = async (itemId, done) => {
    setChecklist((prev) => prev.map((i) => (i.id === itemId ? { ...i, done } : i)));
    try {
      await SelfImprovementAPI.careerItemUpdate(itemId, done);
    } catch {
      toast.error('Could not save that — try again');
      setChecklist((prev) => prev.map((i) => (i.id === itemId ? { ...i, done: !done } : i)));
    }
  };

  return (
    <ThemedStudioShell slug="selfimprovement/career" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-career">
      <SelfImprovementReportCard
        icon={Briefcase}
        title="Career paths worth exploring"
        description="Directions that could genuinely fit you, grounded in your own strengths and patterns — plus one concrete first step for each."
        fetchFn={(force) => SelfImprovementAPI.career(force)}
        testId="si-career-report"
        loadingLabel="Mapping out directions worth exploring…"
        onReport={(report) => { setReportContent(report?.content || ''); setChecklist(report?.checklist || []); }}
        footerExtra={(
          <>
            <CareerChecklist items={checklist} onToggle={toggleItem} />
            <SavedPlanTools
              content={reportContent}
              source="si_career"
              label="Save these paths"
              titlePrefix="Career paths"
              testId="si-career-save"
            />
          </>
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
