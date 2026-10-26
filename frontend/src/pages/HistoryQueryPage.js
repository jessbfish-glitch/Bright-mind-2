/**
 * HistoryQueryPage — "Ask about your history" (Interactive Query System).
 *
 * A conversational search surface: the user asks in plain language, and
 * optionally narrows WHAT to search (everything / a specific person / a
 * theme) and HOW to see it (time-ordered feed / grouped by theme). Each
 * query returns a short grounded written answer plus the real source
 * snippets it was built from (messages, remembered facts, patterns,
 * goals) — never invented, always traceable back to something the user
 * actually said or the AI actually noticed.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { HistoryQueryAPI, ContactsAPI } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft, Search, SendHorizontal, Loader2, Clock, LayoutGrid,
  MessageSquare, Brain, Target as GoalIcon, Sparkles, User as UserIcon,
} from 'lucide-react';

const TYPE_META = {
  message: { label: 'said', icon: MessageSquare },
  fact: { label: 'remembered', icon: Brain },
  pattern: { label: 'pattern', icon: Sparkles },
  goal: { label: 'goal', icon: GoalIcon },
};

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function SnippetCard({ item, idx }) {
  const meta = TYPE_META[item.type] || { label: item.type, icon: MessageSquare };
  const Icon = meta.icon;
  return (
    <Card className="p-3 flex flex-col gap-1.5" data-testid={`history-snippet-${idx}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Icon className="h-3 w-3" />
          <span className="capitalize">{meta.label}</span>
          {item.mode && <Badge variant="secondary" className="text-[10px]">{item.mode}</Badge>}
          {item.related_person && <Badge variant="secondary" className="text-[10px]">re: {item.related_person}</Badge>}
        </div>
        <span className="text-[11px] text-muted-foreground shrink-0">{formatDate(item.date)}</span>
      </div>
      <p className="text-sm" data-testid={`history-snippet-text-${idx}`}>{item.text}</p>
      {item.type === 'message' && item.conversation_id && (
        <Link
          to={`/c/${item.conversation_id}`}
          className="text-xs text-primary hover:underline self-start mt-0.5"
          data-testid={`history-snippet-link-${idx}`}
        >
          View conversation →
        </Link>
      )}
    </Card>
  );
}

export default function HistoryQueryPage() {
  const [input, setInput] = useState('');
  const [scope, setScope] = useState('all');
  const [person, setPerson] = useState('');
  const [theme, setTheme] = useState('');
  const [presentation, setPresentation] = useState('auto');
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [thread, setThread] = useState([]); // session-only list of {query, response}
  const bottomRef = useRef(null);

  useEffect(() => {
    ContactsAPI.list().then(({ data }) => setContacts(data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [thread, loading]);

  const submit = async () => {
    const query = input.trim();
    if (!query && !(scope === 'person' && person) && !(scope === 'theme' && theme.trim())) {
      toast.error('Ask a question, or pick a person/theme to look up');
      return;
    }
    setLoading(true);
    const askedAt = Date.now();
    try {
      const { data } = await HistoryQueryAPI.ask(query, {
        scope,
        person: scope === 'person' ? person : null,
        theme: scope === 'theme' ? theme.trim() : null,
        presentation: presentation === 'auto' ? null : presentation,
      });
      setThread((prev) => [...prev, { id: askedAt, query: query || (person || theme), response: data }]);
      setInput('');
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Could not search your history right now');
    } finally {
      setLoading(false);
    }
  };

  const renderResults = (response) => {
    if (!response) return null;
    if (response.presentation === 'thematic' && response.grouped) {
      const groupKeys = Object.keys(response.grouped);
      if (groupKeys.length === 0) return null;
      return (
        <div className="space-y-4 mt-3">
          {groupKeys.map((key) => (
            <div key={key}>
              <h4 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{key}</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {response.grouped[key].map((item, i) => (
                  <SnippetCard key={i} item={item} idx={`${key}-${i}`} />
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (!response.results || response.results.length === 0) return null;
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
        {response.results.map((item, i) => (
          <SnippetCard key={i} item={item} idx={i} />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground bm-hero-glow">
      <div className="max-w-4xl mx-auto px-5 py-8" data-testid="history-query-page">
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-6" data-testid="history-back-link">
          <ArrowLeft className="h-3 w-3" /> Back to studios
        </Link>

        <div className="flex items-center gap-2 mb-1">
          <Search className="h-5 w-5 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
          <span className="text-xs tracking-[0.18em] uppercase text-muted-foreground">Settings</span>
        </div>
        <h1 className="font-display text-3xl font-semibold mb-1">Ask about your history</h1>
        <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
          Ask in plain language — "What have I said about work stress?", "Every time I mentioned Jenna" —
          and get a grounded answer plus the real snippets it came from. Narrow it to a person or theme,
          and choose how it's shown.
        </p>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Select value={scope} onValueChange={(v) => setScope(v)}>
            <SelectTrigger className="w-[180px] h-9 text-sm" data-testid="history-scope-select">
              <SelectValue placeholder="What to search" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All conversations</SelectItem>
              <SelectItem value="person">A specific person</SelectItem>
              <SelectItem value="theme">A theme / topic</SelectItem>
            </SelectContent>
          </Select>

          {scope === 'person' && (
            <Select value={person} onValueChange={(v) => setPerson(v)}>
              <SelectTrigger className="w-[180px] h-9 text-sm" data-testid="history-person-select">
                <SelectValue placeholder="Choose a person" />
              </SelectTrigger>
              <SelectContent>
                {contacts.length === 0 && <SelectItem value="__none" disabled>No people saved yet</SelectItem>}
                {contacts.map((c) => (
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {scope === 'theme' && (
            <Input
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="e.g. money, work stress, the move..."
              className="w-[220px] h-9 text-sm"
              data-testid="history-theme-input"
            />
          )}

          <Select value={presentation} onValueChange={(v) => setPresentation(v)}>
            <SelectTrigger className="w-[160px] h-9 text-sm" data-testid="history-presentation-select">
              <SelectValue placeholder="How to show it" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto</SelectItem>
              <SelectItem value="chronological">
                <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Chronological</span>
              </SelectItem>
              <SelectItem value="thematic">
                <span className="inline-flex items-center gap-1.5"><LayoutGrid className="h-3.5 w-3.5" /> Thematic</span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Thread of past queries this session */}
        <div className="space-y-6 mb-4" data-testid="history-thread">
          {thread.length === 0 && !loading && (
            <Card className="p-8 text-center" data-testid="history-empty-state">
              <UserIcon className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">Ask your first question above</p>
              <p className="text-xs text-muted-foreground mt-1">
                Try something like "what have I said about my goals recently?"
              </p>
            </Card>
          )}
          {thread.map((turn) => (
            <div key={turn.id} className="space-y-2" data-testid={`history-turn-${turn.id}`}>
              <div className="flex justify-end">
                <div className="bg-secondary text-secondary-foreground rounded-2xl px-4 py-2 text-sm max-w-[80%]" data-testid={`history-turn-query-${turn.id}`}>
                  {turn.query}
                </div>
              </div>
              <Card className="p-4" data-testid={`history-turn-answer-${turn.id}`}>
                <p className="text-sm leading-relaxed">{turn.response.answer}</p>
                {turn.response.total_count > 0 && (
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {turn.response.total_count} source{turn.response.total_count === 1 ? '' : 's'} found
                  </p>
                )}
                {renderResults(turn.response)}
              </Card>
            </div>
          ))}
          {loading && (
            <div className="space-y-2" data-testid="history-loading">
              <div className="flex justify-end">
                <Skeleton className="h-8 w-40 rounded-2xl" />
              </div>
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div className="sticky bottom-4 flex items-center gap-2 bg-card border rounded-2xl p-2 shadow-lg">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder="Ask about your history..."
            className="border-0 shadow-none focus-visible:ring-0 h-10"
            data-testid="history-query-input"
          />
          <Button
            onClick={submit} disabled={loading}
            size="icon" className="h-10 w-10 shrink-0 rounded-xl"
            data-testid="history-query-submit"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
