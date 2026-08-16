/**
 * MusicStudio — Suno-style side-by-side interface (UI mock).
 *
 * Left column: lyrics editor (user pastes/writes the words to sing).
 * Right column: generation controls — genre, mood, vocal style, instruments,
 *               tempo, "clone my voice" upload, and a Generate button.
 *
 * The Generate button is intentionally a MOCK. When the user provides an API
 * key for Suno / Udio / Replicate later, wire it up in `handleGenerate()`.
 *
 * Route: /studio/songwriting/music
 */
import { useState, useRef } from 'react';
import { toast } from 'sonner';
import {
  Music, Sparkles, Upload, Play, Guitar, Piano as PianoIcon, Drum,
  Mic2, Music2, Music4, AudioWaveform, Radio, Wand2,
} from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { getTheme } from '@/lib/studio-themes';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';

const GENRES = ['Pop', 'Rock', 'Hip-Hop', 'R&B', 'Country', 'Electronic', 'Folk', 'Jazz', 'Metal', 'Indie', 'Classical', 'Reggae', 'Punk', 'Blues', 'Soul'];
const MOODS  = ['Uplifting', 'Melancholic', 'Aggressive', 'Chill', 'Romantic', 'Epic', 'Dreamy', 'Nostalgic', 'Playful', 'Haunting'];
const VOCALS = ['Male lead', 'Female lead', 'Whisper', 'Powerful belt', 'Raspy', 'Choir', 'Robotic', 'Duet', 'Rap flow', 'Falsetto', 'My cloned voice'];
const INSTRUMENTS = [
  { key: 'guitar',      label: 'Guitar',       Icon: Guitar },
  { key: 'piano',       label: 'Piano',        Icon: PianoIcon },
  { key: 'drums',       label: 'Drums',        Icon: Drum },
  { key: 'bass',        label: 'Bass',         Icon: AudioWaveform },
  { key: 'synth',       label: 'Synth',        Icon: Radio },
  { key: 'strings',     label: 'Strings',      Icon: Music2 },
  { key: 'brass',       label: 'Brass',        Icon: Music4 },
  { key: 'sax',         label: 'Saxophone',    Icon: Mic2 },
  { key: 'violin',      label: 'Violin',       Icon: Music2 },
  { key: 'vocals-bg',   label: 'BG vocals',    Icon: Mic2 },
];

