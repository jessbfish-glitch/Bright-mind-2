/**
 * SpiritQuizTab — 25-question quiz that computes an MBTI type + primary &
 * supporting archetypes + animal guide.  After completion, the user can
 * generate a deep AI interpretation and refine it through chat.
 */
import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, RefreshCw, PawPrint, Sparkles, BrainCircuit } from 'lucide-react';
import { toast } from 'sonner';
import { AstroAPI } from '@/lib/api';
import StudioCanvasChat from '@/components/StudioCanvasChat';

export default function SpiritQuizTab() {
  const [questions, setQuestions] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const [interpretation, setInterpretation] = useState('');
  const [interpreting, setInterpreting] = useState(false);

  // Mount-only fetch: load quiz questions + any saved profile/result.
  // AstroAPI is stable; toast is stable; setState refs are stable.
  useEffect(() => {
    AstroAPI.quizGet().then(({ data }) => setQuestions(data.questions)).catch(() => toast.error('Could not load quiz'));
    AstroAPI.profile().then(({ data }) => {
      if (data?.spirit_profile) setResult(data.spirit_profile);
      if (data?.profile_interpretation) setInterpretation(data.profile_interpretation);
    }).catch(() => {
      // user has no profile yet; that's fine
    });
    // (CRA's react-hooks/exhaustive-deps correctly does not flag this.)
  }, []);

  const pickAnswer = async (ai) => {
    const next = [...answers, ai];
    setAnswers(next);
    if (next.length < questions.length) {
      setIdx(idx + 1);
    } else {
      setBusy(true);
      try {
        const { data } = await AstroAPI.quizSubmit(next);
        setResult(data);
        setInterpretation('');
        toast.success('Saved to your profile');
      } catch (e) {
        toast.error('Could not score quiz');
      } finally {
        setBusy(false);
      }
    }
  };

  const restart = () => { setIdx(0); setAnswers([]); setResult(null); setInterpretation(''); };

  const generateInterpretation = async () => {
    setInterpreting(true);
    try {
      const { data } = await AstroAPI.interpretProfile();
      setInterpretation(data.interpretation || '');
      toast.success('Your deep spirit reading is ready');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not generate interpretation');
    } finally {
      setInterpreting(false);
    }
  };

  if (!questions) return <Skeleton className="h-96 w-full" />;

  if (result) {
    return (
      <div className="space-y-6">
        <Card data-testid="quiz-result">
          <CardHeader>
            <CardTitle className="font-display text-2xl flex items-center gap-2">
              <PawPrint className="h-5 w-5 text-[hsl(var(--pop-red))]" /> Your spirit profile
            </CardTitle>
            <CardDescription>Based on your quiz answers + MBTI-inspired scoring.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border-2 border-[hsl(var(--gold))]/50 p-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">MBTI</div>
                <div className="font-display text-3xl font-bold bm-gold-text mt-1" data-testid="quiz-mbti">{result.mbti}</div>
                <div className="text-sm font-semibold mt-1">{result.mbti_meta?.name}</div>
                {result.mbti_meta?.flag === 'rarest' && (
                  <Badge variant="outline" className="mt-1 text-[9px] border-[hsl(var(--gold))] text-[hsl(var(--gold-bright))]">RAREST · ~1.5% of people</Badge>
                )}
                <p className="text-[11px] text-muted-foreground mt-2 leading-snug">{result.mbti_meta?.desc}</p>
              </div>
              <div className="rounded-xl border-2 border-[hsl(var(--pop-red))]/50 p-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Primary archetype</div>
                <div className="font-display text-2xl font-bold text-[hsl(var(--pop-red))] mt-1" data-testid="quiz-archetype">{result.primary_archetype.name}</div>
                <p className="text-[11px] text-muted-foreground mt-2 leading-snug">{result.primary_archetype.meaning}</p>
              </div>
              <div className="rounded-xl border-2 border-[hsl(var(--pop-teal))]/50 p-4 text-center">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Animal guide</div>
                <div className="font-display text-2xl font-bold text-[hsl(var(--pop-teal))] mt-1" data-testid="quiz-animal">{result.animal_guide.name}</div>
                <p className="text-[11px] text-muted-foreground mt-2 leading-snug">{result.animal_guide.meaning}</p>
              </div>
            </div>
            {result.supporting_archetypes?.length > 0 && (
              <div>
                <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Supporting archetypes</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {result.supporting_archetypes.map((a, i) => (
                    <div key={a.name || `arch-${i}`} className="rounded-lg border border-border p-2.5" data-testid={`quiz-supporting-${i}`}>
                      <div className="font-semibold text-sm">{a.name}</div>
                      <div className="text-[11px] text-muted-foreground leading-snug">{a.meaning}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <Button onClick={restart} variant="outline" className="gap-1.5" data-testid="quiz-restart">
              <RefreshCw className="h-3.5 w-3.5" /> Take it again
            </Button>
          </CardContent>
        </Card>

        <Card data-testid="quiz-interpretation-card" className="border-dashed">
          <CardHeader className="py-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-[hsl(var(--gold-bright))]" />
                  Deep AI rundown
                </CardTitle>
                <CardDescription className="text-xs">
                  A reflective, in-depth synthesis of your MBTI cognitive stack, archetypes, and animal guide — symbolic, not predictive.
                </CardDescription>
              </div>
              <Button
                onClick={generateInterpretation}
                disabled={interpreting}
                className="bg-[hsl(var(--gold-bright))] text-black hover:bg-[hsl(var(--gold-bright))]/90 gap-2 h-9"
                data-testid="quiz-interpret-button"
              >
                {interpreting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {interpreting ? 'Reading your spirit…' : interpretation ? 'Regenerate' : 'Generate deep rundown'}
              </Button>
            </div>
          </CardHeader>
        </Card>

        {interpretation || interpreting ? (
          interpreting && !interpretation ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                <Loader2 className="h-7 w-7 mx-auto mb-2 animate-spin text-[hsl(var(--gold-bright))]" />
                <p className="text-sm">Reading your spirit — weaving MBTI cognition with archetypal patterns…</p>
              </CardContent>
            </Card>
          ) : (
            <StudioCanvasChat
              kind="spirit_quiz"
              title="Your spirit-profile rundown"
              canvas={interpretation}
              onCanvasChange={setInterpretation}
              storageKey="spirit_quiz"
              emptyHint='Click "Generate deep rundown" above to begin.'
              accentVar="gold-bright"
              testId="quiz-canvas-chat"
            />
          )
        ) : (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground" data-testid="quiz-interpretation-empty">
              <BrainCircuit className="h-7 w-7 mx-auto mb-2" />
              <p className="text-sm">Click &quot;Generate deep rundown&quot; for a personalized synthesis of how your type, archetypes, and totem actually show up in your life.</p>
              <p className="text-[11px] mt-2">Takes 30–90 seconds. Saved to your profile. After generation, you can edit it or chat to refine.</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // Active quiz question
  const q = questions[idx];
  const progress = Math.round(((idx) / questions.length) * 100);

  return (
    <Card data-testid="quiz-active">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <Badge variant="outline" data-testid="quiz-progress">Question {idx + 1} of {questions.length}</Badge>
          <span className="text-[11px] text-muted-foreground">{progress}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-[hsl(var(--pop-red))]" style={{ width: `${progress}%` }} />
        </div>
        <CardTitle className="font-display text-xl mt-3" data-testid="quiz-question-text">{q.q}</CardTitle>
        <CardDescription>Pick the one that&apos;s most you — gut answer, not the &quot;correct&quot; one.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {q.a.map((opt, i) => (
          <button
            key={`q${idx}-${opt.t || i}`}
            onClick={() => pickAnswer(i)}
            disabled={busy}
            data-testid={`quiz-answer-${i}`}
            className="w-full text-left rounded-xl border-2 border-border hover:border-[hsl(var(--pop-red))] hover:bg-[hsl(var(--pop-red))]/5 px-4 py-3 text-sm leading-snug transition-colors disabled:opacity-50"
          >
            {opt.t}
          </button>
        ))}
        {busy && (
          <div className="text-center pt-3 text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 animate-spin inline mr-1" /> Scoring your soul…
          </div>
        )}
      </CardContent>
    </Card>
  );
}
