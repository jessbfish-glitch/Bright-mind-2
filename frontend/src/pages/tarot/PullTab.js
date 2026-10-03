/**
 * PullTab — draw a shuffled spread and get an AI reading.
 * On submit, creates a `tarot` conversation and navigates to /c/:id where the
 * user can chat back-and-forth and edit assistant messages.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Wand2, ChevronRight, Sparkles, Plus, Minus, RefreshCw, Moon, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import TarotCard from '@/components/TarotCard';
import { TarotAPI, ConvAPI, SpreadsAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';
import { VOICE_LABELS } from './voices';

const CUSTOM_ID = 'custom';
const clampCustomCount = (n) => Math.max(1, Math.min(21, Number(n) || 1));
// Local fallback only — the primary source of truth is the backend so saved
// spreads follow the user across devices.
const SAVED_SPREADS_KEY = 'bm-tarot-saved-spreads';

// Shadow pull now pairs ONE shadow card with EVERY drawn position (not a
// single shadow card for the whole spread) — e.g. a 3-card spread becomes
// 6 cards: Past, Past · Shadow, Present, Present · Shadow, Future, Future ·
// Shadow. Interleaving (rather than appending all shadows at the end) keeps
// each pair adjacent in spread order, which is also the order the backend
// reads them in — that adjacency is what makes the AI actually treat them
// as a pair instead of losing the lone "Shadow" card into the closing
// synthesis section.
function shadowPositionFor(p) {
  return {
    name: `${p.name} \u00b7 Shadow`,
    meaning: `The hidden influence beneath "${p.name}" \u2014 what's unconscious, blocked, or not yet seen specifically about that position. Read it paired with the "${p.name}" card right before it.`,
    card_id: '',
    reversed: null,
    _shadow: true,
  };
}

function loadLocalSpreads() {
  try {
    const raw = localStorage.getItem(SAVED_SPREADS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) { logSwallowed('PullTab: parse local spreads', err); return []; }
}
function persistLocalSpreads(list) {
  try { localStorage.setItem(SAVED_SPREADS_KEY, JSON.stringify(list)); }
  catch (err) { logSwallowed('PullTab: persist local spreads', err); }
}

export default function PullTab({ learn, loading, voice }) {
  const nav = useNavigate();
  const [spreadId, setSpreadId] = useState('three_card');
  const [question, setQuestion] = useState('');
  const [allowReversed, setAllowReversed] = useState(true);
  const [drawn, setDrawn] = useState(null);
  const [drawing, setDrawing] = useState(false);
  const [reading, setReading] = useState(false);

  // ── Custom spread state ────────────────────────────────────────────────
  const [customCount, setCustomCount] = useState(3);
  const [customPositions, setCustomPositions] = useState([
    { name: 'Past',    meaning: 'What has been shaping you leading into this.',   card_id: '', reversed: null },
    { name: 'Present', meaning: 'Where you actually stand right now.',            card_id: '', reversed: null },
    { name: 'Future',  meaning: 'What is emerging if you keep this trajectory.',  card_id: '', reversed: null },
  ]);
  // Visual layout for the drawn cards. Purely cosmetic — backend is unaware.
  const [customLayout, setCustomLayout] = useState('row');
  // Shadow pull — adds an extra "Shadow" card position on ANY spread when on.
  const [shadowPull, setShadowPull] = useState(false);
  // Saved custom spread templates (localStorage-backed).
  const [savedSpreads, setSavedSpreads] = useState(() => loadLocalSpreads());

  // Cloud-sync saved spreads on mount. If the server has any, they win;
  // otherwise fall back to whatever was cached locally (previous device / offline).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await SpreadsAPI.list();
        if (!alive) return;
        const cloud = data.spreads || [];
        if (cloud.length > 0) {
          setSavedSpreads(cloud);
          persistLocalSpreads(cloud);
        }
      } catch (err) { logSwallowed('PullTab: cloud spreads fetch (offline/logged out)', err); }
    })();
    return () => { alive = false; };
  }, []);

  // Flat list of every card (majors + minors) for the manual-pick dropdown.
  const allCards = useMemo(() => {
    if (!learn) return [];
    return [...(learn.majors || []), ...(learn.minors || [])];
  }, [learn]);

  const setCustomCountSafe = (n) => {
    const next = clampCustomCount(n);
    setCustomCount(next);
    setCustomPositions((prev) => {
      const copy = [...prev];
      while (copy.length < next) copy.push({ name: `Position ${copy.length + 1}`, meaning: '', card_id: '', reversed: null });
      copy.length = next;
      return copy;
    });
    setDrawn(null);
  };
  const updateCustomPos = (i, key, value) => {
    setCustomPositions((prev) => prev.map((p, j) => (j === i ? { ...p, [key]: value } : p)));
    setDrawn(null);
  };

  const spread = useMemo(
    () => (spreadId === CUSTOM_ID
      ? { id: CUSTOM_ID, name: 'Custom', count: customCount, best_for: 'Your own layout.' }
      : learn?.spreads?.find((s) => s.id === spreadId)),
    [learn, spreadId, customCount]
  );
  // Shadow pull doubles the actual number of cards drawn (one shadow per
  // position) — surfaced in the "Draw N cards" button so it's never a surprise.
  const effectiveDrawCount = (spread?.count || 0) * (shadowPull ? 2 : 1);

  const doDraw = async () => {
    setDrawing(true);
    try {
      if (spreadId === CUSTOM_ID) {
        for (const [i, p] of customPositions.entries()) {
          if (!p.name?.trim()) {
            toast.error(`Position #${i + 1} needs a name`);
            setDrawing(false);
            return;
          }
        }
        // Append a shadow position if enabled.
        const finalPositions = shadowPull
          ? customPositions.flatMap((p) => [p, shadowPositionFor(p)])
          : customPositions;
        const finalCount = finalPositions.length;
        const { data } = await TarotAPI.drawCustom(finalCount, finalPositions, allowReversed);
        setDrawn(data);
      } else {
        // Preset spread. Shadow pull is applied via the custom endpoint so we can
        // inject one paired shadow position per drawn card without changing the
        // backend preset payload.
        if (shadowPull) {
          const preset = learn?.spreads?.find((s) => s.id === spreadId);
          const presetPositions = (preset?.positions || []).map((p) => ({
            name: p.name,
            meaning: p.meaning || p.description || p.name,
          }));
          if (presetPositions.length === 0) {
            const { data } = await TarotAPI.draw(spreadId, allowReversed);
            setDrawn(data);
          } else {
            const finalPositions = presetPositions.flatMap((p) => [p, shadowPositionFor(p)]);
            const { data } = await TarotAPI.drawCustom(finalPositions.length, finalPositions, allowReversed);
            // Overwrite spread label so the UI still shows the preset name.
            setDrawn({ ...data, spread: { ...data.spread, name: (preset?.name || spread?.name || 'Reading') + ' + Shadow' } });
          }
        } else {
          const { data } = await TarotAPI.draw(spreadId, allowReversed);
          setDrawn(data);
        }
      }
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not draw cards');
    } finally {
      setDrawing(false);
    }
  };

  // Save the current custom spread configuration as a reusable template.
  const saveCurrentSpread = async () => {
    if (spreadId !== CUSTOM_ID) {
      toast.error('Switch to Custom spread first to save a template');
      return;
    }
    const name = window.prompt('Name this spread:', `My spread (${customCount})`);
    if (!name || !name.trim()) return;
    const template = {
      id: `sp-${Date.now()}`,
      name: name.trim(),
      count: customCount,
      positions: customPositions,
      layout: customLayout,
      shadow: shadowPull,
    };
    // Optimistic local update + persist to the cloud.
    const next = [template, ...savedSpreads.filter((s) => s.id !== template.id)].slice(0, 50);
    setSavedSpreads(next);
    persistLocalSpreads(next);
    try {
      const { data: saved } = await SpreadsAPI.save(template);
      // Refresh the entry with server-normalized shape (id / created_at).
      setSavedSpreads((prev) => {
        const merged = [saved, ...prev.filter((s) => s.id !== saved.id && s.id !== template.id)].slice(0, 50);
        persistLocalSpreads(merged);
        return merged;
      });
      toast.success(`Saved “${saved.name}” to cloud`);
    } catch (e) {
      toast.error('Saved locally only — cloud sync failed');
    }
  };

  const loadSavedSpread = (tpl) => {
    setSpreadId(CUSTOM_ID);
    setCustomCount(tpl.count);
    setCustomPositions(tpl.positions || []);
    setCustomLayout(tpl.layout || 'row');
    setShadowPull(!!tpl.shadow);
    setDrawn(null);
    toast.success(`Loaded “${tpl.name}”`);
  };

  const removeSavedSpread = async (id) => {
    const next = savedSpreads.filter((s) => s.id !== id);
    setSavedSpreads(next);
    persistLocalSpreads(next);
    try { await SpreadsAPI.remove(id); } catch (err) { logSwallowed('PullTab: remove cloud spread (offline)', err); }
  };

  const doRead = async () => {
    if (!drawn) return;
    setReading(true);
    try {
      const title = question.trim().slice(0, 60) || `${spread?.name || 'Tarot'} reading`;
      const { data: conv } = await ConvAPI.create(title, 'tarot');
      // IMPORTANT: use the spread id the draw actually resolved to, not the
      // preset `spreadId` state. When Shadow Pull is on for a preset spread,
      // doDraw fetches the shadow-expanded cards via /tarot/draw_custom,
      // which always comes back with spread.id === 'custom' (since the card
      // count no longer matches the preset's fixed count). Sending the stale
      // preset id here would make the backend validate against the preset's
      // original count and 400 with "Spread expects N cards, got M".
      const effectiveSpreadId = drawn?.spread?.id || spreadId;
      const { data: read } = await TarotAPI.read(conv.id, {
        spread_id: effectiveSpreadId,
        drawn: drawn.cards,
        question: question.trim(),
        voice,
        model: 'gpt-5.1',
      });
      if (!read?.assistant?.id) throw new Error('No reading returned');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Reading failed');
      setReading(false);
    }
  };

  // Memoize the transformed cards so TarotCard's `card` prop reference is stable
  // across re-renders (and only changes when a new draw arrives).
  const drawnCardsForRender = useMemo(() => {
    if (!drawn?.cards) return [];
    return drawn.cards.map((c) => ({
      key: `${c.position}-${c.card_id}`,
      card: {
        id: c.card_id, name: c.name, image_url: c.image_url,
        suit: c.suit, arcana: c.arcana, number: c.number,
        upright: c.upright_keywords, reversed: c.reversed_keywords,
      },
      reversed: c.reversed,
      position: c.position_name,
      testid: `pull-card-${c.position}`,
    }));
  }, [drawn]);

  if (loading || !learn) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <Card className="lg:col-span-1" data-testid="pull-form">
        <CardHeader>
          <CardTitle className="font-display text-xl">Set the question</CardTitle>
          <CardDescription>Pick a spread, ask an open question, draw.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Spread</label>
            <Select value={spreadId} onValueChange={(v) => { setSpreadId(v); setDrawn(null); }}>
              <SelectTrigger data-testid="pull-spread-select"><SelectValue /></SelectTrigger>
              <SelectContent>
                {learn.spreads.map((s) => (
                  <SelectItem key={s.id} value={s.id} data-testid={`pull-spread-option-${s.id}`}>
                    {s.name} ({s.count})
                  </SelectItem>
                ))}
                <SelectItem key={CUSTOM_ID} value={CUSTOM_ID} data-testid="pull-spread-option-custom">
                  ✦ Custom (you define positions)
                </SelectItem>
              </SelectContent>
            </Select>
            {spread && spreadId !== CUSTOM_ID && (
              <p className="mt-1.5 text-[11px] text-muted-foreground leading-snug">{spread.best_for}</p>
            )}
            {spreadId === CUSTOM_ID && (
              <p className="mt-1.5 text-[11px] text-muted-foreground leading-snug">
                Choose how many cards to pull and label what each one is asking.
              </p>
            )}
          </div>

          {/* Custom spread editor */}
          {spreadId === CUSTOM_ID && (
            <div className="space-y-3 rounded-lg border border-border p-3" data-testid="pull-custom-editor">
              <div className="flex items-center justify-between">
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Cards</label>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7"
                    onClick={() => setCustomCountSafe(customCount - 1)}
                    disabled={customCount <= 1}
                    data-testid="pull-custom-count-dec"
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <Input
                    type="number"
                    min={1}
                    max={21}
                    value={customCount}
                    onChange={(e) => setCustomCountSafe(e.target.value)}
                    className="h-7 w-14 text-center text-sm"
                    data-testid="pull-custom-count-input"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-7 w-7"
                    onClick={() => setCustomCountSafe(customCount + 1)}
                    disabled={customCount >= 21}
                    data-testid="pull-custom-count-inc"
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {customPositions.map((p, i) => (
                  <div key={i} className="space-y-1 rounded-md bg-muted/40 p-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-muted-foreground w-6">#{i + 1}</span>
                      <Input
                        value={p.name}
                        onChange={(e) => updateCustomPos(i, 'name', e.target.value)}
                        placeholder={`Position ${i + 1} name`}
                        className="h-7 text-sm flex-1"
                        data-testid={`pull-custom-name-${i}`}
                      />
                    </div>
                    <Textarea
                      value={p.meaning}
                      onChange={(e) => updateCustomPos(i, 'meaning', e.target.value)}
                      placeholder="What is this position telling you? e.g. 'What I need to release'"
                      rows={2}
                      className="text-xs resize-none"
                      data-testid={`pull-custom-meaning-${i}`}
                    />
                    <div className="flex items-center gap-1.5">
                      <Select
                        value={p.card_id || '__random__'}
                        onValueChange={(v) => updateCustomPos(i, 'card_id', v === '__random__' ? '' : v)}
                      >
                        <SelectTrigger className="h-7 text-xs flex-1" data-testid={`pull-custom-card-${i}`}>
                          <SelectValue placeholder="Random draw" />
                        </SelectTrigger>
                        <SelectContent className="max-h-72">
                          <SelectItem value="__random__">🎲 Random draw</SelectItem>
                          {allCards.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <button
                        type="button"
                        onClick={() => updateCustomPos(i, 'reversed', p.reversed ? false : true)}
                        className={`h-7 shrink-0 rounded-md border px-2 text-[10px] uppercase tracking-wider transition-colors ${
                          p.reversed
                            ? 'bg-[hsl(var(--pop-red))] text-white border-[hsl(var(--pop-red))]'
                            : 'border-border text-muted-foreground hover:border-[hsl(var(--pop-red))]/60'
                        }`}
                        title="Force this card reversed"
                        data-testid={`pull-custom-reversed-${i}`}
                      >
                        {p.reversed ? 'Rx' : '↑'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {/* Layout picker — how the drawn cards visually lay out */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <label className="text-[11px] uppercase tracking-wider text-muted-foreground">Layout</label>
                <Select value={customLayout} onValueChange={setCustomLayout}>
                  <SelectTrigger className="h-7 w-28 text-xs" data-testid="pull-custom-layout">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="row">Row</SelectItem>
                    <SelectItem value="grid">Grid</SelectItem>
                    <SelectItem value="cross">Cross</SelectItem>
                    <SelectItem value="circle">Circle</SelectItem>
                    <SelectItem value="pyramid">Pyramid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <div>
            <label className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5 block">Your question</label>
            <Textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="E.g. What does the next step in this project actually require of me?"
              rows={4}
              data-testid="pull-question-input"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">Open questions read better than yes/no.</p>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-2.5">
            <div className="text-sm">
              <div className="font-medium">Allow reversed cards</div>
              <div className="text-[11px] text-muted-foreground">Adds nuance: blocked, internal, emerging shadow.</div>
            </div>
            <Switch
              checked={allowReversed}
              onCheckedChange={(v) => { setAllowReversed(v); setDrawn(null); }}
              data-testid="pull-allow-reversed"
            />
          </div>

          {/* Shadow pull toggle — works on preset OR custom spreads */}
          <div
            className="flex items-center justify-between rounded-lg border p-2.5"
            style={{ borderColor: shadowPull ? 'hsl(var(--pop-red))' : undefined }}
          >
            <div className="text-sm min-w-0">
              <div className="font-medium flex items-center gap-1.5">
                <Moon className="h-3.5 w-3.5" /> Shadow pull
              </div>
              <div className="text-[11px] text-muted-foreground leading-snug">
                Pairs a shadow card with EVERY card you draw — one main + one shadow per position, each read individually.
              </div>
            </div>
            <Switch
              checked={shadowPull}
              onCheckedChange={(v) => { setShadowPull(v); setDrawn(null); }}
              data-testid="pull-shadow-pull"
            />
          </div>

          {/* Save + load spread templates (custom mode only for save; load anywhere) */}
          <div className="space-y-2 rounded-lg border border-border p-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Saved spreads</div>
              {spreadId === CUSTOM_ID && (
                <button
                  type="button"
                  onClick={saveCurrentSpread}
                  className="text-[11px] uppercase tracking-wider text-[hsl(var(--gold-bright))] hover:underline inline-flex items-center gap-1"
                  data-testid="pull-save-spread"
                >
                  <Save className="h-3 w-3" /> Save this
                </button>
              )}
            </div>
            {savedSpreads.length === 0 ? (
              <p className="text-[11px] text-muted-foreground italic">
                {spreadId === CUSTOM_ID
                  ? 'No saved templates yet. Configure your positions and tap “Save this”.'
                  : 'Switch to Custom to save your own spread template.'}
              </p>
            ) : (
              <div className="max-h-40 overflow-y-auto space-y-1">
                {savedSpreads.map((t) => (
                  <div key={t.id} className="flex items-center gap-1 group">
                    <button
                      type="button"
                      onClick={() => loadSavedSpread(t)}
                      className="flex-1 text-left px-2 py-1.5 rounded-md hover:bg-secondary text-sm transition-colors"
                      data-testid={`pull-saved-load-${t.id}`}
                    >
                      <span className="font-medium">{t.name}</span>
                      <span className="ml-2 text-[10px] text-muted-foreground uppercase tracking-wider">
                        {t.count} · {t.layout}{t.shadow ? ' · shadow' : ''}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSavedSpread(t.id)}
                      className="opacity-60 hover:opacity-100 hover:text-[hsl(var(--pop-red))] p-1"
                      aria-label={`Delete ${t.name}`}
                      data-testid={`pull-saved-remove-${t.id}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <Button
            onClick={doDraw}
            disabled={drawing}
            className="w-full bm-gold-shimmer-bg text-black gap-2 h-11"
            data-testid="pull-draw-button"
          >
            {drawing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {drawing ? 'Shuffling…' : drawn ? 'Draw again' : `Draw ${effectiveDrawCount || ''} cards`}
          </Button>
          {drawn && (
            <Button
              onClick={doRead}
              disabled={reading}
              className="w-full bg-[hsl(var(--pop-red))] text-white hover:bg-[hsl(var(--pop-red))]/90 gap-2 h-11"
              data-testid="pull-read-button"
            >
              {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
              {reading ? 'Reading…' : `Interpret with ${VOICE_LABELS[voice]?.split(' / ')[0] || 'AI'}`}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2" data-testid="pull-preview">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="font-display text-xl">The pull</CardTitle>
            <CardDescription>
              {drawn ? `${drawn.spread.name} · ${drawn.cards.length} cards drawn` : 'Your draw will appear here.'}
            </CardDescription>
          </div>
          {drawn && (
            <Button
              variant="outline"
              size="sm"
              onClick={doDraw}
              disabled={drawing}
              className="gap-1.5"
              data-testid="pull-shuffle-again"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Shuffle
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!drawn && (
            <div className="rounded-2xl border-2 border-dashed border-border p-10 text-center text-muted-foreground">
              <Moon className="h-7 w-7 mx-auto mb-2" />
              <p className="text-sm">Pick a spread, set your question, then draw.</p>
            </div>
          )}
          {drawn && (
            <div
              className={
                spreadId === CUSTOM_ID
                  ? {
                      row:     'flex flex-nowrap gap-3 justify-start overflow-x-auto pb-3 bm-scroll',
                      grid:    'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5 justify-items-center',
                      cross:   'grid grid-cols-3 gap-3 justify-items-center max-w-lg mx-auto items-center pull-cross',
                      circle:  'relative mx-auto pull-circle',
                      pyramid: 'flex flex-col items-center gap-3 pull-pyramid',
                    }[customLayout] || 'flex flex-wrap gap-4 sm:gap-5 justify-center'
                  : 'flex flex-wrap gap-4 sm:gap-5 justify-center'
              }
              data-testid="pull-preview-layout"
              data-layout={spreadId === CUSTOM_ID ? customLayout : 'default'}
              style={
                spreadId === CUSTOM_ID && customLayout === 'circle'
                  ? { width: 'min(480px, 100%)', aspectRatio: '1 / 1' }
                  : undefined
              }
            >
              {drawnCardsForRender.map((row, i) => {
                // For circle layout, compute angular position so cards fan around a ring.
                let posStyle;
                if (spreadId === CUSTOM_ID && customLayout === 'circle') {
                  const n = drawnCardsForRender.length;
                  const angle = (i / n) * Math.PI * 2 - Math.PI / 2; // start at top
                  const r = 42; // % of container
                  const x = 50 + r * Math.cos(angle);
                  const y = 50 + r * Math.sin(angle);
                  posStyle = {
                    position: 'absolute',
                    left: `${x}%`,
                    top:  `${y}%`,
                    transform: 'translate(-50%, -50%)',
                  };
                }
                return (
                  <div key={row.key} style={posStyle}>
                    <TarotCard
                      card={row.card}
                      reversed={row.reversed}
                      position={row.position}
                      size="md"
                      testid={row.testid}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
