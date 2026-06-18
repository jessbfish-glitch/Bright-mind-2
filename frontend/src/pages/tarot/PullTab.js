/**
 * PullTab — draw a shuffled spread and get an AI reading.
 * On submit, creates a `tarot` conversation and navigates to /c/:id where the
 * user can chat back-and-forth and edit assistant messages.
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Wand2, ChevronRight, RefreshCw, Moon } from 'lucide-react';
import { toast } from 'sonner';
import TarotCard from '@/components/TarotCard';
import { TarotAPI, ConvAPI } from '@/lib/api';
import { VOICE_LABELS } from './voices';

export default function PullTab({ learn, loading, voice }) {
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

  // Memoize the transformed cards so TarotCard's `card` prop reference is stable
  // across re-renders (and only changes when a new draw arrives).
  const drawnCardsForRender = useMemo(() => {
    if (!drawn?.cards) return [];
    return drawn.cards.map((c) => ({
      key: `${c.position}-${c.card_id}`,
      card: {
        id: c.card_id, name: c.name, image_url: c.image_url,
        suit: c.suit, arcana: c.arcana, number: c.number,
        upright: c.upright_keywords, reversed: c.reversed_keywords,
      },
      reversed: c.reversed,
      position: c.position_name,
      testid: `pull-card-${c.position}`,
    }));
  }, [drawn]);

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
              {drawnCardsForRender.map((row) => (
                <TarotCard
                  key={row.key}
                  card={row.card}
                  reversed={row.reversed}
                  position={row.position}
                  size="md"
                  testid={row.testid}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
