import { useRef, useState } from 'react';
import { X, RotateCcw, Check, Type, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { BookPrintPage, defaultFrame } from '@/components/book-builder/BookPrintPage';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const CORNERS = [['nw', 'top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize'], ['ne', 'top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize'],
  ['sw', 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize'], ['se', 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize']];

// Drag the middle of a box to move it, drag a corner to resize it (percent of the page).
function DragBox({ id, rect, label, active, onPick, onChange, pageRef }) {
  const start = useRef(null);
  const down = (mode) => (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    onPick(id);
    const r = pageRef.current.getBoundingClientRect();
    start.current = { mode, x: e.clientX, y: e.clientY, rect, W: r.width, H: r.height };
  };
  const move = (e) => {
    const s = start.current;
    if (!s) return;
    const dx = ((e.clientX - s.x) / s.W) * 100, dy = ((e.clientY - s.y) / s.H) * 100;
    let { x, y, w, h } = s.rect;
    if (s.mode === 'move') { x = clamp(x + dx, 0, 100 - w); y = clamp(y + dy, 0, 100 - h); } else {
      if (s.mode.includes('w')) { const nx = clamp(x + dx, 0, x + w - 8); w += x - nx; x = nx; }
      if (s.mode.includes('e')) w = clamp(w + dx, 8, 100 - x);
      if (s.mode.includes('n')) { const ny = clamp(y + dy, 0, y + h - 6); h += y - ny; y = ny; }
      if (s.mode.includes('s')) h = clamp(h + dy, 6, 100 - y);
    }
    onChange(id, { x: Math.round(x * 2) / 2, y: Math.round(y * 2) / 2, w: Math.round(w * 2) / 2, h: Math.round(h * 2) / 2 });
  };
  const up = () => { start.current = null; };
  return (
    <div
      className={`absolute touch-none select-none border-2 ${active ? 'border-amber-400 z-20' : 'border-dashed border-sky-400/80 z-10'} cursor-move`}
      style={{ left: `${rect.x}%`, top: `${rect.y}%`, width: `${rect.w}%`, height: `${rect.h}%` }}
      onPointerDown={down('move')} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      role="group" aria-label={`${label} box`} data-testid={`book-layout-box-${id}`}
    >
      <span className={`absolute -top-6 left-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${active ? 'bg-amber-400 text-black' : 'bg-sky-500 text-white'}`}>{label}</span>
      {CORNERS.map(([c, cls]) => (
        <span key={c} onPointerDown={down(c)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className={`absolute h-5 w-5 rounded-full border-2 border-white bg-amber-500 shadow ${cls}`} data-testid={`book-layout-handle-${id}-${c}`} />
      ))}
    </div>
  );
}

export function PageLayoutEditor({ section, size, pageNo, onSave, onClose }) {
  const img = resolveImageSrc(section);
  const pageRef = useRef(null);
  const [frame, setFrame] = useState(() => section.frame || defaultFrame(section.layout || 'image-top', size, !!img));
  const [fontScale, setFontScale] = useState(section.font_scale ?? null);
  const [active, setActive] = useState('text');
  const [over, setOver] = useState(false);
  const [isDefault, setIsDefault] = useState(!section.frame);
  const draft = { ...section, frame, font_scale: fontScale };
  const change = (id, rect) => { setIsDefault(false); setFrame((f) => ({ ...f, [id]: rect })); };
  const sel = frame[active];
  const ratio = size.w / size.h;
  const nearEdge = Object.values(frame).some((r) => r && r.w < 99 && (r.x < 3 || r.y < 3 || r.x + r.w > 97 || r.y + r.h > 97));

  return (
    <div className="fixed inset-0 z-[170] bg-[#0b0b0d] flex flex-col text-white" role="dialog" aria-modal="true" aria-label={`Adjust page ${pageNo} layout`} data-testid="book-layout-editor">
      <div className="shrink-0 flex items-center gap-2 px-3 py-2 border-b border-white/10 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <p className="font-medium flex-1">Adjust page {pageNo}</p>
        <Button size="icon" variant="ghost" className="h-10 w-10 text-white hover:bg-white/10" onClick={onClose} aria-label="Close without saving" data-testid="book-layout-close"><X className="h-5 w-5" /></Button>
      </div>
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4 overflow-y-auto">
        <div className="flex-1 min-h-0 flex items-start justify-center pt-6">
          <div ref={pageRef} className="relative shadow-2xl" style={{ width: `min(100%, calc((100dvh - 330px) * ${ratio}))`, minWidth: 220 }} onPointerDown={() => {}}>
            <BookPrintPage section={draft} size={size} pageNo={pageNo} onOverflow={(_, v) => setOver(v)} />
            {img && frame.img && <DragBox id="img" label="Picture" rect={frame.img} active={active === 'img'} onPick={setActive} onChange={change} pageRef={pageRef} />}
            <DragBox id="text" label="Text" rect={frame.text} active={active === 'text'} onPick={setActive} onChange={change} pageRef={pageRef} />
          </div>
        </div>
        <div className="lg:w-72 shrink-0 space-y-4 text-sm">
          <div className="flex rounded-full bg-white/10 p-0.5 w-fit" role="tablist" aria-label="Box to adjust">
            {[['text', 'Text', Type], ...(img && frame.img ? [['img', 'Picture', ImageIcon]] : [])].map(([k, label, Icon]) => (
              <button key={k} type="button" role="tab" aria-selected={active === k} onClick={() => setActive(k)} className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs ${active === k ? 'bg-amber-400 text-black' : 'text-white/80'}`} data-testid={`book-layout-pick-${k}`}><Icon className="h-3.5 w-3.5" />{label}</button>
            ))}
          </div>
          {sel && [['w', 'Width'], ['h', 'Height'], ['x', 'From left'], ['y', 'From top']].map(([k, label]) => (
            <label key={k} className="block space-y-1.5">
              <span className="text-xs text-white/70">{label}: {Math.round(sel[k])}%</span>
              <Slider value={[sel[k]]} min={k === 'w' || k === 'h' ? 6 : 0} max={k === 'x' ? 100 - sel.w : k === 'y' ? 100 - sel.h : 100 - (k === 'w' ? sel.x : sel.y)} step={0.5}
                onValueChange={([v]) => change(active, { ...sel, [k]: v })} aria-label={`${active === 'img' ? 'Picture' : 'Text'} ${label.toLowerCase()}`} data-testid={`book-layout-slider-${k}`} />
            </label>
          ))}
          <div className="space-y-1.5 pt-1 border-t border-white/10">
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-white/70">Text size: {fontScale == null ? 'Auto fit' : `${Math.round(fontScale * 100)}%`}</span>
              <button type="button" onClick={() => setFontScale((v) => (v == null ? 1 : null))} className={`rounded-full px-2.5 py-1 text-[11px] ${fontScale == null ? 'bg-amber-400 text-black' : 'bg-white/10'}`} aria-pressed={fontScale == null} data-testid="book-layout-autofit">Auto fit</button>
            </div>
            <Slider value={[fontScale ?? 1]} min={0.5} max={1.6} step={0.05} onValueChange={([v]) => setFontScale(v)} aria-label="Text size" data-testid="book-layout-font-slider" />
            {over && <p className="text-xs text-amber-300" data-testid="book-layout-overflow">Text still runs off — make the text box bigger or the text smaller.</p>}
            {nearEdge && <p className="text-xs text-sky-300" data-testid="book-layout-margin-warning">A box is close to the page edge — home printers may trim it.</p>}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button size="sm" variant="ghost" className="gap-1.5 text-white hover:bg-white/10" onClick={() => { setFrame(defaultFrame(section.layout || 'image-top', size, !!img)); setFontScale(null); setIsDefault(true); }} data-testid="book-layout-reset"><RotateCcw className="h-3.5 w-3.5" /> Reset</Button>
            <Button size="sm" className="gap-1.5 bg-amber-500 hover:bg-amber-400 text-black ml-auto" onClick={() => onSave(isDefault ? { frame: null, font_scale: fontScale } : { frame, font_scale: fontScale })} data-testid="book-layout-save"><Check className="h-3.5 w-3.5" /> Save layout</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
