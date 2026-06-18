import { useEffect, useState } from 'react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Link2, Copy, Check, Shield, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ConvAPI } from '@/lib/api';

export default function ShareDialog({ open, onOpenChange, conv, onConvUpdated }) {
  const [enabled, setEnabled] = useState(!!conv?.share_token);
  const [token, setToken] = useState(conv?.share_token || '');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setEnabled(!!conv?.share_token);
    setToken(conv?.share_token || '');
  }, [conv?.id, conv?.share_token]);

  const url = token ? `${window.location.origin}/share/${token}` : '';

  const enableSharing = async () => {
    if (!conv) return;
    setBusy(true);
    try {
      const { data } = await ConvAPI.share(conv.id);
      setToken(data.share_token);
      setEnabled(true);
      onConvUpdated && onConvUpdated({ ...conv, share_token: data.share_token });
      toast.success('Sharing enabled');
    } catch {
      toast.error('Could not enable sharing');
    } finally { setBusy(false); }
  };

  const disableSharing = async () => {
    if (!conv) return;
    setBusy(true);
    try {
      await ConvAPI.unshare(conv.id);
      setEnabled(false);
      setToken('');
      onConvUpdated && onConvUpdated({ ...conv, share_token: null });
      toast.success('Sharing disabled — link is now dead');
    } catch {
      toast.error('Could not disable sharing');
    } finally { setBusy(false); }
  };

  const regenerate = async () => {
    if (!conv) return;
    setBusy(true);
    try {
      await ConvAPI.unshare(conv.id);
      const { data } = await ConvAPI.share(conv.id);
      setToken(data.share_token);
      onConvUpdated && onConvUpdated({ ...conv, share_token: data.share_token });
      toast.success('New link generated — old one no longer works');
    } catch {
      toast.error('Could not regenerate');
    } finally { setBusy(false); }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success('Link copied');
      setTimeout(() => setCopied(false), 1400);
    } catch { toast.error('Could not copy'); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="share-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2">
            <Link2 className="h-5 w-5" /> Share this conversation
          </DialogTitle>
          <DialogDescription>
            Get a read-only public link anyone can open — no account needed. You can disable it anytime.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-muted-foreground" />
              <div>
                <div className="text-sm font-medium">Public link</div>
                <div className="text-xs text-muted-foreground">{enabled ? 'Anyone with the link can view' : 'Off — link is dead'}</div>
              </div>
            </div>
            <Switch
              checked={enabled}
              onCheckedChange={(v) => v ? enableSharing() : disableSharing()}
              disabled={busy}
              data-testid="share-toggle"
            />
          </div>

          {enabled && url && (
            <>
              <div className="flex items-center gap-2">
                <Input
                  value={url} readOnly
                  className="h-10 rounded-xl text-sm font-mono"
                  onFocus={(e) => e.target.select()}
                  data-testid="share-link-input"
                />
                <Button onClick={copy} variant="outline" className="h-10 rounded-xl gap-1" data-testid="share-copy-button">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <Button
                variant="ghost" size="sm" onClick={regenerate}
                disabled={busy}
                className="gap-1.5 text-xs"
                data-testid="share-regenerate-button"
              >
                <RefreshCw className="h-3 w-3" /> Regenerate link (old link stops working)
              </Button>
              <div className="text-xs text-muted-foreground rounded-lg bg-muted px-3 py-2">
                <b>Heads up:</b> the link shows the conversation title, your display name, and all messages — including any pasted text or generated images. Don&apos;t share if it contains personal info you don&apos;t want public.
              </div>
            </>
          )}
        </div>

        <DialogFooter className="mt-2">
          <Button onClick={() => onOpenChange(false)} className="rounded-xl">Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
