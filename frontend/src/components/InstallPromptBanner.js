/**
 * InstallPromptBanner — lightweight, dismissible "Install app" nudge.
 *
 * Uses the native `beforeinstallprompt` event (Chrome / Edge / Android) to
 * offer a real one-tap install of the PWA. iOS Safari never fires that
 * event, so there we show a short manual "Add to Home Screen" tip instead.
 * Dismissal is remembered in localStorage so it never nags twice.
 */
import { useEffect, useState } from 'react';
import { Download, X, Share } from 'lucide-react';
import { Button } from '@/components/ui/button';

const DISMISS_KEY = 'bm-install-prompt-dismissed';

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
}
function isStandalone() {
  try {
    return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch {
    return false;
  }
}

export default function InstallPromptBanner() {
  const [deferredEvent, setDeferredEvent] = useState(null);
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    let dismissed = false;
    try { dismissed = localStorage.getItem(DISMISS_KEY) === '1'; } catch { /* ignore */ }
    if (dismissed) return;

    const onPrompt = (e) => {
      e.preventDefault();
      setDeferredEvent(e);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    // iOS never fires beforeinstallprompt — surface a manual tip instead,
    // after a short delay so it never competes with the login screen.
    let timer;
    if (isIos()) {
      timer = setTimeout(() => { setIosHint(true); setVisible(true); }, 2500);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ }
  };

  const install = async () => {
    if (!deferredEvent) return;
    deferredEvent.prompt();
    try { await deferredEvent.userChoice; } finally { dismiss(); }
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm rounded-2xl border border-border bg-card/95 backdrop-blur shadow-2xl p-4 flex items-start gap-3"
      data-testid="install-prompt-banner"
      role="dialog"
      aria-label="Install app"
    >
      <div className="h-10 w-10 rounded-xl bg-[hsl(var(--gold))]/15 flex items-center justify-center shrink-0">
        {iosHint ? (
          <Share className="h-4 w-4 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
        ) : (
          <Download className="h-4 w-4 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">Install this app</div>
        {iosHint ? (
          <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
            Tap <span className="font-medium text-foreground">Share</span>, then <span className="font-medium text-foreground">&ldquo;Add to Home Screen&rdquo;</span> for one-tap access.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
            Add it to your home screen for quick, full-screen access — no app store needed.
          </p>
        )}
        <div className="flex items-center gap-2 mt-2.5">
          {!iosHint && (
            <Button size="sm" onClick={install} className="h-8 text-xs gap-1.5" data-testid="install-prompt-confirm">
              <Download className="h-3.5 w-3.5" /> Install
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={dismiss} className="h-8 text-xs text-muted-foreground" data-testid="install-prompt-dismiss">
            {iosHint ? 'Got it' : 'Not now'}
          </Button>
        </div>
      </div>
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="shrink-0 h-6 w-6 inline-flex items-center justify-center rounded-full hover:bg-secondary text-muted-foreground"
        data-testid="install-prompt-close"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
