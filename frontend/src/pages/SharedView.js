import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { SharedAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageBubble } from '@/components/MessageBubble';
import { tagColor } from '@/components/TagsEditor';

export default function SharedView() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    SharedAPI.get(token)
      .then(({ data }) => { if (!cancel) setData(data); })
      .catch((e) => { if (!cancel) setError(e?.response?.data?.detail || 'Link not found'); })
      .finally(() => { if (!cancel) setLoading(false); });
    return () => { cancel = true; };
  }, [token]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl flex items-center justify-center ring-1 ring-black/10 bg-white/95 overflow-hidden">
              <img loading="lazy" decoding="async" src="/logo-icon.png" alt="" className="h-7 w-7 object-contain" data-testid="shared-view-logo" />
            </div>
            <div>
              <div className="font-display text-base font-semibold leading-tight">BrightMind</div>
              <div className="text-[10px] text-muted-foreground tracking-[0.14em] uppercase">Shared · read-only</div>
            </div>
          </Link>
          <Link to="/auth">
            <Button variant="outline" className="rounded-xl gap-1 h-9">
              Try BrightMind <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {loading && (
          <div className="text-center py-20 text-muted-foreground">Loading…</div>
        )}
        {!loading && error && (
          <Card className="p-8 text-center rounded-2xl">
            <Lock className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
            <div className="font-display text-xl font-semibold mb-1">This link is dead</div>
            <div className="text-sm text-muted-foreground">{error}</div>
            <Link to="/" className="inline-block mt-4">
              <Button className="rounded-xl">Go to BrightMind</Button>
            </Link>
          </Card>
        )}
        {!loading && data && (
          <>
            <Card className="p-5 rounded-2xl border-border">
              <h1 className="font-display text-2xl font-semibold leading-tight">
                {data.conversation?.title || 'Untitled conversation'}
              </h1>
              <div className="text-sm text-muted-foreground mt-1">
                Shared by <span className="font-medium text-foreground">{data.author?.name || 'Anonymous'}</span>
              </div>
              {data.conversation?.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {data.conversation.tags.map((t) => (
                    <Badge key={t} variant="outline" className={`rounded-full px-2 py-0.5 text-[11px] ${tagColor(t)}`}>{t}</Badge>
                  ))}
                </div>
              )}
            </Card>
            <div className="space-y-5">
              {data.messages.map((m) => (
                <MessageBubble key={m.id} msg={m} />
              ))}
            </div>
          </>
        )}
      </main>
      <footer className="max-w-3xl mx-auto px-4 py-10 text-center text-xs text-muted-foreground">
        Made with <Link to="/" className="font-medium text-foreground hover:underline">BrightMind</Link> — calm AI for busy minds.
      </footer>
    </div>
  );
}
