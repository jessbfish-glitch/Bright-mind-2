/**
 * CustomBoardTab — "The Velvet Board": a freeform, drag-and-drop tarot
 * spread builder. Positions are draggable markers placed anywhere on a
 * velvet + gold-embroidery surface (see App.css `.bm-velvet-board`). Each
 * marker can carry a typed question/label, an optional pinned card, and a
 * reversed flag. Supports the same Shadow Pull concept as the Pull tab
 * (one paired shadow card per position) and reuses the same cloud-synced
 * saved-spread templates.
 *
 * This is purely additive — the existing simpler text-form "Custom"
 * spread editor inside the Pull tab is untouched.
 */
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Plus, Sparkles, Save, FolderOpen, Play, GripVertical, Pin, RotateCcw,
  X, Trash2, Check, Loader2, Hand, Shuffle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectLabel, SelectItem,
} from '@/components/ui/select';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter,
} from '@/components/ui/sheet';
import { TarotAPI, ConvAPI, SpreadsAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

const SAVED_SPREADS_KEY = 'bm-tarot-saved-spreads'; // shared with PullTab

function genId() {
  return `pos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

function loadLocalSpreads() {
  try { const raw = localStorage.getItem(SAVED_SPREADS_KEY); return raw ? JSON.parse(raw) : []; }
  catch (err) { logSwallowed('CustomBoardTab: parse local spreads', err); return []; }
}
function persistLocalSpreads(list) {
  try { localStorage.setItem(SAVED_SPREADS_KEY, JSON.stringify(list)); }
  catch (err) { logSwallowed('CustomBoardTab: persist local spreads', err); }
}

// A gentle default constellation for new positions — 3 spread across the
// board so the very first "Add position" clicks don't stack on the center.
const DEFAULT_SPOTS = [
  { x: 28, y: 32 }, { x: 72, y: 32 }, { x: 50, y: 62 },
  { x: 22, y: 68 }, { x: 78, y: 68 }, { x: 50, y: 18 },
];

// Lay out positions that have no saved x/y (legacy simple templates from
// the Pull tab) in a soft ellipse so they still render sensibly here.
function withAutoLayout(positions) {
  const n = positions.length;
  return positions.map((p, i) => {
    if (typeof p.x === 'number' && typeof p.y === 'number') return p;
    const angle = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2;
    return {
      ...p,
      x: clamp(50 + 32 * Math.cos(angle), 8, 92),
      y: clamp(50 + 30 * Math.sin(angle), 8, 92),
    };
  });
}

function shadowPositionFor(p) {
  return {
    name: `${p.label} \u00b7 Shadow`,
    meaning: `The hidden influence beneath "${p.label}" \u2014 what's unconscious, blocked, or not yet seen specifically about that position. Read it paired with the "${p.label}" card right before it.`,
    card_id: '',
    reversed: null,
  };
}

// A handful of fixed twinkle positions — purely decorative, CSS-animated.
const TWINKLES = [
  { x: 8, y: 14 }, { x: 92, y: 10 }, { x: 15, y: 85 }, { x: 88, y: 80 },
  { x: 50, y: 6 }, { x: 4, y: 50 }, { x: 96, y: 46 }, { x: 60, y: 92 },
];

