/**
 * SpeechControls — compact play/pause/stop button + voice picker for any text.
 *
 * Uses the browser's built-in speechSynthesis API (no network calls / no LLM cost).
 *
 * Props:
 *   - text:     string to read aloud (may contain markdown — auto-stripped)
 *   - testId:   optional data-testid prefix
 *   - size:     'sm' | 'md' (default 'sm')
 *   - accentVar: CSS var for the play button (default 'gold-bright')
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Popover, PopoverContent, PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Volume2, Pause, Play, Square, Settings2 } from 'lucide-react';
import { useSpeech } from '@/hooks/useSpeech';

export function SpeechControls({
  text,
  testId = 'speech',
  size = 'sm',
  accentVar = 'gold-bright',
}) {
  const tts = useSpeech();
  const [open, setOpen] = useState(false);

  if (!tts.supported) {
    // Gracefully hide if the browser doesn't support TTS at all.
    return null;
  }

  const accent = `hsl(var(--${accentVar}))`;
  const btnSize = size === 'md' ? 'sm' : 'sm';
  const iconSz = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  const playLabel = tts.playing ? (tts.paused ? 'Resume' : 'Pause') : 'Read aloud';
  const onMainClick = () => {
    if (tts.playing && !tts.paused) {
      tts.pause();
    } else if (tts.playing && tts.paused) {
      tts.resume();
    } else {
      tts.speak(text);
    }
  };

  return (
    <div className="inline-flex items-center gap-1" data-testid={`${testId}-controls`}>
      <Button
        type="button"
        size={btnSize}
        onClick={onMainClick}
        className="gap-1.5 h-8"
        style={{ backgroundColor: accent, color: '#000' }}
        data-testid={`${testId}-play-btn`}
        aria-label={playLabel}
      >
        {tts.playing
          ? (tts.paused ? <Play className={iconSz} /> : <Pause className={iconSz} />)
          : <Volume2 className={iconSz} />}
        <span className="hidden sm:inline">{playLabel}</span>
      </Button>

      {tts.playing && (
        <Button
          type="button"
          variant="outline"
          size={btnSize}
          onClick={tts.stop}
          className="h-8 w-8 p-0"
          aria-label="Stop"
          data-testid={`${testId}-stop-btn`}
        >
          <Square className={iconSz} />
        </Button>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size={btnSize}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            aria-label="Voice settings"
            data-testid={`${testId}-settings-btn`}
          >
            <Settings2 className={iconSz} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-3" align="end">
          <div className="space-y-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-1.5">
                Voice
              </div>
              <Select
                value={tts.voice?.voiceURI || ''}
                onValueChange={tts.setVoiceURI}
              >
                <SelectTrigger className="h-9" data-testid={`${testId}-voice-select`}>
                  <SelectValue placeholder="Choose a voice" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {tts.voices.map((v) => (
                    <SelectItem key={v.voiceURI} value={v.voiceURI}>
                      {v.name} <span className="text-muted-foreground text-[10px] ml-1">({v.lang})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="text-[10px] text-muted-foreground mt-1.5">
                Voices come from your device — quality varies by OS.
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Speed
                </div>
                <div className="text-[10px] tabular-nums">{tts.rate.toFixed(2)}×</div>
              </div>
              <Slider
                min={0.5}
                max={2}
                step={0.05}
                value={[tts.rate]}
                onValueChange={(arr) => tts.setRate(arr[0] || 1)}
                data-testid={`${testId}-rate-slider`}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default SpeechControls;
