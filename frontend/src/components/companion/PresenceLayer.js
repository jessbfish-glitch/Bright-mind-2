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
};

const COMPANION_SIZE = 340;

export function PresenceLayer({ open, onClose, studioColorHex }) {
  const { mood, reducedMotion } = useMood();
  const voice = useVoiceMode();
  const [typedText, setTypedText] = useState('');
  const [typedReply, setTypedReply] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const moodColorHex = getMoodColorHex(mood);
  const glowHex = studioColorHex || moodColorHex;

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

  const greetingLine = GREETING[voice.companionState] || GREETING.idle;
  // Ambient glow pulse behind the reading area while the AI is responding —
  // "casting clean, glowing ambient light pulses onto the reading text".
  const responseGlow = voice.companionState === 'ai_responding'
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
            <CompanionCanvas
              state={voice.companionState}
              volume={voice.volume}
              moodColorHex={moodColorHex}
              studioColorHex={glowHex}
              reducedMotion={reducedMotion}
              interactive
              size={COMPANION_SIZE}
              testId="presence-companion-canvas"
            />

            {/* Hands-free audio toggle — prominent, directly under the model.
                Crisp white/cream frosted glass — the "negative space" that
                reads clean against the dark jewel-toned backdrop. */}
            <div className="mt-1 flex items-center gap-3 rounded-full px-5 py-2.5 bg-white/90 border border-[rgba(20,26,42,0.10)] shadow-[0_8px_28px_rgba(0,0,0,0.35)]">
              {voice.voiceActive ? <Mic className="h-4 w-4" style={{ color: glowHex }} /> : <MicOff className="h-4 w-4 text-[rgba(20,26,42,0.45)]" />}
              <Label htmlFor="presence-voice-active" className="text-xs uppercase tracking-[0.16em] font-medium" style={{ color: '#141A2A' }}>
                Voice Active
              </Label>
              <Switch
                id="presence-voice-active"
                checked={voice.voiceActive}
                onCheckedChange={handleVoiceToggle}
                data-testid="presence-layer-voice-toggle"
              />
            </div>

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
                : 'Type a message, or flip Voice Active on to talk hands-free.'}
            </p>

            <AnimatePresence mode="wait">
              {voice.voiceActive && voice.transcriptPreview && (
                <motion.div
                  key="transcript"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-4 max-w-md rounded-full px-4 py-1.5 bg-white/90 border border-[rgba(20,26,42,0.10)] text-xs text-[rgba(20,26,42,0.72)] truncate"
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
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                    placeholder="Ask your companion anything…"
                    disabled={sending}
                    className="h-12 rounded-full bg-white/90 backdrop-blur-[14px] border border-[rgba(20,26,42,0.12)] text-[#141A2A] placeholder:text-[rgba(20,26,42,0.42)] focus-visible:ring-2"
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

            {!voice.voiceActive && typedReply && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 w-full max-w-md rounded-2xl p-4 bg-[#FFFEFC] border border-[#E6E8EF] text-sm text-left text-[#141A2A] whitespace-pre-wrap max-h-48 overflow-y-auto shadow-[0_10px_30px_rgba(20,26,42,0.08)]"
                style={{ boxShadow: responseGlow }}
                data-testid="presence-typed-reply"
              >
                {typedReply}
              </motion.div>
            )}

            <Button
              onClick={handleMuteExit}
              variant="outline"
              className="mt-7 rounded-full gap-2 bg-white/85 border-[rgba(20,26,42,0.12)] text-[#141A2A] hover:bg-white"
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
