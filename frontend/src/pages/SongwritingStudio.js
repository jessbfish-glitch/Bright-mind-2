import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Music, Feather, ArrowLeft, Loader2, Wand2, BookOpen, Mic,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { SongwritingAPI, ConvAPI } from '@/lib/api';

const NONE = '__none__';

export default function SongwritingStudio() {
  const nav = useNavigate();
  const [tab, setTab] = useState('lyrics');
  const [opts, setOpts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    SongwritingAPI.options()
      .then(({ data }) => { if (alive) setOpts(data); })
      .catch(() => { if (alive) toast.error('Could not load songwriting options'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="h-14 border-b border-border bg-card/80 backdrop-blur sticky top-0 z-30 flex items-center px-4 sm:px-6 gap-3">
        <Button
          variant="ghost" size="sm"
          onClick={() => nav('/')}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
          data-testid="songwriting-back-button"
        >
          <ArrowLeft className="h-4 w-4" /> Studios
        </Button>
        <div className="flex items-center gap-2 ml-2">
          <span className="h-8 w-8 rounded-lg bg-[hsl(var(--pop-red))] text-white flex items-center justify-center shadow-md ring-1 ring-black/10">
            <Music className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Songwriting Studio</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Poetry · Lyrics
            </div>
          </div>
        </div>
      </header>

      <section className="max-w-5xl mx-auto px-5 sm:px-8 pt-8 pb-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card border-2 border-[hsl(var(--pop-red))]/50 text-[11px] text-[hsl(var(--pop-red))] mb-4 tracking-[0.18em] uppercase font-medium">
          <Music className="h-3 w-3" /> Songwriting
        </div>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.05] mb-2">
          Write <span className="bm-gold-text italic">words</span> that hit.
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
          Pick poetry (with a full form library) or lyrics (with genre · era · mood · structure · reference song). Then refine with one-click transforms: modernize with current slang, shorten, swap eras, swap genres, more dramatic, calm-aggressive, and more.
        </p>
      </section>

      <section className="max-w-5xl mx-auto px-5 sm:px-8 pb-16">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-2 w-full max-w-md mb-6" data-testid="songwriting-tabs">
            <TabsTrigger value="lyrics" data-testid="songwriting-tab-lyrics" className="gap-1.5">
              <Music className="h-3.5 w-3.5" /> Lyrics
            </TabsTrigger>
            <TabsTrigger value="poetry" data-testid="songwriting-tab-poetry" className="gap-1.5">
              <Feather className="h-3.5 w-3.5" /> Poetry
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lyrics" className="m-0">
            <LyricsForm opts={opts} loading={loading} />
          </TabsContent>
          <TabsContent value="poetry" className="m-0">
            <PoetryForm opts={opts} loading={loading} />
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}

// ─── LYRICS ───────────────────────────────────────────────────────────────
function LyricsForm({ opts, loading }) {
  const nav = useNavigate();
  const [text, setText] = useState('');
  const [structureId, setStructureId] = useState(NONE);
  const [genreId, setGenreId] = useState(NONE);
  const [eraId, setEraId] = useState(NONE);
  const [moodId, setMoodId] = useState(NONE);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!text.trim() && genreId === NONE && structureId === NONE) {
      toast.error('Describe the song or pick at least a genre/structure');
      return;
    }
    setBusy(true);
    try {
      const title = text.trim().slice(0, 60) || 'Song';
      const { data: conv } = await ConvAPI.create(title, 'songwriting');
      const { data: out } = await SongwritingAPI.write(conv.id, {
        kind: 'lyrics',
        text: text.trim(),
        structure_id: structureId !== NONE ? structureId : null,
        genre_id: genreId !== NONE ? genreId : null,
        era_id: eraId !== NONE ? eraId : null,
        mood_id: moodId !== NONE ? moodId : null,
        reference_lyrics: reference.trim() || null,
        model: 'gpt-5.1',
      });
      if (!out?.assistant?.id) throw new Error('No lyrics returned');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Songwriting failed');
      setBusy(false);
    }
  };

  if (loading || !opts) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-2" data-testid="lyrics-form">
        <CardHeader>
          <CardTitle className="font-display text-xl">The song</CardTitle>
          <CardDescription>Tell me what the song is about. The more specific, the better.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'e.g. "A breakup song about realizing your ex was right all along, set on a Sunday morning drive."'}
            rows={5}
            data-testid="lyrics-text-input"
          />
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Reference song / lyric snippet (optional)
            </label>
            <Textarea
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={'Paste a few lines from a song whose vibe you want to match (cadence, line length, rhyme density). The AI will match the texture without copying.'}
              rows={4}
              data-testid="lyrics-reference-input"
            />
          </div>
          <Button
            onClick={submit}
            disabled={busy}
            className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11"
            data-testid="lyrics-submit"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {busy ? 'Writing…' : 'Write the lyrics'}
          </Button>
        </CardContent>
      </Card>

      <Card data-testid="lyrics-params">
        <CardHeader>
          <CardTitle className="font-display text-xl">Style</CardTitle>
          <CardDescription>Set as many or as few as you want.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ParamSelect
            label="Structure"
            value={structureId}
            onChange={setStructureId}
            options={opts.lyrics_structures}
            testid="lyrics-select-structure"
            placeholder="AI picks for me"
          />
          <ParamSelect
            label="Genre"
            value={genreId}
            onChange={setGenreId}
            options={opts.genres}
            testid="lyrics-select-genre"
            placeholder="Any genre"
          />
          <ParamSelect
            label="Era"
            value={eraId}
            onChange={setEraId}
            options={opts.eras}
            testid="lyrics-select-era"
            placeholder="Today"
          />
          <ParamSelect
            label="Mood"
            value={moodId}
            onChange={setMoodId}
            options={opts.moods}
            testid="lyrics-select-mood"
            placeholder="No mood lock"
          />
          <div className="pt-2 text-[11px] text-muted-foreground space-y-1.5">
            <p className="leading-snug">After the first draft lands, you&apos;ll get one-click <strong>Transforms</strong>: modernize, shorten, swap eras, swap genres, more dramatic, calm-aggressive, and more.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── POETRY ───────────────────────────────────────────────────────────────
function PoetryForm({ opts, loading }) {
  const nav = useNavigate();
  const [text, setText] = useState('');
  const [formId, setFormId] = useState(NONE);
  const [eraId, setEraId] = useState(NONE);
  const [moodId, setMoodId] = useState(NONE);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!text.trim() && formId === NONE) {
      toast.error('Describe the poem or pick at least a form');
      return;
    }
    setBusy(true);
    try {
      const title = text.trim().slice(0, 60) || 'Poem';
      const { data: conv } = await ConvAPI.create(title, 'songwriting');
      const { data: out } = await SongwritingAPI.write(conv.id, {
        kind: 'poetry',
        text: text.trim(),
        form_id: formId !== NONE ? formId : null,
        era_id: eraId !== NONE ? eraId : null,
        mood_id: moodId !== NONE ? moodId : null,
        model: 'gpt-5.1',
      });
      if (!out?.assistant?.id) throw new Error('No poem returned');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Songwriting failed');
      setBusy(false);
    }
  };

  if (loading || !opts) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-2" data-testid="poetry-form">
        <CardHeader>
          <CardTitle className="font-display text-xl">The poem</CardTitle>
          <CardDescription>What is the poem about, who is it for, what should it do?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'e.g. "A poem to my late grandmother, about the smell of her kitchen, written in the form of a letter she\'ll never read."'}
            rows={6}
            data-testid="poetry-text-input"
          />
          <Button
            onClick={submit}
            disabled={busy}
            className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11"
            data-testid="poetry-submit"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Feather className="h-4 w-4" />}
            {busy ? 'Writing…' : 'Write the poem'}
          </Button>
        </CardContent>
      </Card>

      <Card data-testid="poetry-params">
        <CardHeader>
          <CardTitle className="font-display text-xl">Form & feel</CardTitle>
          <CardDescription>Pick a form, or let the poem find its own.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ParamSelect
            label="Form"
            value={formId}
            onChange={setFormId}
            options={opts.poetry_forms}
            testid="poetry-select-form"
            placeholder="Free verse / AI decides"
          />
          <ParamSelect
            label="Era"
            value={eraId}
            onChange={setEraId}
            options={opts.eras}
            testid="poetry-select-era"
            placeholder="Today"
          />
          <ParamSelect
            label="Mood"
            value={moodId}
            onChange={setMoodId}
            options={opts.moods}
            testid="poetry-select-mood"
            placeholder="No mood lock"
          />
        </CardContent>
      </Card>
    </div>
  );
}

// ─── shared select with "None" option ─────────────────────────────────────
function ParamSelect({ label, value, onChange, options, testid, placeholder }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">
        {label}
      </label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger data-testid={testid}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE} data-testid={`${testid}-none`}>{placeholder}</SelectItem>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id} data-testid={`${testid}-${o.id}`}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export { LyricsForm, PoetryForm };
