/**
 * MemoryManagerPage — unified "/memory" destination with tabs for the four
 * memory surfaces that used to be separate, hidden routes:
 *   Memory Facts · Patterns · Check-ins · Goals
 * Each tab embeds the EXISTING page component (same data-fetch/CRUD logic,
 * same endpoints) via its `embedded` prop — no backend changes, no logic
 * duplication. Selected tab is reflected in the URL (`?tab=`) so deep links
 * like `/memory?tab=patterns` work (used by the old `/patterns` redirect
 * and by the "What I Remember" rail's "View all" links).
 */
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BrainCircuit, Brain, CalendarCheck, Target } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import MemoryPage from '@/pages/MemoryPage';
import PatternsPage from '@/pages/PatternsPage';
import CheckInsPage from '@/pages/CheckInsPage';
import GoalsPage from '@/pages/GoalsPage';

const TABS = [
  { key: 'facts', label: 'Memory', icon: BrainCircuit },
  { key: 'patterns', label: 'Patterns', icon: Brain },
  { key: 'checkins', label: 'Check-ins', icon: CalendarCheck },
  { key: 'goals', label: 'Goals', icon: Target },
];

export default function MemoryManagerPage() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'facts';

  const setTab = (next) => {
    setParams(next === 'facts' ? {} : { tab: next }, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground bm-hero-glow">
      <div className="max-w-3xl mx-auto px-5 py-8" data-testid="memory-manager-page">
        <Link
          to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6"
          data-testid="memory-manager-back-link"
        >
          <ArrowLeft className="h-3 w-3" /> Back to studios
        </Link>

        <div className="flex items-center gap-2 mb-1">
          <BrainCircuit className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
          <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Settings</span>
        </div>
        <h1 className="font-display text-3xl font-semibold mb-1">Your Memory</h1>
        <p className="text-sm text-muted-foreground mb-6 max-w-lg">
          Everything the AI has learned about you across every studio — grouped so it's easy to review,
          correct, or remove. Updates automatically as you talk; you're always in control.
        </p>

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="flex-wrap h-auto" data-testid="memory-manager-tabs">
            {TABS.map((t) => (
              <TabsTrigger key={t.key} value={t.key} className="gap-1.5" data-testid={`memory-manager-tab-${t.key}`}>
                <t.icon className="h-3.5 w-3.5" /> {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="facts" className="mt-5">
            <MemoryPage embedded />
          </TabsContent>
          <TabsContent value="patterns" className="mt-5">
            <PatternsPage embedded />
          </TabsContent>
          <TabsContent value="checkins" className="mt-5">
            <CheckInsPage embedded />
          </TabsContent>
          <TabsContent value="goals" className="mt-5">
            <GoalsPage embedded />
          </TabsContent>
        </Tabs>

        <p className="mt-8 text-[11px] text-muted-foreground">
          Looking for People or Getting to Know You?{' '}
          <button
            type="button"
            onClick={() => nav('/people')}
            className="underline underline-offset-2 hover:text-foreground"
            data-testid="memory-manager-people-link"
          >
            They moved to People
          </button>.
        </p>
      </div>
    </div>
  );
}
