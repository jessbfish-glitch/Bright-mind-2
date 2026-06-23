/**
 * TarotStudio — thin shell that mounts five tabs.
 *   See pages/tarot/*Tab.js for each tab's implementation.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, ArrowLeft, BookOpen, Hand, Wand2, Star, PawPrint } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { TarotAPI } from '@/lib/api';

import LearnTab       from '@/pages/tarot/LearnTab';
import PullTab        from '@/pages/tarot/PullTab';
import InterpretTab   from '@/pages/tarot/InterpretTab';
import StarChartTab   from '@/pages/tarot/StarChartTab';
import SpiritQuizTab  from '@/pages/tarot/SpiritQuizTab';
import { VOICE_LABELS } from '@/pages/tarot/voices';

export default function TarotStudio() {
  const nav = useNavigate();
  const { user } = useAuth();

  const [tab, setTab] = useState('learn');
  const [learn, setLearn] = useState(null);
  const [loadingLearn, setLoadingLearn] = useState(true);
  const [voice, setVoice] = useState('mystical');

  // Mount-only: fetch the static tarot curriculum.  `alive` flag protects
  // against state-after-unmount when the user navigates away during the
  // fetch.  All referenced symbols (TarotAPI, toast, setState refs) are stable.
  useEffect(() => {
    let alive = true;
    setLoadingLearn(true);
    TarotAPI.learn()
      .then(({ data }) => { if (alive) setLearn(data); })
      .catch(() => { if (alive) toast.error('Could not load tarot curriculum'); })
      .finally(() => { if (alive) setLoadingLearn(false); });
    return () => { alive = false; };
    // (CRA's react-hooks/exhaustive-deps correctly does not flag this — all
    // referenced symbols are stable module imports or setState refs.)
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top bar */}
      <header className="h-14 border-b border-border bg-card/80 backdrop-blur sticky top-0 z-30 flex items-center px-4 sm:px-6 gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => nav('/')}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
          data-testid="tarot-back-button"
        >
          <ArrowLeft className="h-4 w-4" />
          Studios
        </Button>
        <div className="flex items-center gap-2 ml-2">
          <span className="h-8 w-8 rounded-lg bg-[hsl(var(--pop-red))] text-white flex items-center justify-center shadow-md ring-1 ring-black/10">
            <Moon className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Tarot Studio</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Learn · Pull · Interpret
            </div>
          </div>
        </div>
        <div className="ml-auto hidden sm:flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Voice</span>
          <Select value={voice} onValueChange={setVoice}>
            <SelectTrigger className="h-9 w-[200px]" data-testid="tarot-voice-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mystical"  data-testid="tarot-voice-mystical">{VOICE_LABELS.mystical}</SelectItem>
              <SelectItem value="therapist" data-testid="tarot-voice-therapist">{VOICE_LABELS.therapist}</SelectItem>
              <SelectItem value="historian" data-testid="tarot-voice-historian">{VOICE_LABELS.historian}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border-2 border-[hsl(var(--pop-red))]/50 text-[11px] text-[hsl(var(--pop-red))] mb-4 tracking-[0.18em] uppercase font-medium">
          <Moon className="h-3 w-3" />
          <span>Tarot Studio</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.05] mb-2">
          Read the cards <span className="bm-gold-text italic">with intention</span>.
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
          Study the Rider–Waite–Smith deck, pull a spread, or enter the cards you&apos;ve already drawn. Every reading uses the voice you pick — mystical, therapeutic, or scholarly — and lands in concrete actions you can use this week.
        </p>
        <div className="sm:hidden mt-3 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Voice</span>
          <Select value={voice} onValueChange={setVoice}>
            <SelectTrigger className="h-9 flex-1" data-testid="tarot-voice-select-mobile">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mystical">{VOICE_LABELS.mystical}</SelectItem>
              <SelectItem value="therapist">{VOICE_LABELS.therapist}</SelectItem>
              <SelectItem value="historian">{VOICE_LABELS.historian}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      {/* Tabs */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pb-16">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid grid-cols-5 w-full max-w-3xl mb-6" data-testid="tarot-tabs">
            <TabsTrigger value="learn"     data-testid="tarot-tab-learn"     className="gap-1.5"><BookOpen className="h-3.5 w-3.5" /> Learn</TabsTrigger>
            <TabsTrigger value="pull"      data-testid="tarot-tab-pull"      className="gap-1.5"><Wand2 className="h-3.5 w-3.5" /> Pull</TabsTrigger>
            <TabsTrigger value="interpret" data-testid="tarot-tab-interpret" className="gap-1.5"><Hand className="h-3.5 w-3.5" /> Interpret</TabsTrigger>
            <TabsTrigger value="chart"     data-testid="tarot-tab-chart"     className="gap-1.5"><Star className="h-3.5 w-3.5" /> Star Chart</TabsTrigger>
            <TabsTrigger value="quiz"      data-testid="tarot-tab-quiz"      className="gap-1.5"><PawPrint className="h-3.5 w-3.5" /> Spirit Quiz</TabsTrigger>
          </TabsList>

          <TabsContent value="learn"     className="m-0"><LearnTab     learn={learn} loading={loadingLearn} /></TabsContent>
          <TabsContent value="pull"      className="m-0"><PullTab      learn={learn} loading={loadingLearn} voice={voice} userId={user?.id} /></TabsContent>
          <TabsContent value="interpret" className="m-0"><InterpretTab learn={learn} loading={loadingLearn} voice={voice} userId={user?.id} /></TabsContent>
          <TabsContent value="chart"     className="m-0"><StarChartTab /></TabsContent>
          <TabsContent value="quiz"      className="m-0"><SpiritQuizTab /></TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
