import { useLayoutEffect, useRef, useState } from 'react';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';

export const PRINT_SIZES = {
  square: { key: 'square', label: 'Square', dims: '8 × 8 in', w: 8, h: 8 },
  portrait: { key: 'portrait', label: 'Portrait', dims: '8.5 × 11 in', w: 8.5, h: 11 },
  landscape: { key: 'landscape', label: 'Landscape', dims: '11 × 8.5 in', w: 11, h: 8.5 },
};

const MIN_SCALE = 0.55;

// Starting picture/text boxes (percent of the page) that match each preset layout.
export function defaultFrame(layout, size, hasImg) {
  const px = (0.5 / size.w) * 100, py = (0.5 / size.h) * 100;
  const iw = 100 - 2 * px, ih = 100 - 2 * py;
  if (!hasImg || layout === 'text-only') return { img: null, text: { x: px * 1.5, y: py * 1.5, w: 100 - 3 * px, h: 100 - 3 * py } };
  if (layout === 'full-bleed') return { img: { x: 0, y: 0, w: 100, h: 100 }, text: { x: px, y: 58, w: iw, h: 42 - py } };
  if (layout === 'image-left') return { img: { x: px, y: py, w: iw * 0.45, h: ih }, text: { x: px + iw * 0.45 + 3, y: py, w: iw * 0.55 - 3, h: ih } };
  const imgH = ih * 0.55;
  if (layout === 'image-bottom') return { text: { x: px, y: py, w: iw, h: ih - imgH - 3 }, img: { x: px, y: 100 - py - imgH, w: iw, h: imgH } };
  return { img: { x: px, y: py, w: iw, h: imgH }, text: { x: px, y: py + imgH + 3, w: iw, h: ih - imgH - 3 } };
}

const overlaps = (a, b) => a && b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const pct = (r) => ({ position: 'absolute', left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });

// Shrinks text until it fits its box (unless a size was chosen by hand) and reports the result.
function useFit(textRef, deps, manual, fixed, onFit, onOverflow, id) {
  const [auto, setAuto] = useState(1);
  const scale = fixed ?? manual ?? auto;
  useLayoutEffect(() => { setAuto(1); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el || fixed != null) return undefined;
    const check = () => {
      const over = el.scrollHeight > el.clientHeight + 2;
      if (over && manual == null && auto > MIN_SCALE) { setAuto((s) => Math.max(MIN_SCALE, s * 0.92)); return; }
      onOverflow?.(id, over);
      onFit?.(id, scale);
    };
    check();
    const t = setTimeout(check, 400);
    return () => clearTimeout(t);
  });
  return scale;
}

// One printed page, sized in real inches when printing and scaled to fit in the preview.
export function BookPrintPage({ section, size, pageNo, coverTitle, forPrint, showGuides, onOverflow, onFit, fitScale }) {
  const textRef = useRef(null);
  const u = (inches) => `${(inches / size.w) * 100}cqw`;
  const img = resolveImageSrc(section);
  const layout = img ? (coverTitle ? 'full-bleed' : section.layout || 'image-top') : 'text-only';
  const frame = !coverTitle && section.frame ? section.frame : null;
  const scale = useFit(textRef, [section.text, section.title, JSON.stringify(frame), size.key, layout],
    coverTitle ? 1 : section.font_scale ?? null, forPrint ? (fitScale ?? 1) : null, onFit, onOverflow, section.id);
  const pad = u(0.5);

  const title = coverTitle || section.title;
  const titleEl = title ? (
    <h3 className="font-display font-bold leading-tight" style={{ fontSize: u((coverTitle ? 0.55 : 0.3) * scale), marginBottom: u(0.12 * scale) }}>{title}</h3>
  ) : null;
  const body = coverTitle ? null : (
    <p className="whitespace-pre-wrap" style={{ fontSize: u(0.15 * scale), lineHeight: 1.55, fontFamily: 'Georgia, "Times New Roman", serif' }}>{section.text}</p>
  );
  const textBox = (style, extra = '') => (
    <div ref={textRef} className={`overflow-hidden min-h-0 ${extra}`} style={style}>{titleEl}{body}</div>
  );
  const image = (style) => <img src={img} alt="" loading={forPrint ? 'eager' : 'lazy'} decoding="async" className="object-cover block" style={style} />;

  let content;
  if (frame) {
    const onImg = img && frame.img && overlaps(frame.img, frame.text);
    content = (
      <>
        {img && frame.img && image({ ...pct(frame.img), borderRadius: frame.img.w >= 99 ? 0 : u(0.06) })}
        {textBox({ ...pct(frame.text), padding: onImg ? u(0.15) : 0, borderRadius: u(0.06), background: onImg ? 'rgba(255,255,255,0.86)' : 'transparent' })}
      </>
    );
  } else if (layout === 'full-bleed') {
    content = (
      <>
        {image({ position: 'absolute', inset: 0, width: '100%', height: '100%' })}
        {textBox({ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '55%', padding: `${u(0.9)} ${pad} ${pad}`, color: '#fff', background: 'linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0.45) 60%, transparent)' })}
      </>
    );
  } else if (layout === 'image-left') {
    content = (
      <div className="flex h-full" style={{ padding: pad, gap: u(0.3) }}>
        {image({ width: '45%', height: '100%', borderRadius: u(0.06) })}
        {textBox({ flex: 1 })}
      </div>
    );
  } else if (layout === 'text-only') {
    content = textBox({ height: '100%', padding: u(0.75), display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' });
  } else {
    const top = layout !== 'image-bottom';
    content = (
      <div className={`flex h-full ${top ? 'flex-col' : 'flex-col-reverse'}`} style={{ padding: pad, gap: u(0.25) }}>
        {image({ width: '100%', height: '55%', borderRadius: u(0.06), flexShrink: 0 })}
        {textBox({ flex: 1 })}
      </div>
    );
  }

  return (
    <div
      className="bm-page bm-print-page relative overflow-hidden bg-white text-[#1d1a16]"
      style={forPrint ? { width: `${size.w}in`, height: `${size.h}in` } : { width: '100%', aspectRatio: `${size.w} / ${size.h}` }}
      data-testid={forPrint ? undefined : `book-print-page-${pageNo}`}
    >
      {content}
      {!coverTitle && (
        <span className="absolute left-0 right-0 text-center" style={{ bottom: u(0.2), fontSize: u(0.1), color: layout === 'full-bleed' && !frame ? 'rgba(255,255,255,0.75)' : '#8a8178' }}>{pageNo}</span>
      )}
      {showGuides && !forPrint && (
        <div className="absolute pointer-events-none border border-dashed border-sky-400/80" style={{ inset: u(0.25) }} aria-hidden="true" />
      )}
    </div>
  );
}
