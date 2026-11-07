/**
 * PresenceLayer — the full-screen, hands-free Voice Mode overlay. Centers
 * a MASSIVE version of the 3D liquid-glass companion, with a prominent
 * Voice Active toggle directly under it, an elegant hyper-legible
 * greeting, and an ultra-clean rounded translucent input bar for typed
 * mode. Turning Voice Active on fades out every text field and locks the
 * viewport into a pure voice-driven, open-air space.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, Send, X } from 'lucide-react';
import { useMood } from '@/contexts/MoodContext';
import { getMoodColorHex } from '@/lib/moodEngine';
import { CompanionCanvas } from '@/components/companion/CompanionScene';
import { useVoiceMode } from '@/hooks/useVoiceMode';
import { useHoldToTalk } from '@/hooks/useHoldToTalk';
import { useCompanionAlert } from '@/hooks/useCompanionAlert';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const GREETING = {
  idle: 'What\u2019s on your mind?',
  user_speaking: 'Listening\u2026',
  ai_thinking: 'Thinking it through\u2026',
  ai_responding: 'Here\u2019s what I\u2019m hearing back',
  concerned: 'Let\u2019s sit with this together\u2026',
  curious: 'I\u2019m curious where this is going\u2026',
};

// Massive, central focus — roughly half to three-quarters of the screen
// (body + glow + trail together), never overflowing on any screen size.
const COMPANION_SIZE = 'clamp(260px, 60vmin, 620px)';

export function PresenceLayer({ open, onClose, studioColorHex, voice: sharedVoice }) {
  const { mood, reducedMotion } = useMood();
  const ownVoice = useVoiceMode();
  const voice = sharedVoice || ownVoice;
  const hold = useHoldToTalk(voice);
  const alert = useCompanionAlert();
  const [typedText, setTypedText] = useState('');
  const [typedReply, setTypedReply] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const moodColorHex = getMoodColorHex(mood);
  const glowHex = studioColorHex || moodColorHex;
  // The companion's own state — "curious" takes over while the user is
  // typing a fallback reply (before sending); "concerned" only takes over
  // while nothing more specific (listening/thinking/replying) is happening.
  const typingCurious = !voice.voiceActive && typedText.trim().length > 0 && voice.companionState === 'idle';
  const companionState = typingCurious
    ? 'curious'
    : ((alert && voice.companionState === 'idle') ? 'concerned' : voice.companionState);

  useEffect(() => {
    if (open) {
      setTypedReply('');
      setTypedText('');
    } else {
      voice.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (voice.error) toast.error(voice.error);
  }, [voice.error]);

  const handleVoiceToggle = async (checked) => {
    if (checked) {
      await voice.start();
    } else {
      voice.stop();
    }
  };

  const handleSend = async () => {
    const text = typedText.trim();
    if (!text || sending) return;
    setSending(true);
    setTypedReply('');
    const reply = await voice.sendText(text);
    setTypedReply(reply || '');
    setTypedText('');
    setSending(false);
  };

  const handleMuteExit = () => {
    voice.stop();
    onClose();
  };

  const greetingLine = GREETING[companionState] || GREETING.idle;
  // Ambient glow pulse behind the reading area while the AI is responding —
  // "casting clean, glowing ambient light pulses onto the reading text".
  const responseGlow = companionState === 'ai_responding'
    ? `0 0 ${40 + voice.volume * 60}px ${glowHex}2e`
    : 'none';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center backdrop-blur-3xl"
          style={{
            backgroundImage:
              `radial-gradient(65% 55% at 50% 32%, ${glowHex}3d 0%, transparent 62%), ` +
              `radial-gradient(70% 50% at 15% 95%, ${moodColorHex}26 0%, transparent 60%), ` +
              `linear-gradient(165deg, #0c0a18 0%, #070612 55%, #030308 100%)`,
          }}
          data-testid="presence-layer"
          role="dialog"
          aria-modal="true"
          aria-label="BrightMind companion — voice mode"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="w-full max-w-[760px] px-6 flex flex-col items-center text-center"
            style={{ color: '#F7F4FB' }}
          >
            {/* Massive companion + soft translucent glass-style glow aura —
                the aura adds presence/energy around it without growing the
                solid body itself or crowding the controls just beneath it. */}
            <div
              className="relative flex items-center justify-center"
              style={{ width: COMPANION_SIZE, height: COMPANION_SIZE, maxWidth: '82vw', maxHeight: '58vh' }}
            >
              <div
                aria-hidden
                className={reducedMotion ? '' : 'bm-cloud-breathe'}
                style={{
                  position: 'absolute', inset: '-9%', borderRadius: '9999px',
                  background: `radial-gradient(circle, rgba(255,255,255,0.06) 0%, ${glowHex}2e 38%, transparent 72%)`,
                  backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)',
                  boxShadow: `inset 0 0 50px rgba(255,255,255,0.06), 0 0 90px ${glowHex}33`,
                  pointerEvents: 'none',
                }}
              />
              <CompanionCanvas
                state={companionState}
                volume={voice.volume}
                moodColorHex={moodColorHex}
                studioColorHex={studioColorHex || moodColorHex}
                reducedMotion={reducedMotion}
                interactive
                size="100%"
                style={{ position: 'relative' }}
                testId="presence-companion-canvas"
              />
            </div>

            {/* Hands-free audio toggle — prominent, directly under the model.
                Crisp white/cream frosted glass — the "negative space" that
                reads clean against the dark jewel-toned backdrop. */}
            <div className="mt-5 flex items-center gap-3 rounded-full px-5 py-2.5 bg-white/[0.06] backdrop-blur-md border border-white/15 shadow-[0_8px_28px_rgba(0,0,0,0.35)]">
              {voice.voiceActive ? <Mic className="h-4 w-4" style={{ color: glowHex }} /> : <MicOff className="h-4 w-4 text-white/50" />}
              <Label htmlFor="presence-voice-active" className="text-xs uppercase tracking-[0.16em] font-medium" style={{ color: 'rgba(255,255,255,0.88)' }}>
                Voice Active
              </Label>
              <Switch
                id="presence-voice-active"
                checked={voice.voiceActive}
                onCheckedChange={handleVoiceToggle}
                data-testid="presence-layer-voice-toggle"
              />
            </div>

            {!voice.voiceActive && (
              <button
                type="button"
                {...hold.handlers}
                disabled={voice.busy && !hold.holding}
                className="mt-3 flex items-center gap-2 rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.16em] font-medium select-none text-white border border-white/20 backdrop-blur-md transition-transform duration-150 active:scale-95 disabled:opacity-50"
                style={{ background: hold.holding ? glowHex : 'rgba(255,255,255,0.08)', WebkitTouchCallout: 'none', boxShadow: hold.holding ? `0 0 ${24 + voice.volume * 50}px ${glowHex}88` : 'none' }}
                data-testid="presence-hold-to-talk-button"
              >
                <Mic className="h-4 w-4" />
                {hold.holding ? 'Listening\u2026 let go to send' : 'Hold to talk'}
              </button>
            )}

            <h2
              className="font-display text-2xl sm:text-3xl font-semibold mt-6"
              style={{ textShadow: responseGlow !== 'none' ? `0 0 24px ${glowHex}33` : 'none' }}
              data-testid="presence-greeting"
            >
              {greetingLine}
            </h2>
            <p className="text-sm text-white/65 mt-1 max-w-sm">
              {voice.voiceActive
                ? 'Hands-free voice mode is on — just talk, I\u2019ll answer out loud.'
                : 'Type a message, hold to talk, or flip Voice Active on to talk hands-free.'}
            </p>

            <AnimatePresence mode="wait">
              {voice.transcriptPreview && (
                <motion.div
                  key="transcript"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 max-w-md rounded-full px-4 py-1.5 bg-white/[0.06] border border-white/12 text-xs text-white/75 truncate"
                  data-testid="presence-transcript-preview"
                >
                  You said: &ldquo;{voice.transcriptPreview}&rdquo;
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {!voice.voiceActive && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.3 }}
                  className="w-full mt-6 flex items-center gap-2"
                >
                  <Input
                    ref={inputRef}
                    id="presence-omni-input"
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                    placeholder="Ask your companion anything…"
                    disabled={sending}
                    className="h-12 rounded-full backdrop-blur-[14px] placeholder:text-white/40 focus-visible:ring-2"
                    style={{ '--tw-ring-color': `${glowHex}55` }}
                    data-testid="presence-omni-input"
                  />
                  <Button
                    onClick={handleSend}
                    disabled={sending || !typedText.trim()}
                    size="icon"
                    className="h-12 w-12 rounded-full shrink-0 text-white"
                    style={{ background: glowHex }}
                    data-testid="presence-omni-send-button"
                    aria-label="Send"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>

            {!voice.voiceActive && !typedReply && voice.pttReplyText && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 w-full max-w-md rounded-2xl p-4 bg-white/[0.06] backdrop-blur-md border border-white/12 text-sm text-left text-white/90 whitespace-pre-wrap max-h-48 overflow-y-auto"
                style={{ boxShadow: responseGlow }}
                data-testid="presence-ptt-reply"
              >
                {voice.pttReplyText}
              </motion.div>
            )}

            {!voice.voiceActive && typedReply && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 w-full max-w-md rounded-2xl p-4 bg-white/[0.06] backdrop-blur-md border border-white/12 text-sm text-left text-white/90 whitespace-pre-wrap max-h-48 overflow-y-auto"
                style={{ boxShadow: responseGlow }}
                data-testid="presence-typed-reply"
              >
                {typedReply}
              </motion.div>
            )}

            <Button
              onClick={handleMuteExit}
              variant="outline"
              className="mt-7 rounded-full gap-2 bg-white/[0.06] border-white/15 text-white/85 hover:bg-white/15 hover:text-white"
              data-testid="presence-layer-mute-exit-button"
            >
              <X className="h-4 w-4" /> Mute &amp; Exit
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default PresenceLayer;
