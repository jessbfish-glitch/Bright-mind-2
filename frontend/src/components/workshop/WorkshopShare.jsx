import { useState } from 'react';
import { toast } from 'sonner';
import { Share2, Copy, Link2Off, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { WorkshopAPI } from '@/lib/api';
import { friendlyError } from '@/lib/friendlyError';

const linkFor = (token) => `${window.location.origin}/build/${token}`;

export function WorkshopShare({ build, onTokenChange }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const token = build.share_token;

  const openShare = async () => {
    setOpen(true);
    if (token) return;
    setBusy(true);
    try {
      const { data } = await WorkshopAPI.share(build.id);
      onTokenChange(data.token);
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't make a share link. Please try again."));
      setOpen(false);
    } finally { setBusy(false); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(linkFor(token)); toast.success('Link copied'); } catch { toast.error('Copy failed — press and hold the link to copy it'); }
  };
  const nativeShare = () => navigator.share({ title: build.project, text: `Take a look at my 3D build: ${build.project}`, url: linkFor(token) }).catch(() => {});
  const turnOff = async () => {
    setBusy(true);
    try {
      await WorkshopAPI.unshare(build.id);
      onTokenChange(null);
      setOpen(false);
      toast.success('Link turned off — it no longer opens');
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't turn the link off. Please try again."));
    } finally { setBusy(false); }
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={openShare} className="gap-1.5 rounded-full" data-testid="workshop-share-btn">
        <Share2 className="h-3.5 w-3.5" /> {token ? 'Shared' : 'Share'}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md" data-testid="workshop-share-dialog">
          <DialogHeader>
            <DialogTitle>Share this build</DialogTitle>
            <DialogDescription>Anyone with the link can spin and zoom the 3D build. They can&apos;t change or save it.</DialogDescription>
          </DialogHeader>
          {busy && !token ? (
            <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : token && (
            <div className="space-y-3">
              <Input readOnly value={linkFor(token)} onFocus={(e) => e.target.select()} className="text-xs" data-testid="workshop-share-link" />
              <div className="flex flex-wrap gap-2">
                <Button onClick={copy} className="gap-1.5 flex-1" data-testid="workshop-share-copy"><Copy className="h-4 w-4" /> Copy link</Button>
                {typeof navigator.share === 'function' && (
                  <Button variant="outline" onClick={nativeShare} className="gap-1.5 flex-1" data-testid="workshop-share-native"><Share2 className="h-4 w-4" /> Send…</Button>
                )}
              </div>
              <Button variant="ghost" onClick={turnOff} disabled={busy} className="w-full gap-1.5 text-destructive hover:text-destructive" data-testid="workshop-share-turn-off">
                <Link2Off className="h-4 w-4" /> Turn off link
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default WorkshopShare;
