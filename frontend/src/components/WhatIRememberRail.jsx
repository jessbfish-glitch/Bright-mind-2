/**
 * WhatIRememberRail — the unified "memory" side panel shown from every
 * studio (mounted inside a Sheet by ThemedStudioShell / TopBar). Pulls from
 * the EXISTING endpoints via `useRemembered` — no backend changes.
 *
 * Visual, structured summary (cards/badges), not a chat thread — consistent
 * with the product's move away from chat-box UI for saved/structured data.
 * Each section degrades independently so one failing endpoint never blanks
 * the whole rail. Also surfaces "drift" — items past their freshness window
 * — so stale beliefs don't quietly keep steering new answers.
 */
import { Link } from 'react-router-dom';
import {
  BrainCircuit, Brain, CalendarCheck, Target, Users, ArrowRight,
  Sparkles, TrendingUp, AlertTriangle, RefreshCw, Clock,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useRemembered, agoLabel } from '@/lib/useRemembered';

function Section({ icon: Icon, title, to, count, staleCount, children, testId }) {
  return (
    <div className="space-y-2" data-testid={testId}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Icon className="h-3.5 w-3.5" style={{ color: 'hsl(var(--rail-accent))' }} />
          {title}
          {typeof count === 'number' && (
            <Badge variant="outline" className="text-[10px] h-4 px-1.5">{count}</Badge>
          )}
          {staleCount > 0 && (
            <Badge className="text-[10px] h-4 px-1.5 border-0" style={{ background: 'hsl(var(--pop-red) / 0.15)', color: 'hsl(var(--pop-red))' }}>
              {staleCount} to check
            </Badge>
          )}
        </div>
        <Link
          to={to}
          className="text-[11px] inline-flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
          data-testid={`${testId}-view-all`}
        >
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      {children}
    </div>
  );
}

function EmptyLine({ children }) {
  return <p className="text-xs text-muted-foreground italic py-1">{children}</p>;
}

function StaleTag({ fresh }) {
  if (!fresh || fresh.state !== 'stale') return null;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] mt-1 px-1.5 py-0.5 rounded-full" style={{ background: 'hsl(var(--pop-red) / 0.12)', color: 'hsl(var(--pop-red))' }}>
      <Clock className="h-2.5 w-2.5" /> possibly out of date · {agoLabel(fresh)}
    </span>
  );
}

