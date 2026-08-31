/**
 * TimelinePage — "Growth Timeline". Shows every past Overall Perspective
 * snapshot in chronological order so the user can see how their Snapshot
 * has shifted as they keep journaling and chatting.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TrendingUp, Loader2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { Markdown } from '@/components/Markdown';
import { SelfImprovementAPI } from '@/lib/api';

/** Pull the text of a single "## Heading" section out of a markdown report. */
function extractSection(content, heading) {
  if (!content) return '';
  const lines = content.split('\n');
  const startIdx = lines.findIndex((l) => l.trim().toLowerCase() === `## ${heading}`.toLowerCase());
  if (startIdx === -1) return '';
  const rest = lines.slice(startIdx + 1);
  const endIdx = rest.findIndex((l) => l.trim().startsWith('## '));
  const section = endIdx === -1 ? rest : rest.slice(0, endIdx);
  return section.join('\n').trim();
}

function TimelineEntry({ entry, index, total }) {
  const [expanded, setExpanded] = useState(false);
  const snapshot = extractSection(entry.content, 'Snapshot') || entry.content.slice(0, 240);
  const isLatest = index === total - 1;

  return (
    <div className="relative pl-8" data-testid={`si-timeline-entry-${entry.id}`}>
      <div
        className="absolute left-0 top-1.5 h-3 w-3 rounded-full ring-2"
        style={{ background: 'var(--studio-accent)', boxShadow: '0 0 0 3px var(--studio-surface, transparent)' }}
        aria-hidden
      />
      {index < total - 1 && (
        <div className="absolute left-[5px] top-5 bottom-[-1.5rem] w-px" style={{ background: 'var(--studio-border, currentColor)', opacity: 0.3 }} aria-hidden />
      )}
      <div className="pb-6">
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <span className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--studio-accent)' }}>
            {new Date(entry.generated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          {isLatest && (
            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded-full" style={{ background: 'var(--studio-accent2, var(--studio-accent))', color: '#0d1220' }}>
              Latest
            </span>
          )}
        </div>
        <Markdown content={snapshot} />
        {entry.content.length > snapshot.length && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs mt-2 flex items-center gap-1 hover:opacity-80"
            style={{ color: 'var(--studio-accent)' }}
            data-testid={`si-timeline-expand-${entry.id}`}
          >
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {expanded ? 'Show less' : 'Read the full report from this day'}
          </button>
        )}
        {expanded && (
          <div className="mt-3 pt-3 border-t border-border/50">
            <Markdown content={entry.content} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function TimelinePage() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    SelfImprovementAPI.timeline()
      .then(({ data }) => setEntries(data.items || []))
      .catch((e) => {
        console.error('Could not load growth timeline:', e);
        toast.error('Could not load your growth timeline — try again.');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <ThemedStudioShell slug="selfimprovement/timeline" backTo="/studio/selfimprovement" backLabel="Self Improvement" testId="si-timeline">
      <Card className="mt-4 magical-card" data-testid="si-timeline-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-xl">
            <TrendingUp className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
            Growth Timeline
          </CardTitle>
          <CardDescription>
            Every time you generate your Overall Perspective, we save a snapshot here — so you can see how it shifts over time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="py-10 text-center text-muted-foreground" data-testid="si-timeline-loading">
              <Loader2 className="h-6 w-6 mx-auto mb-2 animate-spin" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm">Loading your timeline…</p>
            </div>
          )}

          {!loading && entries.length === 0 && (
            <div className="py-10 text-center text-muted-foreground" data-testid="si-timeline-empty">
              <Sparkles className="h-7 w-7 mx-auto mb-2" style={{ color: 'var(--studio-accent)' }} />
              <p className="text-sm">No snapshots yet — generate your Overall Perspective to start your timeline.</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => nav('/studio/selfimprovement/overview')}
                data-testid="si-timeline-goto-overview"
              >
                Go to Overall Perspective
              </Button>
            </div>
          )}

          {!loading && entries.length === 1 && (
            <div className="mb-4 text-sm text-muted-foreground" data-testid="si-timeline-single-note">
              This is your starting point. Come back after your next update on Overall Perspective to see how far you've come.
            </div>
          )}

          {!loading && entries.length > 0 && (
            <div data-testid="si-timeline-list">
              {entries.map((entry, i) => (
                <TimelineEntry key={entry.id} entry={entry} index={i} total={entries.length} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
