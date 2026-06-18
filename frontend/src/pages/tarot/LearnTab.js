/**
 * LearnTab — first tab of TarotStudio.
 * Curriculum: suits, majors, spreads, and the eight-step how-to-read rhythm.
 */
import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Moon, Sparkles, Hand } from 'lucide-react';
import TarotCard from '@/components/TarotCard';

export default function LearnTab({ learn, loading }) {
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
          Spreads — traditional &amp; modern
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
        <CardDescription>The reader&apos;s eight-step rhythm.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {steps.map((s, i) => (
            <li key={s.title || `step-${i}`} className="text-sm" data-testid={`learn-howto-${i}`}>
              <div className="font-semibold leading-tight">{s.title}</div>
              <div className="text-muted-foreground leading-snug mt-0.5">{s.body}</div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
