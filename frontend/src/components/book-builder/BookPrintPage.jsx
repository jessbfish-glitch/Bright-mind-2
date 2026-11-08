import { useLayoutEffect, useRef } from 'react';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';

export const PRINT_SIZES = {
  square: { key: 'square', label: 'Square', dims: '8 × 8 in', w: 8, h: 8 },
  portrait: { key: 'portrait', label: 'Portrait', dims: '8.5 × 11 in', w: 8.5, h: 11 },
  landscape: { key: 'landscape', label: 'Landscape', dims: '11 × 8.5 in', w: 11, h: 8.5 },
};

// One printed page, sized in real inches when printing and scaled to fit in the preview.
export function BookPrintPage({ section, size, pageNo, coverTitle, forPrint, showGuides, onOverflow }) {
  const textRef = useRef(null);
  const u = (inches) => `${(inches / size.w) * 100}cqw`;
  const img = resolveImageSrc(section);
  const layout = img ? (coverTitle ? 'full-bleed' : section.layout || 'image-top') : 'text-only';
  const pad = u(0.5);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!onOverflow || !el) return undefined;
    const check = () => onOverflow(section.id, el.scrollHeight > el.clientHeight + 2);
    check();
    const t = setTimeout(check, 400);
    return () => clearTimeout(t);
  });

  const title = coverTitle || section.title;
  const titleEl = title ? (
    <h3 className="font-display font-bold leading-tight" style={{ fontSize: u(coverTitle ? 0.55 : 0.3), marginBottom: u(0.12) }}>{title}</h3>
  ) : null;
  const body = coverTitle ? null : (
    <p className="whitespace-pre-wrap" style={{ fontSize: u(0.15), lineHeight: 1.55, fontFamily: 'Georgia, "Times New Roman", serif' }}>{section.text}</p>
  );
  const textBox = (style, extra = '') => (
    <div ref={textRef} className={`overflow-hidden min-h-0 ${extra}`} style={style}>{titleEl}{body}</div>
  );
  const image = (style) => <img src={img} alt="" loading={forPrint ? 'eager' : 'lazy'} decoding="async" className="object-cover block" style={style} />;

  let content;
  if (layout === 'full-bleed') {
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
        <span className="absolute left-0 right-0 text-center" style={{ bottom: u(0.2), fontSize: u(0.1), color: layout === 'full-bleed' ? 'rgba(255,255,255,0.75)' : '#8a8178' }}>{pageNo}</span>
      )}
      {showGuides && !forPrint && (
        <div className="absolute pointer-events-none border border-dashed border-sky-400/80" style={{ inset: u(0.25) }} aria-hidden="true" />
      )}
    </div>
  );
}
