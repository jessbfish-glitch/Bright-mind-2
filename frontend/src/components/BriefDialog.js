import { useEffect, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

const AD_FORMATS = [
  'Headlines (3–5 options)',
  'Print / out-of-home (1 hero ad)',
  'Social caption (1 platform)',
  'Carousel (5 frames)',
  'Video script (15s)',
  'Video script (30s)',
  'Radio / audio spot (30s)',
  'Email campaign',
];

const AD_TONES = [
  'Punchy & confident',
  'Warm & story-driven',
  'Dry & witty',
  'Premium & restrained',
  'Earnest & cause-driven',
  'Playful & off-kilter',
];

const MV_GENRES = [
  'Pop', 'Hip-hop / Rap', 'R&B / Soul', 'Indie / Alt', 'Folk', 'Country',
  'Rock / Punk', 'Electronic / Dance', 'K-pop', 'Latin / Reggaeton', 'Jazz', 'Classical',
];

export default function BriefDialog({ open, onOpenChange, mode, onSubmit, sending }) {
  // Ad fields
  const [brand, setBrand] = useState('');
  const [product, setProduct] = useState('');
  const [audience, setAudience] = useState('');
  const [format, setFormat] = useState('');
  const [tone, setTone] = useState('');
  const [adNotes, setAdNotes] = useState('');

  // MV fields
  const [songTitle, setSongTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [genre, setGenre] = useState('');
  const [bpm, setBpm] = useState('');
  const [mood, setMood] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [mvNotes, setMvNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    // Reset on each open
    setBrand(''); setProduct(''); setAudience(''); setFormat(''); setTone(''); setAdNotes('');
    setSongTitle(''); setArtist(''); setGenre(''); setBpm(''); setMood(''); setLyrics(''); setMvNotes('');
  }, [open]);

  const isAd = mode === 'ad';
  const isMV = mode === 'music_video';

  const submit = (e) => {
    e?.preventDefault?.();
    if (isAd) {
      onSubmit && onSubmit({
        mode: 'ad',
        payload: {
          text: adNotes.trim() || 'Write me an ad based on the brief above.',
          brand: brand.trim(), product: product.trim(), audience: audience.trim(),
          format_hint: format, tone,
        },
      });
    } else if (isMV) {
      onSubmit && onSubmit({
        mode: 'music_video',
        payload: {
          text: mvNotes.trim() || 'Design the music video based on the brief above.',
          song_title: songTitle.trim(), artist: artist.trim(), genre, bpm: bpm.trim(),
          mood: mood.trim(), lyrics: lyrics.trim(),
        },
      });
    }
  };

  if (!isAd && !isMV) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0" data-testid="brief-dialog">
        <DialogHeader className="px-6 pt-6 pb-3 border-b border-border">
          <DialogTitle className="font-display text-xl flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[hsl(var(--gold-dark))] dark:text-[hsl(var(--gold-bright))]" />
            {isAd ? 'Creative brief — Ad' : 'Music video brief'}
          </DialogTitle>
          <DialogDescription>
            Fill in what you know. Everything is optional — leave blank fields for the AI to fill in.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex-1 overflow-y-auto bm-scroll px-6 py-5 space-y-4">
          {isAd && (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Brand</Label>
                  <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="e.g. Loon Hot Sauce" data-testid="brief-ad-brand" autoFocus />
                </div>
                <div>
                  <Label className="text-xs">Product / offer</Label>
                  <Input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="e.g. small-batch jalapeño sauce" data-testid="brief-ad-product" />
                </div>
              </div>
              <div>
                <Label className="text-xs">Target audience</Label>
                <Input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="e.g. foodie millennials who follow chef IG" data-testid="brief-ad-audience" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Format</Label>
                  <Select value={format} onValueChange={setFormat}>
                    <SelectTrigger data-testid="brief-ad-format"><SelectValue placeholder="Pick a format" /></SelectTrigger>
                    <SelectContent>
                      {AD_FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Tone</Label>
                  <Select value={tone} onValueChange={setTone}>
                    <SelectTrigger data-testid="brief-ad-tone"><SelectValue placeholder="Pick a tone" /></SelectTrigger>
                    <SelectContent>
                      {AD_TONES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Anything else / extra context</Label>
                <Textarea rows={3} value={adNotes} onChange={(e) => setAdNotes(e.target.value)}
                          placeholder="e.g. tagline is 'sting first, ask questions later'; we don’t want emojis…"
                          data-testid="brief-ad-notes" />
              </div>
            </>
          )}

          {isMV && (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Song title</Label>
                  <Input value={songTitle} onChange={(e) => setSongTitle(e.target.value)} placeholder="e.g. Static Hours" data-testid="brief-mv-title" autoFocus />
                </div>
                <div>
                  <Label className="text-xs">Artist</Label>
                  <Input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="e.g. June Slate" data-testid="brief-mv-artist" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Genre</Label>
                  <Select value={genre} onValueChange={setGenre}>
                    <SelectTrigger data-testid="brief-mv-genre"><SelectValue placeholder="Pick a genre" /></SelectTrigger>
                    <SelectContent>
                      {MV_GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">BPM / tempo</Label>
                  <Input value={bpm} onChange={(e) => setBpm(e.target.value)} placeholder="e.g. 92" data-testid="brief-mv-bpm" />
                </div>
              </div>
              <div>
                <Label className="text-xs">Mood / vibe</Label>
                <Input value={mood} onChange={(e) => setMood(e.target.value)}
                       placeholder="e.g. melancholy, rain on neon, 3 a.m. convenience store"
                       data-testid="brief-mv-mood" />
              </div>
              <div>
                <Label className="text-xs">Lyrics (paste any verse / chorus)</Label>
                <Textarea rows={5} value={lyrics} onChange={(e) => setLyrics(e.target.value)}
                          placeholder="Paste lyrics here, or leave blank."
                          data-testid="brief-mv-lyrics" />
              </div>
              <div>
                <Label className="text-xs">Anything else / extra context</Label>
                <Textarea rows={3} value={mvNotes} onChange={(e) => setMvNotes(e.target.value)}
                          placeholder="e.g. single-take video; no human dancers; protagonist is a black cat…"
                          data-testid="brief-mv-notes" />
              </div>
            </>
          )}
        </form>

        <DialogFooter className="px-6 py-4 border-t border-border">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={sending} data-testid="brief-cancel-button">
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
          <Button onClick={submit} disabled={sending} className="bm-gold-shimmer-bg text-black" data-testid="brief-submit-button">
            <Send className="h-4 w-4 mr-2" /> {isAd ? 'Write the ad' : 'Design the MV'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
