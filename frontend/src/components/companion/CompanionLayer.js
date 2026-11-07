/**
 * CompanionLayer — mounts the persistent FloatingCompanion bubble + the
 * full-screen PresenceLayer exactly once, on a global parent overlay
 * layer, for any authenticated route. It lives OUTSIDE <Routes> in
 * App.js so it never unmounts/resets while the user moves between
 * studios — "perfectly stable, frozen in the screen margin, and
 * persistent as the user transitions across all studios."
 *
 * Resolves the active studio from the URL so the companion can act as a
 * lens on that studio's own jewel-tone ambient color.
 */
import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { FloatingCompanion } from '@/components/companion/FloatingCompanion';
import { PresenceLayer } from '@/components/companion/PresenceLayer';
import { useVoiceMode } from '@/hooks/useVoiceMode';
import { useAltPushToTalk } from '@/hooks/useAltPushToTalk';
import { getStudioEnvironment, HUB_ENVIRONMENT } from '@/lib/studioEnvironments';

const STATE_ANNOUNCE = {
  user_speaking: 'Companion is listening',
  ai_thinking: 'Companion is thinking',
  ai_responding: 'Companion is replying',
};

function studioKeyFromPath(pathname) {
  const m = /^\/studio\/([a-z]+)/i.exec(pathname || '');
  return m ? m[1].toLowerCase() : null;
}

export function CompanionLayer() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const voice = useVoiceMode();
  useAltPushToTalk(voice, !!user);

  const studioColorHex = useMemo(() => {
    const key = studioKeyFromPath(location.pathname);
    const env = key ? getStudioEnvironment(key) : HUB_ENVIRONMENT;
    return env.accent;
  }, [location.pathname]);

  if (!user) return null;

  return (
    <>
      <FloatingCompanion onOpen={() => setOpen(true)} hidden={open} studioColorHex={studioColorHex} pathname={location.pathname} voice={voice} />
      <PresenceLayer open={open} onClose={() => setOpen(false)} studioColorHex={studioColorHex} voice={voice} />
      {/* Screen-reader announcements for companion state and replies. */}
      <div className="sr-only" aria-live="polite" role="status" data-testid="companion-live-region">
        {STATE_ANNOUNCE[voice.companionState] || ''}
        {voice.pttReplyText ? ` Companion says: ${voice.pttReplyText}` : ''}
      </div>
      <div className="sr-only" aria-live="assertive" role="alert">{voice.error || ''}</div>
    </>
  );
}

export default CompanionLayer;