export default function MusicStudio() {
  const theme = getTheme('songwriting/lyrics');
  const [lyrics, setLyrics] = useState('');
  const [genre, setGenre]   = useState('Pop');
  const [mood, setMood]     = useState('Uplifting');
  const [vocal, setVocal]   = useState('Female lead');
  const [instruments, setInstruments] = useState({ guitar: true, piano: true, drums: true, bass: true });
  const [tempo, setTempo]   = useState([110]);
  const [voiceFile, setVoiceFile] = useState(null);
  const fileRef = useRef(null);

  const toggleInstrument = (key) => setInstruments((s) => ({ ...s, [key]: !s[key] }));

  const handleUploadVoice = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('audio/')) {
      toast.error('Please upload an audio file (mp3, wav, m4a)');
      return;
    }
    if (f.size > 25 * 1024 * 1024) {
      toast.error('Voice sample must be under 25 MB');
      return;
    }
    setVoiceFile(f);
    toast.success(`Voice sample loaded: ${f.name}`);
  };

  const handleGenerate = () => {
    if (!lyrics.trim()) {
      toast.error('Add some lyrics first');
      return;
    }
    // TODO: when the user provides a Suno / Udio / Replicate API key, wire this
    //       up to actually generate. For now we surface a friendly explanation.
    toast('Music generation is coming soon', {
      description:
        'Connect a Suno, Udio, or Replicate API key in Settings and this button will render your song. ' +
        (voiceFile ? `Your uploaded voice (${voiceFile.name}) will be used as the singer.` : ''),
      duration: 6000,
    });
  };

  const activeInstruments = Object.entries(instruments).filter(([, v]) => v).map(([k]) => k);

  return (
    <ThemedStudioShell
      slug="songwriting/lyrics"
      backTo="/studio/songwriting"
      backLabel="Songwriting"
      testId="music-studio-page"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 mt-4">
        {/* LEFT — Lyrics editor */}
        <section
          className="magical-card rounded-2xl p-5"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: `1px solid ${theme.border}`,
            borderLeft: `4px solid ${theme.accent}`,
          }}
        >
          <div className="flex items-center gap-2 mb-3">
            <Music className="h-4 w-4" style={{ color: theme.accent }} />
            <h2 className="text-[11px] tracking-[0.22em] uppercase font-medium" style={{ color: theme.muted }}>
              Your lyrics
            </h2>
          </div>
          <Textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder={`[Verse 1]\nSing me a story of...\n\n[Chorus]\nAnd the world will hear...`}
            className="min-h-[220px] sm:min-h-[420px] resize-y border-0 bg-transparent text-base leading-relaxed font-mono"
            style={{ color: theme.text }}
            data-testid="music-studio-lyrics"
          />
          <p className="mt-3 text-xs" style={{ color: theme.muted }}>
            Paste lyrics from the Lyrics Studio or write fresh. Use <code>[Verse]</code>, <code>[Chorus]</code>, <code>[Bridge]</code> markers to help the model.
          </p>
        </section>

        {/* RIGHT — Suno-style controls */}
        <aside className="space-y-4">
          {/* Header pill */}
          <div
            className="magical-pill rounded-full inline-flex items-center gap-2 px-3 py-1.5 text-[10px] uppercase tracking-[0.22em] font-semibold"
            style={{ background: `${theme.accent}22`, color: theme.accent, border: `1px solid ${theme.accent}55` }}
          >
            <Sparkles className="h-3 w-3" /> AI Music Studio
          </div>

          {/* Genre */}
          <div className="space-y-1.5">
            <Label className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>Genre</Label>
            <Select value={genre} onValueChange={setGenre}>
              <SelectTrigger data-testid="music-genre-select" className="border" style={{ background: 'rgba(255,255,255,0.03)', borderColor: theme.border, color: theme.text }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Mood */}
          <div className="space-y-1.5">
            <Label className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>Mood</Label>
            <Select value={mood} onValueChange={setMood}>
              <SelectTrigger data-testid="music-mood-select" className="border" style={{ background: 'rgba(255,255,255,0.03)', borderColor: theme.border, color: theme.text }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOODS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Vocal style */}
          <div className="space-y-1.5">
            <Label className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>Vocal</Label>
            <Select value={vocal} onValueChange={setVocal}>
              <SelectTrigger data-testid="music-vocal-select" className="border" style={{ background: 'rgba(255,255,255,0.03)', borderColor: theme.border, color: theme.text }}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VOCALS.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Instruments */}
          <div className="space-y-1.5">
            <Label className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>
              Instruments <span style={{ color: theme.accent }}>({activeInstruments.length})</span>
            </Label>
            <div className="grid grid-cols-2 gap-1.5">
              {INSTRUMENTS.map(({ key, label, Icon }) => {
                const on = instruments[key];
                return (
                  <button
                    key={key}
                    onClick={() => toggleInstrument(key)}
                    data-testid={`music-instrument-${key}`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all"
                    style={{
                      background: on ? `${theme.accent}22` : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${on ? theme.accent : theme.border}`,
                      color: on ? theme.accent : theme.muted,
                      boxShadow: on ? `0 0 12px ${theme.accent}44` : 'none',
                    }}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tempo */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>Tempo</Label>
              <span className="text-xs font-mono font-semibold" style={{ color: theme.accent }}>{tempo[0]} bpm</span>
            </div>
            <Slider value={tempo} onValueChange={setTempo} min={60} max={200} step={2} data-testid="music-tempo-slider" />
          </div>

          {/* Voice clone upload */}
          <div className="space-y-1.5">
            <Label className="text-[11px] tracking-[0.18em] uppercase" style={{ color: theme.muted }}>Sing in my voice</Label>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              onChange={handleUploadVoice}
              className="hidden"
              data-testid="music-voice-file-input"
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs transition-all"
              style={{
                background: voiceFile ? `${theme.accent}22` : 'rgba(255,255,255,0.03)',
                border: `1px dashed ${voiceFile ? theme.accent : theme.border}`,
                color: voiceFile ? theme.accent : theme.muted,
              }}
              data-testid="music-voice-upload-btn"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="truncate max-w-[220px]">
                {voiceFile ? voiceFile.name : 'Upload a 30s clean sample'}
              </span>
            </button>
            <p className="text-[10px] leading-snug" style={{ color: theme.muted }}>
              30 seconds of you singing or speaking clearly, no background noise. We&apos;ll clone the timbre.
            </p>
          </div>

          {/* Generate */}
          <Button
            onClick={handleGenerate}
            className="magical-btn w-full h-12 gap-2 text-white font-semibold text-sm tracking-wider"
            data-testid="music-generate-btn"
          >
            <Wand2 className="h-4 w-4" /> Generate song
          </Button>
          <p className="text-[10px] text-center leading-snug" style={{ color: theme.muted }}>
            Coming soon — connect Suno / Udio / Replicate in Settings
          </p>

          {/* Player placeholder */}
          <div
            className="rounded-2xl p-4 flex items-center gap-3"
            style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${theme.border}` }}
          >
            <button
              disabled
              className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 opacity-40"
              style={{ background: theme.accent, color: theme.surface }}
              data-testid="music-play-btn"
            >
              <Play className="h-4 w-4 ml-0.5" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold truncate" style={{ color: theme.text }}>No song yet</div>
              <div className="text-[10px]" style={{ color: theme.muted }}>Generate to hear your track</div>
            </div>
          </div>
        </aside>
      </div>
    </ThemedStudioShell>
  );
}