export function WhatIRememberRail({ onNavigate }) {
  const {
    facts, patterns, checkins, goals, people, errors, loading, refresh, drift, freshnessFor,
  } = useRemembered();

  const openCheckins = checkins.filter((c) => c.status === 'open').slice(0, 3);
  const livePatterns = patterns.filter((p) => p.status !== 'archived').slice(0, 3);
  const activeGoals = goals.filter((g) => g.status === 'active').slice(0, 3);
  const topPeople = people.slice(0, 6);

  const staleFacts = facts.filter((f) => freshnessFor('fact', f).state === 'stale').length;
  const stalePatterns = livePatterns.filter((p) => freshnessFor('pattern', p).state === 'stale').length;
  const staleCheckins = openCheckins.filter((c) => freshnessFor('checkin', c).state === 'stale').length;
  const stalePeople = topPeople.filter((p) => p.fresh?.state === 'stale').length;

  const showDriftBanner = drift.ratio !== null && drift.ratio >= 0.3;

  return (
    <div className="flex flex-col h-full" data-testid="what-i-remember-rail">
      <div className="px-1 pb-4 flex items-start justify-between gap-2">
        <p className="text-xs text-muted-foreground leading-snug">
          Everything the AI has learned about you, in one place — grouped, not a chat.
        </p>
        <Button
          variant="ghost" size="icon" className="h-7 w-7 shrink-0"
          onClick={() => refresh()} aria-label="Refresh memory" title="Refresh"
          data-testid="remember-rail-refresh"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto bm-scroll space-y-6 pr-1">
        {loading && !facts.length && !patterns.length && !checkins.length && !goals.length ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
          </div>
        ) : (
          <>
            {showDriftBanner && (
              <div
                className="rounded-xl px-3 py-2.5 text-xs leading-snug"
                style={{ background: 'hsl(var(--pop-red) / 0.08)', border: '1px solid hsl(var(--pop-red) / 0.3)' }}
                data-testid="remember-rail-drift-banner"
              >
                <p className="font-medium mb-0.5">This might have drifted.</p>
                <p className="text-muted-foreground">
                  {drift.stale} of {drift.dated} dated {drift.dated === 1 ? 'entry is' : 'entries are'} past their
                  review window — check the flagged items below before relying on them.
                </p>
              </div>
            )}

            <Section icon={BrainCircuit} title="Memory" to="/memory?tab=facts" count={facts.length} staleCount={staleFacts} testId="remember-rail-facts">
              {errors.facts ? (
                <EmptyLine>Couldn't load — try refresh.</EmptyLine>
              ) : facts.length === 0 ? (
                <EmptyLine>Nothing remembered yet — just start chatting.</EmptyLine>
              ) : (
                <div className="space-y-1.5">
                  {facts.slice(0, 3).map((f) => (
                    <div key={f.id} className="text-xs rounded-lg bg-secondary/60 px-2.5 py-1.5" data-testid={`remember-rail-fact-${f.id}`}>
                      <p className="line-clamp-2">{f.content}</p>
                      <StaleTag fresh={freshnessFor('fact', f)} />
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section icon={Brain} title="Patterns" to="/memory?tab=patterns" count={patterns.length} staleCount={stalePatterns} testId="remember-rail-patterns">
              {errors.patterns ? (
                <EmptyLine>Couldn't load — try refresh.</EmptyLine>
              ) : livePatterns.length === 0 ? (
                <EmptyLine>Nothing noticed yet.</EmptyLine>
              ) : (
                <div className="space-y-1.5">
                  {livePatterns.map((p) => (
                    <div key={p.id} className="text-xs rounded-lg bg-secondary/60 px-2.5 py-1.5 flex items-start gap-1.5" data-testid={`remember-rail-pattern-${p.id}`}>
                      {p.status === 'improving'
                        ? <TrendingUp className="h-3 w-3 mt-0.5 shrink-0" style={{ color: 'hsl(var(--pop-teal))' }} />
                        : <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0 text-muted-foreground" />}
                      <div className="min-w-0">
                        <p className="line-clamp-2">{p.content}</p>
                        <StaleTag fresh={freshnessFor('pattern', p)} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section icon={CalendarCheck} title="Check-ins" to="/memory?tab=checkins" count={openCheckins.length} staleCount={staleCheckins} testId="remember-rail-checkins">
              {errors.checkins ? (
                <EmptyLine>Couldn't load — try refresh.</EmptyLine>
              ) : openCheckins.length === 0 ? (
                <EmptyLine>Nothing open right now.</EmptyLine>
              ) : (
                <div className="space-y-1.5">
                  {openCheckins.map((c) => (
                    <div key={c.id} className="text-xs rounded-lg bg-secondary/60 px-2.5 py-1.5" data-testid={`remember-rail-checkin-${c.id}`}>
                      <p className="line-clamp-2">{c.content}</p>
                      <StaleTag fresh={freshnessFor('checkin', c)} />
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section icon={Target} title="Goals" to="/memory?tab=goals" count={activeGoals.length} staleCount={0} testId="remember-rail-goals">
              {errors.goals ? (
                <EmptyLine>Couldn't load — try refresh.</EmptyLine>
              ) : activeGoals.length === 0 ? (
                <EmptyLine>No goals tracked yet.</EmptyLine>
              ) : (
                <div className="space-y-1.5">
                  {activeGoals.map((g) => (
                    <div key={g.id} className="text-xs rounded-lg bg-secondary/60 px-2.5 py-1.5 line-clamp-2" data-testid={`remember-rail-goal-${g.id}`}>
                      {g.title}
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section icon={Users} title="People" to="/people" count={people.length} staleCount={stalePeople} testId="remember-rail-people">
              {errors.contacts && errors.gtky ? (
                <EmptyLine>Couldn't load — try refresh.</EmptyLine>
              ) : topPeople.length === 0 ? (
                <EmptyLine>No one added yet.</EmptyLine>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {topPeople.map((p) => (
                    <Badge
                      key={p.id}
                      variant={p.hasProfile ? 'default' : 'secondary'}
                      className="text-[11px] font-normal gap-1"
                      style={p.hasProfile ? { background: 'hsl(var(--pop-teal) / 0.15)', color: 'hsl(var(--pop-teal))', border: '1px solid hsl(var(--pop-teal) / 0.35)' } : undefined}
                      data-testid={`remember-rail-person-${p.id}`}
                      title={p.gist || p.relationship || undefined}
                    >
                      {p.name}
                      {p.fresh?.state === 'stale' && <Clock className="h-2.5 w-2.5" style={{ color: 'hsl(var(--pop-red))' }} />}
                    </Badge>
                  ))}
                </div>
              )}
            </Section>
          </>
        )}
      </div>

      <div className="pt-4 mt-2 border-t border-border flex flex-col gap-2">
        <Button asChild size="sm" className="gap-1.5 w-full" data-testid="remember-rail-open-memory">
          <Link to="/memory" onClick={onNavigate}>
            <Sparkles className="h-3.5 w-3.5" /> Open full memory manager
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="gap-1.5 w-full" data-testid="remember-rail-open-people">
          <Link to="/people" onClick={onNavigate}>
            <Users className="h-3.5 w-3.5" /> Manage people
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default WhatIRememberRail;
