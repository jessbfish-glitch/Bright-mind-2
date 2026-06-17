import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, Sparkles, ArrowLeft, BookOpen, Hand, Wand2, Star, PawPrint,
  Loader2, RefreshCw, ChevronRight, BrainCircuit, Volume2, Pause, MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { TarotAPI, ConvAPI, AstroAPI } from '@/lib/api';
import TarotCard from '@/components/TarotCard';
import { Markdown } from '@/components/Markdown';
import StudioCanvasChat from '@/components/StudioCanvasChat';

const VOICE_LABELS = {
  mystical: 'Mystical / Poetic',
  therapist: 'Therapist / Reflective',
  historian: 'Scholar / Historian',
};

export default function TarotStudio() {
  const nav = useNavigate();
  const { user } = useAuth();

  const [tab, setTab] = useState('learn');
  const [learn, setLearn] = useState(null);
  const [loadingLearn, setLoadingLearn] = useState(true);
  const [voice, setVoice] = useState('mystical');

  useEffect(() => {
    let alive = true;
    setLoadingLearn(true);
    TarotAPI.learn()
      .then(({ data }) => { if (alive) setLearn(data); })
      .catch(() => { if (alive) toast.error('Could not load tarot curriculum'); })
      .finally(() => { if (alive) setLoadingLearn(false); });
    return () => { alive = false; };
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
              <SelectItem value="mystical" data-testid="tarot-voice-mystical">{VOICE_LABELS.mystical}</SelectItem>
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
          Study the Rider–Waite–Smith deck, pull a spread, or enter the cards you've already drawn. Every reading uses the voice you pick — mystical, therapeutic, or scholarly — and lands in concrete actions you can use this week.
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
            <TabsTrigger value="learn" data-testid="tarot-tab-learn" className="gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> Learn
            </TabsTrigger>
            <TabsTrigger value="pull" data-testid="tarot-tab-pull" className="gap-1.5">
              <Wand2 className="h-3.5 w-3.5" /> Pull
            </TabsTrigger>
            <TabsTrigger value="interpret" data-testid="tarot-tab-interpret" className="gap-1.5">
              <Hand className="h-3.5 w-3.5" /> Interpret
            </TabsTrigger>
            <TabsTrigger value="chart" data-testid="tarot-tab-chart" className="gap-1.5">
              <Star className="h-3.5 w-3.5" /> Star Chart
            </TabsTrigger>
            <TabsTrigger value="quiz" data-testid="tarot-tab-quiz" className="gap-1.5">
              <PawPrint className="h-3.5 w-3.5" /> Spirit Quiz
            </TabsTrigger>
          </TabsList>

          <TabsContent value="learn" className="m-0">
            <LearnTab learn={learn} loading={loadingLearn} />
          </TabsContent>
          <TabsContent value="pull" className="m-0">
            <PullTab learn={learn} loading={loadingLearn} voice={voice} userId={user?.id} />
          </TabsContent>
          <TabsContent value="interpret" className="m-0">
            <InterpretTab learn={learn} loading={loadingLearn} voice={voice} userId={user?.id} />
          </TabsContent>
          <TabsContent value="chart" className="m-0">
            <StarChartTab />
          </TabsContent>
          <TabsContent value="quiz" className="m-0">
            <SpiritQuizTab />
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}

// ─── LEARN TAB ────────────────────────────────────────────────────────────
function LearnTab({ learn, loading }) {
  if (loading || !learn) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <SuitsBlock suits={learn.suits} minors={learn.minors} />
        <MajorsBlock majors={learn.majors} />
        <SpreadsBlock spreads={learn.spreads} />
      </div>
      <aside className="space-y-6">
        <HowToReadBlock steps={learn.how_to_read} />
      </aside>
    </div>
  );
}

function SuitsBlock({ suits, minors }) {
  return (
    <Card data-testid="learn-suits">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <span className="h-8 w-8 rounded-lg bm-gold-shimmer-bg text-black flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </span>
          The four suits
        </CardTitle>
        <CardDescription>Element, history, and what each suit usually means.</CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full">
          {suits.map((s) => {
            const suitMinors = minors.filter((m) => m.suit === s.id);
            return (
              <AccordionItem key={s.id} value={s.id} data-testid={`learn-suit-${s.id}`}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-3 text-left">
                    <span
                      className="h-9 w-9 rounded-lg text-white flex items-center justify-center shadow-sm font-display font-bold"
                      style={{ background: `hsl(var(--${s.icon_color}))` }}
                    >
                      {s.name[0]}
                    </span>
                    <div>
                      <div className="font-semibold text-base">{s.name}</div>
                      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{s.element} · {s.themes}</div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-4">
                  <div>
                    <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">History</h4>
                    <p className="text-sm leading-relaxed">{s.history}</p>
                  </div>
                  <div>
                    <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">General meaning</h4>
                    <p className="text-sm leading-relaxed">{s.general_meaning}</p>
                  </div>
                  <div>
                    <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">Court personalities</h4>
                    <p className="text-sm leading-relaxed">{s.court_personality}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-border p-2">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Thoth</div>
                      <div className="font-medium">{s.thoth_name}</div>
                    </div>
                    <div className="rounded-lg border border-border p-2">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Marseille</div>
                      <div className="font-medium">{s.marseille_name}</div>
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-2">All {suitMinors.length} cards in this suit</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                      {suitMinors.map((c) => (
                        <TarotCard key={c.id} card={c} size="sm" />
                      ))}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}

function MajorsBlock({ majors }) {
  const [expanded, setExpanded] = useState(null);
  const expandedCard = useMemo(
    () => majors.find((m) => m.id === expanded),
    [expanded, majors]
  );
  return (
    <Card data-testid="learn-majors">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <span className="h-8 w-8 rounded-lg bg-[hsl(var(--pop-red))] text-white flex items-center justify-center">
            <Moon className="h-4 w-4" />
          </span>
          The Major Arcana
        </CardTitle>
        <CardDescription>22 archetypal cards. Tap one to see meanings and tradition notes.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {majors.map((c) => (
            <TarotCard
              key={c.id}
              card={c}
              size="sm"
              onClick={() => setExpanded(c.id)}
            />
          ))}
        </div>
        {expandedCard && (
          <div className="mt-5 rounded-2xl border-2 border-[hsl(var(--gold))]/50 p-5 bg-gradient-to-br from-[hsl(var(--gold))]/8 to-transparent" data-testid={`learn-major-detail-${expandedCard.id}`}>
            <div className="flex flex-col md:flex-row gap-5">
              <div className="md:shrink-0 flex justify-center md:justify-start">
                <TarotCard card={expandedCard} size="md" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Major · {expandedCard.number}</div>
                <h3 className="font-display text-2xl font-semibold leading-tight">{expandedCard.name}</h3>
                {expandedCard.themes && (
                  <p className="text-sm text-muted-foreground mt-0.5">{expandedCard.themes}</p>
                )}
                <div className="grid sm:grid-cols-2 gap-3 mt-4">
                  <div className="rounded-xl border border-border p-3 bg-card">
                    <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))] mb-1">Upright</div>
                    <div className="text-sm">{expandedCard.upright.join(' · ')}</div>
                  </div>
                  <div className="rounded-xl border border-border p-3 bg-card">
                    <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--pop-red))] mb-1">Reversed</div>
                    <div className="text-sm">{expandedCard.reversed.join(' · ')}</div>
                  </div>
                </div>
                {(expandedCard.thoth_note || expandedCard.marseille_note) && (
                  <div className="mt-4 grid sm:grid-cols-2 gap-3 text-xs">
                    {expandedCard.thoth_note && (
                      <div className="rounded-lg border border-border p-2">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Thoth note</div>
                        <div>{expandedCard.thoth_note}</div>
                      </div>
                    )}
                    {expandedCard.marseille_note && (
                      <div className="rounded-lg border border-border p-2">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-0.5">Marseille note</div>
                        <div>{expandedCard.marseille_note}</div>
                      </div>
                    )}
                  </div>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setExpanded(null)}
                  className="mt-4 text-xs"
                  data-testid="learn-major-close"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SpreadsBlock({ spreads }) {
  return (
    <Card data-testid="learn-spreads">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <span className="h-8 w-8 rounded-lg bg-[hsl(var(--pop-red))] text-white flex items-center justify-center">
            <Hand className="h-4 w-4" />
          </span>
          Spreads — traditional & modern
        </CardTitle>
        <CardDescription>How readers lay the cards out, where the layout came from, and what it does best.</CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="w-full">
          {spreads.map((sp) => (
            <AccordionItem key={sp.id} value={sp.id} data-testid={`learn-spread-${sp.id}`}>
              <AccordionTrigger>
                <div className="flex items-center gap-3 text-left">
                  <Badge variant="outline" className="font-mono">{sp.count}</Badge>
                  <div>
                    <div className="font-semibold text-sm">{sp.name}</div>
                    <div className="text-[11px] text-muted-foreground">{sp.best_for}</div>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <p className="text-sm leading-relaxed mb-3">{sp.history}</p>
                <ol className="space-y-1.5">
                  {sp.positions.map((p) => (
                    <li key={p.index} className="flex items-start gap-2 text-sm">
                      <span className="shrink-0 mt-0.5 inline-flex items-center justify-center h-5 w-5 rounded-full bg-secondary text-[10px] font-bold">{p.index}</span>
                      <div>
                        <span className="font-semibold">{p.name}.</span>{' '}
                        <span className="text-muted-foreground">{p.meaning}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}

function HowToReadBlock({ steps }) {
  return (
    <Card className="sticky top-20" data-testid="learn-how-to-read">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <span className="h-7 w-7 rounded-lg bm-gold-shimmer-bg text-black flex items-center justify-center">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          How to read
        </CardTitle>
        <CardDescription>The reader's eight-step rhythm.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={i} className="text-sm" data-testid={`learn-howto-${i}`}>
              <div className="font-semibold leading-tight">{s.title}</div>
              <div className="text-muted-foreground leading-snug mt-0.5">{s.body}</div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

// ─── PULL TAB ─────────────────────────────────────────────────────────────
function PullTab({ learn, loading, voice }) {
  const nav = useNavigate();
  const [spreadId, setSpreadId] = useState('three_card');
  const [question, setQuestion] = useState('');
  const [allowReversed, setAllowReversed] = useState(true);
  const [drawn, setDrawn] = useState(null);
  const [drawing, setDrawing] = useState(false);
  const [reading, setReading] = useState(false);

  const spread = useMemo(
    () => learn?.spreads?.find((s) => s.id === spreadId),
    [learn, spreadId]
  );

  const doDraw = async () => {
    setDrawing(true);
    try {
      const { data } = await TarotAPI.draw(spreadId, allowReversed);
      setDrawn(data);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not draw cards');
    } finally {
      setDrawing(false);
    }
  };

  const doRead = async () => {
    if (!drawn) return;
    setReading(true);
    try {
      // create conversation
      const title = question.trim().slice(0, 60) || `${spread?.name || 'Tarot'} reading`;
      const { data: conv } = await ConvAPI.create(title, 'tarot');
      const { data: read } = await TarotAPI.read(conv.id, {
        spread_id: spreadId,
        drawn: drawn.cards,
        question: question.trim(),
        voice,
        model: 'gpt-5.1',
      });
      if (!read?.assistant?.id) throw new Error('No reading returned');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Reading failed');
      setReading(false);
    }
  };

  if (loading || !learn) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-1" data-testid="pull-form">
        <CardHeader>
          <CardTitle className="font-display text-xl">Set the question</CardTitle>
          <CardDescription>Pick a spread, ask an open question, draw.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Spread</label>
            <Select value={spreadId} onValueChange={(v) => { setSpreadId(v); setDrawn(null); }}>
              <SelectTrigger data-testid="pull-spread-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {learn.spreads.map((s) => (
                  <SelectItem key={s.id} value={s.id} data-testid={`pull-spread-option-${s.id}`}>
                    {s.name} ({s.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {spread && (
              <p className="mt-1.5 text-[11px] text-muted-foreground leading-snug">{spread.best_for}</p>
            )}
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Your question</label>
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="E.g. What does the next step in this project actually require of me?"
              rows={4}
              data-testid="pull-question-input"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">Open questions read better than yes/no.</p>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <div className="text-sm">
              <div className="font-medium">Allow reversed cards</div>
              <div className="text-[11px] text-muted-foreground">Adds nuance: blocked, internal, emerging shadow.</div>
            </div>
            <Switch
              checked={allowReversed}
              onCheckedChange={(v) => { setAllowReversed(v); setDrawn(null); }}
              data-testid="pull-allow-reversed"
            />
          </div>
          <Button
            onClick={doDraw}
            disabled={drawing}
            className="w-full bm-gold-shimmer-bg text-black gap-2 h-11"
            data-testid="pull-draw-button"
          >
            {drawing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {drawing ? 'Shuffling…' : drawn ? 'Draw again' : `Draw ${spread?.count || ''} cards`}
          </Button>
          {drawn && (
            <Button
              onClick={doRead}
              disabled={reading}
              className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11"
              data-testid="pull-read-button"
            >
              {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
              {reading ? 'Reading…' : `Interpret with ${VOICE_LABELS[voice]?.split(' / ')[0] || 'AI'}`}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2" data-testid="pull-preview">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="font-display text-xl">The pull</CardTitle>
            <CardDescription>
              {drawn ? `${drawn.spread.name} · ${drawn.cards.length} cards drawn` : 'Your draw will appear here.'}
            </CardDescription>
          </div>
          {drawn && (
            <Button
              variant="outline"
              size="sm"
              onClick={doDraw}
              disabled={drawing}
              className="gap-1.5"
              data-testid="pull-shuffle-again"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Shuffle
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!drawn && (
            <div className="rounded-2xl border-2 border-dashed border-border p-10 text-center text-muted-foreground">
              <Moon className="h-7 w-7 mx-auto mb-2" />
              <p className="text-sm">Pick a spread, set your question, then draw.</p>
            </div>
          )}
          {drawn && (
            <div className="flex flex-wrap gap-4 sm:gap-5 justify-center">
              {drawn.cards.map((c) => (
                <TarotCard
                  key={`${c.position}-${c.card_id}`}
                  card={{
                    id: c.card_id, name: c.name, image_url: c.image_url,
                    suit: c.suit, arcana: c.arcana, number: c.number,
                    upright: c.upright_keywords, reversed: c.reversed_keywords,
                  }}
                  reversed={c.reversed}
                  position={c.position_name}
                  size="md"
                  testid={`pull-card-${c.position}`}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── INTERPRET TAB ────────────────────────────────────────────────────────
function InterpretTab({ learn, loading, voice }) {
  const nav = useNavigate();
  const [spreadId, setSpreadId] = useState('three_card');
  const [question, setQuestion] = useState('');
  const [cards, setCards] = useState([]); // [{ name, reversed }]
  const [reading, setReading] = useState(false);

  const spread = useMemo(
    () => learn?.spreads?.find((s) => s.id === spreadId),
    [learn, spreadId]
  );

  // Resize cards array when spread changes
  useEffect(() => {
    if (!spread) return;
    setCards((prev) => {
      const next = Array.from({ length: spread.count }, (_, i) =>
        prev[i] || { name: '', reversed: false }
      );
      return next;
    });
  }, [spread]);

  // Build search list (all card names)
  const allCardNames = useMemo(() => {
    if (!learn) return [];
    const list = [...learn.majors, ...learn.minors].map((c) => c.name);
    return list;
  }, [learn]);

  const allCardsLookup = useMemo(() => {
    if (!learn) return {};
    const lookup = {};
    [...learn.majors, ...learn.minors].forEach((c) => {
      lookup[c.name.toLowerCase()] = c;
    });
    return lookup;
  }, [learn]);

  const setCardField = (idx, patch) => {
    setCards((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const allFilled = cards.length > 0 && cards.every((c) => {
    const t = (c.name || '').trim().toLowerCase();
    return t && allCardsLookup[t];
  });

  const doRead = async () => {
    if (!allFilled) return;
    setReading(true);
    try {
      const title = question.trim().slice(0, 60) || `${spread?.name || 'Tarot'} interpretation`;
      const { data: conv } = await ConvAPI.create(title, 'tarot');
      const { data: read } = await TarotAPI.read(conv.id, {
        spread_id: spreadId,
        cards: cards.map((c) => ({ name: c.name.trim(), reversed: !!c.reversed })),
        question: question.trim(),
        voice,
        model: 'gpt-5.1',
      });
      if (!read?.assistant?.id) throw new Error('No reading returned');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Reading failed');
      setReading(false);
    }
  };

  if (loading || !learn) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-1" data-testid="interpret-form">
        <CardHeader>
          <CardTitle className="font-display text-xl">The cards I drew</CardTitle>
          <CardDescription>Type each card name from your real pull. Mark reversed if it landed upside-down.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Spread</label>
            <Select value={spreadId} onValueChange={setSpreadId}>
              <SelectTrigger data-testid="interpret-spread-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {learn.spreads.map((s) => (
                  <SelectItem key={s.id} value={s.id} data-testid={`interpret-spread-option-${s.id}`}>
                    {s.name} ({s.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Your question</label>
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="E.g. What's underneath the tension between me and X?"
              rows={3}
              data-testid="interpret-question-input"
            />
          </div>
          <Button
            onClick={doRead}
            disabled={!allFilled || reading}
            className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11"
            data-testid="interpret-read-button"
          >
            {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
            {reading ? 'Reading…' : 'Read these cards'}
          </Button>
          {!allFilled && cards.length > 0 && (
            <p className="text-[11px] text-muted-foreground">
              Fill in every position with a valid card name to read.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2" data-testid="interpret-positions">
        <CardHeader>
          <CardTitle className="font-display text-xl">{spread?.name}</CardTitle>
          <CardDescription>One card per position. Start typing — the deck completes you.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-[60vh]">
            <ol className="space-y-3 pr-4">
              {spread?.positions.map((p, idx) => {
                const entry = cards[idx] || { name: '', reversed: false };
                const matched = allCardsLookup[(entry.name || '').trim().toLowerCase()];
                return (
                  <li
                    key={p.index}
                    className="rounded-xl border border-border p-3 flex flex-col sm:flex-row gap-3 items-stretch"
                    data-testid={`interpret-position-${p.index}`}
                  >
                    <div className="sm:w-40 shrink-0">
                      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Position {p.index}</div>
                      <div className="font-semibold leading-tight">{p.name}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{p.meaning}</div>
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <Input
                        list={`tarot-card-list-${idx}`}
                        value={entry.name}
                        onChange={(e) => setCardField(idx, { name: e.target.value })}
                        placeholder="e.g. The Fool, Ace of Cups, Knight of Swords…"
                        data-testid={`interpret-card-input-${p.index}`}
                      />
                      <datalist id={`tarot-card-list-${idx}`}>
                        {allCardNames.map((n) => <option key={n} value={n} />)}
                      </datalist>
                      <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                        <Switch
                          checked={!!entry.reversed}
                          onCheckedChange={(v) => setCardField(idx, { reversed: v })}
                          data-testid={`interpret-reversed-${p.index}`}
                        />
                        <span className="text-muted-foreground">Reversed (upside-down)</span>
                      </label>
                    </div>
                    {matched && (
                      <div className="sm:w-24 shrink-0 flex justify-center sm:justify-end">
                        <TarotCard
                          card={matched}
                          reversed={entry.reversed}
                          size="sm"
                          testid={`interpret-preview-${p.index}`}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── STAR CHART TAB ───────────────────────────────────────────────────────
function StarChartTab() {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('12:00');
  const [city, setCity] = useState('');
  const [chart, setChart] = useState(null);
  const [busy, setBusy] = useState(false);

  // Deep AI interpretation state
  const [interpretation, setInterpretation] = useState('');
  const [interpreting, setInterpreting] = useState(false);

  // Load saved chart + interpretation from profile
  useEffect(() => {
    AstroAPI.profile().then(({ data }) => {
      if (data?.natal_chart) setChart(data.natal_chart);
      if (data?.chart_interpretation) setInterpretation(data.chart_interpretation);
    }).catch(() => {});
  }, []);

  const submit = async () => {
    if (!date || !time || !city.trim()) {
      toast.error('Need birth date, time, and city');
      return;
    }
    setBusy(true);
    try {
      const { data } = await AstroAPI.chart({ birth_date: date, birth_time: time, city: city.trim() });
      setChart(data);
      setInterpretation(''); // clear old interpretation when chart changes
      toast.success('Chart computed & saved to your profile');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not compute chart');
    } finally {
      setBusy(false);
    }
  };

  const generateInterpretation = async () => {
    setInterpreting(true);
    try {
      const { data } = await AstroAPI.interpretChart();
      setInterpretation(data.interpretation || '');
      toast.success('Your deep chart reading is ready');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not generate interpretation');
    } finally {
      setInterpreting(false);
    }
  };

  return (
    <div className="space-y-6">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-1" data-testid="chart-form">
        <CardHeader>
          <CardTitle className="font-display text-xl">Birth data</CardTitle>
          <CardDescription>The more precise the birth time, the more accurate your Ascendant and houses.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Birth date</label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="chart-date-input" />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Birth time (local)</label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} data-testid="chart-time-input" />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Birth city</label>
            <Input
              placeholder="e.g. Nashville, TN or Paris, France"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              data-testid="chart-city-input"
            />
          </div>
          <Button onClick={submit} disabled={busy} className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11" data-testid="chart-submit">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
            {busy ? 'Computing…' : chart ? 'Recompute' : 'Compute my chart'}
          </Button>
          <p className="text-[11px] text-muted-foreground leading-snug">
            Powered by Swiss Ephemeris — the same astronomical engine professional astrologers use. Chart is saved to your profile so the AI can reference it in tarot readings, journal prompts, and story work.
          </p>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2" data-testid="chart-result">
        <CardHeader>
          <CardTitle className="font-display text-xl">Your chart</CardTitle>
          <CardDescription>
            {chart ? `${chart.birth?.place || ''} · ${chart.birth?.date} ${chart.birth?.time} (${chart.birth?.tz})` : 'Fill in your birth data to compute.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!chart && (
            <div className="rounded-2xl border-2 border-dashed border-border p-10 text-center text-muted-foreground">
              <Star className="h-7 w-7 mx-auto mb-2" />
              <p className="text-sm">Your natal chart will appear here.</p>
            </div>
          )}
          {chart && (
            <div className="space-y-4" data-testid="chart-rendered">
              {/* Big three */}
              <div className="grid grid-cols-3 gap-2">
                <ChartBigStat label="Sun"    sign={chart.sun_sign}    color="gold-bright" />
                <ChartBigStat label="Moon"   sign={chart.moon_sign}   color="pop-teal"   />
                <ChartBigStat label="Rising" sign={chart.rising_sign} color="pop-red"    />
              </div>
              {/* Planets table */}
              <div>
                <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Planets & points</h4>
                <div className="rounded-xl border border-border divide-y divide-border text-sm">
                  {chart.planets.map((p) => (
                    <div key={p.name} className="flex items-center justify-between px-3 py-1.5" data-testid={`chart-planet-${p.name.replace(/\s/g, '-').toLowerCase()}`}>
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground">
                        {p.sign} {p.degree}°{p.house ? ` · H${p.house}` : ''}{p.retrograde ? ' Rx' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Houses */}
              <div>
                <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Houses (Placidus)</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
                  {chart.houses.map((h) => (
                    <div key={h.house} className="rounded-md border border-border px-2 py-1 flex justify-between" data-testid={`chart-house-${h.house}`}>
                      <span className="font-medium">H{h.house}</span>
                      <span className="text-muted-foreground">{h.sign}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Aspects */}
              <div>
                <h4 className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">Major aspects ({chart.aspects.length})</h4>
                <div className="flex flex-wrap gap-1.5">
                  {chart.aspects.slice(0, 30).map((a, i) => (
                    <Badge key={i} variant="outline" className="text-[10px]">
                      {a.a} {a.type} {a.b} · {a.orb}°
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>

    {/* Deep AI interpretation + chat refinement canvas */}
    {chart && (
      <div className="space-y-3">
        <Card data-testid="chart-interpretation-card" className="border-dashed">
          <CardHeader className="py-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <CardTitle className="font-display text-lg flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-[hsl(var(--gold-bright))]" />
                  Deep AI interpretation
                </CardTitle>
                <CardDescription className="text-xs">
                  A reflective, in-depth rundown of your unique placements — symbolic, not predictive. Generated from your exact chart.
                </CardDescription>
              </div>
              <Button
                onClick={generateInterpretation}
                disabled={interpreting}
                className="bg-[hsl(var(--gold-bright))] text-black hover:bg-[hsl(var(--gold-bright))]/90 gap-2 h-9"
                data-testid="chart-interpret-button"
              >
                {interpreting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {interpreting ? 'Reading your sky…' : interpretation ? 'Regenerate' : 'Generate deep interpretation'}
              </Button>
            </div>
          </CardHeader>
        </Card>

        {interpretation || interpreting ? (
          interpreting && !interpretation ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                <Loader2 className="h-7 w-7 mx-auto mb-2 animate-spin text-[hsl(var(--gold-bright))]" />
                <p className="text-sm">Reading your sky — synthesizing placements, aspects, and house themes…</p>
              </CardContent>
            </Card>
          ) : (
            <StudioCanvasChat
              kind="star_chart"
              title="Your natal chart rundown"
              canvas={interpretation}
              onCanvasChange={setInterpretation}
              storageKey="star_chart"
              emptyHint='Click "Generate deep interpretation" above to begin.'
              accentVar="gold-bright"
              testId="chart-canvas-chat"
            />
          )
        ) : (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground" data-testid="chart-interpretation-empty">
              <BrainCircuit className="h-7 w-7 mx-auto mb-2" />
              <p className="text-sm">Click "Generate deep interpretation" for a personalized rundown of your Sun, Moon, Rising, planets, houses, and aspects.</p>
              <p className="text-[11px] mt-2">Takes 30–90 seconds. Saved to your profile. After generation, you can edit it or chat to refine.</p>
            </CardContent>
          </Card>
        )}
      </div>
    )}
    </div>
  );
}

function ChartBigStat({ label, sign, color }) {
  return (
    <div className="rounded-xl border-2 border-border p-3 text-center" style={{ borderColor: `hsl(var(--${color}))` }}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className="font-display text-2xl font-bold mt-0.5" style={{ color: `hsl(var(--${color}))` }}>{sign || '—'}</div>
    </div>
  );
}

// ─── SPIRIT QUIZ TAB ──────────────────────────────────────────────────────
function SpiritQuizTab() {
  const [questions, setQuestions] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  // Deep AI profile interpretation
  const [interpretation, setInterpretation] = useState('');
  const [interpreting, setInterpreting] = useState(false);

  useEffect(() => {
    AstroAPI.quizGet().then(({ data }) => setQuestions(data.questions)).catch(() => toast.error('Could not load quiz'));
    AstroAPI.profile().then(({ data }) => {
      if (data?.spirit_profile) setResult(data.spirit_profile);
      if (data?.profile_interpretation) setInterpretation(data.profile_interpretation);
    }).catch(() => {});
  }, []);

  const pickAnswer = async (ai) => {
    const next = [...answers, ai];
    setAnswers(next);
    if (next.length < questions.length) {
      setIdx(idx + 1);
    } else {
      // Submit
      setBusy(true);
      try {
        const { data } = await AstroAPI.quizSubmit(next);
        setResult(data);
        setInterpretation(''); // clear stale interpretation when retaking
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
                  <div key={i} className="rounded-lg border border-border p-2.5" data-testid={`quiz-supporting-${i}`}>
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

      {/* Deep AI spirit profile interpretation + chat refinement */}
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
            <p className="text-sm">Click "Generate deep rundown" for a personalized synthesis of how your type, archetypes, and totem actually show up in your life.</p>
            <p className="text-[11px] mt-2">Takes 30–90 seconds. Saved to your profile. After generation, you can edit it or chat to refine.</p>
          </CardContent>
        </Card>
      )}
      </div>
    );
  }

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
        <CardDescription>Pick the one that's most you — gut answer, not the "correct" one.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {q.a.map((opt, i) => (
          <button
            key={i}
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

