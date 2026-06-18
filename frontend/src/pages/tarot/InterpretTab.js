/**
 * InterpretTab — user types in the cards they pulled by hand and gets an AI reading.
 * On submit, creates a `tarot` conversation and navigates to /c/:id where the
 * user can chat back-and-forth and edit assistant messages.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import TarotCard from '@/components/TarotCard';
import { TarotAPI, ConvAPI } from '@/lib/api';

export default function InterpretTab({ learn, loading, voice }) {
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

  const allCardNames = useMemo(() => {
    if (!learn) return [];
    return [...learn.majors, ...learn.minors].map((c) => c.name);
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
              placeholder="E.g. What&apos;s underneath the tension between me and X?"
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