export default function CustomBoardTab({ learn, voice = 'mystical' }) {
  const nav = useNavigate();
  const boardRef = useRef(null);

  const [positions, setPositions] = useState([]);
  const [shadowPull, setShadowPull] = useState(false);
  const [question, setQuestion] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [savedSpreads, setSavedSpreads] = useState(() => loadLocalSpreads());
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);

  const dragMeta = useRef({ id: null, startX: 0, startY: 0, moved: false });
  const rafRef = useRef(null);
  const pendingRef = useRef(null);

  // Cloud-sync saved spreads (same store the Pull tab writes to).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await SpreadsAPI.list();
        if (!alive) return;
        const cloud = data.spreads || [];
        if (cloud.length > 0) { setSavedSpreads(cloud); persistLocalSpreads(cloud); }
      } catch (err) { logSwallowed('CustomBoardTab: cloud spreads fetch (offline)', err); }
    })();
    return () => { alive = false; };
  }, []);

  const allCards = useMemo(() => {
    if (!learn) return [];
    return [...(learn.majors || []), ...(learn.minors || [])];
  }, [learn]);
  const cardsById = useMemo(() => {
    const m = new Map();
    allCards.forEach((c) => m.set(c.id, c));
    return m;
  }, [allCards]);

  const selected = positions.find((p) => p.id === selectedId) || null;

  const configuredCount = positions.filter((p) => p.label?.trim()).length;
  const canStart = configuredCount > 0 && configuredCount === positions.length;

  // ── Add / update / remove positions ──────────────────────────────────
  const addPosition = () => {
    const spot = DEFAULT_SPOTS[positions.length % DEFAULT_SPOTS.length];
    const jitter = () => (Math.random() * 10 - 5);
    const id = genId();
    const next = {
      id,
      label: `Position ${positions.length + 1}`,
      question: '',
      cardId: '',
      reversed: false,
      x: clamp(spot.x + jitter(), 8, 92),
      y: clamp(spot.y + jitter(), 10, 90),
    };
    setPositions((prev) => [...prev, next]);
    setSelectedId(id);
  };

  const updatePosition = (id, patch) => {
    setPositions((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePosition = (id) => {
    setPositions((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const clearBoard = () => {
    setPositions([]);
    setSelectedId(null);
  };

  // ── Pointer-based freeform dragging ──────────────────────────────────
  const scheduleMove = useCallback((id, x, y) => {
    pendingRef.current = { id, x, y };
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const p = pendingRef.current;
      pendingRef.current = null;
      if (!p) return;
      setPositions((prev) => prev.map((m) => (m.id === p.id ? { ...m, x: p.x, y: p.y } : m)));
    });
  }, []);

  const onMarkerPointerDown = (e, id) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragMeta.current = { id, startX: e.clientX, startY: e.clientY, moved: false };
    setDraggingId(id);
  };

  const onMarkerPointerMove = (e, id) => {
    if (dragMeta.current.id !== id || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    if (!dragMeta.current.moved) {
      const dx = Math.abs(e.clientX - dragMeta.current.startX);
      const dy = Math.abs(e.clientY - dragMeta.current.startY);
      if (dx > 6 || dy > 6) dragMeta.current.moved = true;
      else return;
    }
    const xPct = clamp(((e.clientX - rect.left) / rect.width) * 100, 6, 94);
    const yPct = clamp(((e.clientY - rect.top) / rect.height) * 100, 7, 93);
    scheduleMove(id, xPct, yPct);
  };

  const onMarkerPointerUp = (e, id) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const wasDrag = dragMeta.current.moved;
    dragMeta.current = { id: null, startX: 0, startY: 0, moved: false };
    setDraggingId(null);
    if (!wasDrag) setSelectedId(id); // a clean tap (no drag) opens the inspector
  };

  // ── Templates ─────────────────────────────────────────────────────────
  const saveAsTemplate = async () => {
    if (positions.length === 0) { toast.error('Add at least one position first'); return; }
    for (const [i, p] of positions.entries()) {
      if (!p.label?.trim()) { toast.error(`Position #${i + 1} needs a label`); return; }
    }
    const name = window.prompt('Name this board:', `My velvet board (${positions.length})`);
    if (!name || !name.trim()) return;
    setSaving(true);
    const body = {
      name: name.trim(),
      count: positions.length,
      positions: positions.map((p) => ({
        name: p.label.trim(),
        meaning: p.question || '',
        card_id: p.cardId || '',
        reversed: p.cardId ? p.reversed : null,
        x: p.x,
        y: p.y,
      })),
      layout: 'freeform',
      shadow: shadowPull,
    };
    try {
      const { data: saved } = await SpreadsAPI.save(body);
      const next = [saved, ...savedSpreads.filter((s) => s.id !== saved.id)].slice(0, 50);
      setSavedSpreads(next);
      persistLocalSpreads(next);
      toast.success(`Saved "${saved.name}" to cloud`);
    } catch {
      toast.error('Could not save — try again');
    } finally {
      setSaving(false);
    }
  };

  const loadTemplate = (tpl) => {
    const loaded = withAutoLayout((tpl.positions || []).map((p) => ({
      id: genId(),
      label: p.name || '',
      question: p.meaning || '',
      cardId: p.card_id || '',
      reversed: !!p.reversed,
      x: p.x,
      y: p.y,
    })));
    setPositions(loaded);
    setShadowPull(!!tpl.shadow);
    setTemplatesOpen(false);
    setSelectedId(null);
    toast.success(`Loaded "${tpl.name}"`);
  };

  const removeTemplate = async (id) => {
    const next = savedSpreads.filter((s) => s.id !== id);
    setSavedSpreads(next);
    persistLocalSpreads(next);
    try { await SpreadsAPI.remove(id); } catch (err) { logSwallowed('CustomBoardTab: remove cloud spread (offline)', err); }
  };

  // ── Start the actual reading ─────────────────────────────────────────
  const startReading = async () => {
    if (!canStart) { toast.error('Every position needs a label before you can read'); return; }
    setReading(true);
    try {
      const basePositions = positions.map((p) => ({
        name: p.label.trim(),
        meaning: p.question?.trim() || p.label.trim(),
        card_id: p.cardId || '',
        reversed: p.cardId ? p.reversed : null,
      }));
      const finalPositions = shadowPull
        ? basePositions.flatMap((p) => [p, shadowPositionFor({ label: p.name })])
        : basePositions;
      const { data: drawn } = await TarotAPI.drawCustom(finalPositions.length, finalPositions, true);
      const title = question.trim().slice(0, 60) || 'Custom board reading';
      const { data: conv } = await ConvAPI.create(title, 'tarot');
      const { data: read } = await TarotAPI.read(conv.id, {
        spread_id: drawn?.spread?.id || 'custom',
        drawn: drawn.cards,
        question: question.trim(),
        voice,
        model: 'gpt-5.1',
      });
      if (!read?.assistant?.id) throw new Error('No reading returned');
      nav(`/c/${conv.id}`);
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Reading failed — try again');
      setReading(false);
    }
  };

  return (
    <div className="space-y-4 pb-24 md:pb-6" data-testid="custom-board-page">
      {/* ── Reading setup: overall question + shadow pull ─────────────── */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{ borderColor: 'var(--studio-border)', background: 'color-mix(in oklab, var(--studio-surface) 60%, transparent)' }}
      >
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="What do you want this reading to answer? (optional)"
          className="min-h-[52px] resize-none text-sm"
          data-testid="custom-board-question-textarea"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none" htmlFor="custom-board-shadow-switch">
            <Shuffle className="h-3.5 w-3.5" style={{ color: 'var(--studio-accent)' }} />
            Shadow Pull — pair every position with a hidden shadow card
          </label>
          <Switch
            id="custom-board-shadow-switch"
            checked={shadowPull}
            onCheckedChange={setShadowPull}
            data-testid="custom-board-shadow-pull-switch"
          />
        </div>
      </div>

      {/* ── Toolbar ─────────────────────────────────────────────────────── */}
      <div
        className="hidden md:flex items-center gap-2 rounded-2xl border p-2.5 sticky top-16 z-20 backdrop-blur-md flex-wrap"
        style={{ borderColor: 'var(--studio-border)', background: 'color-mix(in oklab, var(--studio-surface) 75%, transparent)' }}
        data-testid="custom-board-toolbar-desktop"
      >
        <Button size="sm" onClick={addPosition} className="gap-1.5 h-9" data-testid="custom-board-add-position-button" style={{ background: 'var(--studio-accent)', color: '#08120f' }}>
          <Plus className="h-4 w-4" /> Add position
        </Button>
        <Button size="sm" variant="outline" onClick={() => setTemplatesOpen(true)} className="gap-1.5 h-9" data-testid="custom-board-load-template-button">
          <FolderOpen className="h-4 w-4" /> Templates
        </Button>
        <Button size="sm" variant="outline" onClick={saveAsTemplate} disabled={saving} className="gap-1.5 h-9" data-testid="custom-board-save-template-button">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </Button>
        {positions.length > 0 && (
          <Button size="sm" variant="ghost" onClick={clearBoard} className="gap-1.5 h-9 text-muted-foreground" data-testid="custom-board-clear-button">
            <RotateCcw className="h-4 w-4" /> Clear
          </Button>
        )}
        <div className="ml-auto" />
        <Button
          size="sm"
          onClick={startReading}
          disabled={!canStart || reading}
          className="gap-1.5 h-9 font-semibold"
          data-testid="custom-board-start-reading-button"
          style={{ background: 'linear-gradient(120deg, var(--studio-accent), var(--studio-accent2))', color: '#08120f' }}
        >
          {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Start reading
        </Button>
      </div>

      {/* ── The velvet board ───────────────────────────────────────────── */}
      <div
        ref={boardRef}
        className="bm-velvet-board bm-noise relative overflow-hidden rounded-2xl border min-h-[58vh] md:min-h-[66vh]"
        style={{ borderColor: 'var(--studio-border)', boxShadow: '0 24px 80px rgba(0,0,0,0.55)' }}
        data-testid="custom-board-surface"
      >
        {TWINKLES.map((t, i) => (
          <span
            key={`${t.x}-${t.y}`}
            aria-hidden
            className="bm-sparkle absolute h-1 w-1 rounded-full pointer-events-none"
            style={{
              left: `${t.x}%`, top: `${t.y}%`,
              background: 'rgba(255,214,120,0.85)',
              boxShadow: '0 0 6px rgba(255,214,120,0.8)',
              animationDelay: `${i * 0.4}s`,
              zIndex: 1,
            }}
          />
        ))}

        {positions.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center p-6" style={{ zIndex: 2 }}>
            <div
              className="max-w-sm text-center rounded-2xl border px-6 py-8"
              style={{
                borderColor: 'rgba(255,214,120,0.35)',
                background: 'rgba(10,12,28,0.55)',
                backdropFilter: 'blur(2px)',
              }}
              data-testid="custom-board-empty-state"
            >
              <Sparkles className="h-6 w-6 mx-auto mb-3" style={{ color: 'var(--studio-accent)' }} />
              <div className="font-display text-lg font-semibold" style={{ color: 'var(--studio-text)' }}>Lay out your spread</div>
              <p className="text-sm mt-1.5" style={{ color: 'var(--studio-muted)' }}>
                Add a position, drag it anywhere on the velvet, then name the question it represents.
              </p>
              <Button
                onClick={addPosition}
                className="mt-4 gap-1.5"
                data-testid="custom-board-empty-add-first-position-button"
                style={{ background: 'var(--studio-accent)', color: '#08120f' }}
              >
                <Plus className="h-4 w-4" /> Add first position
              </Button>
              <p className="text-xs mt-3" style={{ color: 'var(--studio-muted)' }}>
                Tip: tap a marker to edit it — dragging is optional.
              </p>
            </div>
          </div>
        )}

        {positions.map((p, i) => {
          const pinnedCard = p.cardId ? cardsById.get(p.cardId) : null;
          const configured = !!p.label?.trim();
          const isDragging = draggingId === p.id;
          return (
            <button
              type="button"
              key={p.id}
              onPointerDown={(e) => onMarkerPointerDown(e, p.id)}
              onPointerMove={(e) => onMarkerPointerMove(e, p.id)}
              onPointerUp={(e) => onMarkerPointerUp(e, p.id)}
              onPointerCancel={(e) => onMarkerPointerUp(e, p.id)}
              data-dragging={isDragging ? 'true' : 'false'}
              data-testid="custom-board-position-marker"
              className="bm-velvet-marker select-none absolute rounded-xl px-3 py-2 text-left backdrop-blur-[2px] cursor-grab"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                transform: `translate(-50%, -50%) ${isDragging ? 'scale(1.03)' : 'scale(1)'}`,
                width: 150,
                minHeight: 60,
                zIndex: isDragging ? 10 : 3,
                background: 'rgba(10,12,28,0.72)',
                border: `1px solid ${selected?.id === p.id ? 'rgba(255,214,120,0.75)' : 'rgba(255,214,120,0.35)'}`,
                boxShadow: isDragging
                  ? '0 18px 60px rgba(0,0,0,0.65), 0 0 0 2px rgba(120,255,210,0.22)'
                  : '0 10px 30px rgba(0,0,0,0.45)',
              }}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <GripVertical className="h-3 w-3 shrink-0" style={{ color: 'var(--studio-muted)' }} />
                <span
                  className="h-4 w-4 rounded-full text-[9px] font-semibold flex items-center justify-center shrink-0"
                  style={{ background: 'var(--studio-accent2)', color: '#fff' }}
                >
                  {i + 1}
                </span>
                {configured && <Check className="h-3 w-3 ml-auto shrink-0" style={{ color: 'var(--studio-accent)' }} />}
              </div>
              <div
                className="text-sm font-medium leading-snug line-clamp-2"
                style={{ color: 'var(--studio-text)' }}
              >
                {p.label || 'Untitled position'}
              </div>
              {pinnedCard && (
                <div
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px]"
                  style={{ borderColor: 'rgba(255,214,120,0.28)', background: 'rgba(255,214,120,0.08)', color: 'var(--studio-text)' }}
                >
                  <Pin className="h-2.5 w-2.5" />
                  {pinnedCard.name}{p.reversed ? ' (R)' : ''}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Mobile floating action bar ──────────────────────────────────── */}
      <div
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center gap-2 px-3 pb-safe pt-2 border-t backdrop-blur-md"
        style={{ borderColor: 'var(--studio-border)', background: 'rgba(7,10,24,0.88)' }}
        data-testid="custom-board-toolbar-mobile"
      >
        <Button size="icon" variant="outline" onClick={addPosition} className="h-11 w-11 shrink-0" aria-label="Add position" data-testid="custom-board-add-position-button-mobile">
          <Plus className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="outline" onClick={() => setTemplatesOpen(true)} className="h-11 w-11 shrink-0" aria-label="Templates" data-testid="custom-board-load-template-button-mobile">
          <FolderOpen className="h-4 w-4" />
        </Button>
        <Button
          onClick={startReading}
          disabled={!canStart || reading}
          className="flex-1 h-11 gap-1.5 font-semibold"
          data-testid="custom-board-start-reading-button-mobile"
          style={{ background: 'linear-gradient(120deg, var(--studio-accent), var(--studio-accent2))', color: '#08120f' }}
        >
          {reading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Start reading
        </Button>
      </div>

      {/* ── Position inspector ─────────────────────────────────────────── */}
      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto pb-safe" data-testid="position-inspector-sheet">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <Hand className="h-4 w-4" style={{ color: 'var(--studio-accent)' }} />
                  Position {positions.findIndex((p) => p.id === selected.id) + 1}
                </SheetTitle>
              </SheetHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Label</label>
                  <Input
                    value={selected.label}
                    onChange={(e) => updatePosition(selected.id, { label: e.target.value })}
                    placeholder="e.g. Past, What's blocking you, The outcome"
                    data-testid="position-inspector-label-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Specific question this card answers</label>
                  <Textarea
                    value={selected.question}
                    onChange={(e) => updatePosition(selected.id, { question: e.target.value })}
                    placeholder="Type exactly what you want this position to reveal…"
                    className="min-h-[80px] resize-none"
                    data-testid="position-inspector-question-textarea"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Pin a specific card (optional — otherwise drawn randomly)</label>
                  <Select
                    value={selected.cardId || '__random__'}
                    onValueChange={(v) => updatePosition(selected.id, { cardId: v === '__random__' ? '' : v, reversed: v === '__random__' ? false : selected.reversed })}
                  >
                    <SelectTrigger data-testid="position-inspector-pinned-card-select">
                      <SelectValue placeholder="Random draw" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="__random__">🎴 Random draw</SelectItem>
                      <SelectGroup>
                        <SelectLabel>Majors</SelectLabel>
                        {(learn?.majors || []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Minors</SelectLabel>
                        {(learn?.minors || []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                {selected.cardId && (
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <label htmlFor="position-inspector-reversed-switch" className="text-sm cursor-pointer">Reversed</label>
                    <Switch
                      id="position-inspector-reversed-switch"
                      checked={!!selected.reversed}
                      onCheckedChange={(v) => updatePosition(selected.id, { reversed: v })}
                      data-testid="position-inspector-reversed-switch"
                    />
                  </div>
                )}
              </div>
              <SheetFooter className="flex-row gap-2 sm:justify-between">
                <Button
                  variant="outline"
                  className="gap-1.5 text-destructive hover:bg-destructive/10"
                  onClick={() => removePosition(selected.id)}
                  data-testid="position-inspector-delete-button"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
                <Button onClick={() => setSelectedId(null)} data-testid="position-inspector-done-button">
                  <Check className="h-4 w-4 mr-1.5" /> Done
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* ── Templates sheet ─────────────────────────────────────────────── */}
      <Sheet open={templatesOpen} onOpenChange={setTemplatesOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md flex flex-col" data-testid="custom-board-templates-sheet">
          <SheetHeader>
            <SheetTitle>Saved boards</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto space-y-2 py-3">
            {savedSpreads.length === 0 && (
              <p className="text-sm text-muted-foreground p-2">
                No saved boards yet — build a layout, then tap Save to keep it for next time.
              </p>
            )}
            {savedSpreads.map((s) => (
              <div key={s.id} className="rounded-xl border border-border p-3 flex items-center justify-between gap-2" data-testid="custom-board-template-item">
                <button className="text-left flex-1 min-w-0" onClick={() => loadTemplate(s)} data-testid="custom-board-template-load">
                  <div className="text-sm font-medium line-clamp-1">{s.name}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{s.count} position{s.count === 1 ? '' : 's'}{s.shadow ? ' · shadow pull' : ''}</div>
                </button>
                <button
                  onClick={() => removeTemplate(s.id)}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg hover:bg-destructive/10 text-destructive shrink-0"
                  aria-label="Delete template"
                  data-testid="custom-board-template-delete"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
