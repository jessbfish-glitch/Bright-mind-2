/**
 * QuickShareButton — one-shot "Share" action for standalone studio
 * content (Star Chart, Spirit Quiz, Self Improvement reports, Better Me
 * guides) that isn't backed by a saved conversation.
 *
 * Unlike ShareDialog (which toggles a conversation's link on/off),
 * clicking this immediately mints a public link via /api/snapshots and
 * shows it in a small popover — simplest possible flow for single-shot
 * exports.
 *
 * Props:
 *   - title:   display title for the shared page
 *   - content: markdown string to share (required, non-empty)
 *   - source:  optional tag, e.g. 'star_chart' | 'spirit_quiz' | 'si_overview'
 *   - testId:  optional data-testid root
 */
import { useState } from 'react';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link2, Copy, Check, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SnapshotAPI } from '@/lib/api';

export function QuickShareButton({ title, content, source, testId = 'quick-share' }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const hasContent = (content || '').trim().length > 0;

  const generate = async () => {
    if (!hasContent) { toast.error('Generate something first, then share it'); return; }
    setBusy(true);
    try {
      const { data } = await SnapshotAPI.create(title || 'Untitled', content, source);
      const link = `${window.location.origin}/note/${data.share_token}`;
      setUrl(link);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not create a share link');
    } finally {
      setBusy(false);
    }
  };

  const [copying, setCopying] = useState(false);

  // navigator.clipboard.writeText() can reject silently in a handful of
  // real-world cases (document not focused, Clipboard-Write permission
  // blocked, insecure context, older browsers) — when that happens we fall
  // back to a hidden textarea + execCommand('copy') instead of giving up.
  const legacyCopy = (text) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    document.body.removeChild(ta);
    return ok;
  };

  const copy = async () => {
    if (copying) return;
    setCopying(true);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (!legacyCopy(url)) {
        throw new Error('clipboard API unavailable and execCommand fallback failed');
      }
      setCopied(true);
      toast.success('Link copied');
      setTimeout(() => setCopied(false), 1400);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('QuickShareButton copy failed:', e);
      if (!legacyCopy(url)) {
        toast.error('Could not copy');
      } else {
        setCopied(true);
        toast.success('Link copied');
        setTimeout(() => setCopied(false), 1400);
      }
    } finally {
      setCopying(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={(v) => { setOpen(v); if (v && !url) generate(); }}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={!hasContent}
          className="h-8 gap-1.5"
          data-testid={`${testId}-button`}
          title={hasContent ? 'Get a public read-only link' : 'Generate something first'}
        >
          <Link2 className="h-3.5 w-3.5" /> Share
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="end" data-testid={`${testId}-popover`}>
        <div className="space-y-2.5">
          <div className="text-sm font-medium">Public link</div>
          {busy && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Creating link…
            </div>
          )}
          {!busy && url && (
            <>
              <div className="flex items-center gap-1.5">
                <Input
                  value={url} readOnly
                  className="h-9 text-xs font-mono"
                  onFocus={(e) => e.target.select()}
                  data-testid={`${testId}-link-input`}
                />
                <Button
                  onClick={copy}
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  disabled={copying}
                  aria-label="Copy public link"
                  data-testid={`${testId}-copy-button`}
                >
                  {copying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Anyone with this link can view it — no account needed. It won’t update if you regenerate the content here.
              </p>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default QuickShareButton;
