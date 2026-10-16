/**
 * ShareAppButton — lets any user invite a friend to try BrightMind.
 * Intentionally dependency-free (no backend call): just builds a shareable
 * link + message from the current origin, and uses the Web Share API on
 * mobile when available, falling back to copy-to-clipboard everywhere else.
 */
import { useState } from 'react';
import { Gift, Copy, Check, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export default function ShareAppButton({ variant = 'ghost', size = 'icon', className = '', testId = 'share-app', showLabel = false, iconClassName = 'h-4 w-4' }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const link = typeof window !== 'undefined' ? window.location.origin : '';
  const message = `I've been using BrightMind for everything — chat, image generation, tarot, songwriting, face/skin analysis, and more, all in one place. Come try it: ${link}`;

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'BrightMind', text: message, url: link });
        return;
      } catch { /* user cancelled — fall through to the dialog */ }
    }
    setOpen(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast.success('Invite message copied');
      setTimeout(() => setCopied(false), 1400);
    } catch { toast.error('Could not copy — select the text manually'); }
  };

  return (
    <>
      <Button
        variant={variant} size={size} className={className}
        onClick={share}
        aria-label="Share BrightMind"
        title="Share BrightMind with a friend"
        data-testid={`${testId}-button`}
      >
        <Gift className={iconClassName} />
        {showLabel && <span className="hidden sm:inline">Share</span>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md" data-testid={`${testId}-dialog`}>
          <DialogHeader>
            <DialogTitle className="font-display text-xl flex items-center gap-2">
              <Share2 className="h-5 w-5" /> Share BrightMind
            </DialogTitle>
            <DialogDescription>Send a friend the link — no account needed to view it.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5">
            <Input value={link} readOnly className="h-9 text-sm font-mono" onFocus={(e) => e.target.select()} data-testid={`${testId}-link-input`} />
            <Button onClick={copy} variant="outline" className="w-full gap-2" data-testid={`${testId}-copy-button`}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy invite message'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
