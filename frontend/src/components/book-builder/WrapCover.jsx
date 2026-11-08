import { resolveImageSrc } from '@/lib/bookBuilderUtils';

export const BLEED = 0.125;
const SHEET = { w: 11, h: 8.5, margin: 0.25, overlap: 0.5 };
export const PAPERS = {
  single: { label: 'Printer paper, one side', perSheet: 0.004, pagesPerSheet: 1 },
  double: { label: 'Printer paper, both sides', perSheet: 0.004, pagesPerSheet: 2 },
  photo: { label: 'Thick photo paper', perSheet: 0.009, pagesPerSheet: 1 },
};
export const COVER_COLOURS = ['#1f2a44', '#5b1a2e', '#24453a', '#3b2a1e', '#e8dcc6', '#111111'];

export function spineWidth(pageCount, paperKey, adjust = 0) {
  const p = PAPERS[paperKey] || PAPERS.single;
  const sheets = Math.ceil(pageCount / p.pagesPerSheet);
  return Math.max(0.125, +(sheets * p.perSheet + 0.0625 + adjust).toFixed(3));
}

export function coverDims(size, spine) {
  return { W: 2 * size.w + spine + 2 * BLEED, H: size.h + 2 * BLEED, spine };
}

const ink = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.6 ? '#1d1a16' : '#fffdf9';
};

// The full wraparound cover: back | spine | front, with bleed on the outside edges.
export function WrapCoverArt({ size, dims, title, author, blurb, colour, coverSection, forPrint, marks }) {
  const { W, H, spine } = dims;
  const u = (inches) => `${(inches / W) * 100}cqw`;
  const pct = (inches) => `${(inches / W) * 100}%`;
  const img = resolveImageSrc(coverSection);
  const backEnd = BLEED + size.w;
  const frontStart = backEnd + spine;
  const text = ink(colour);
  const spineText = `${title}${author ? `  ·  ${author}` : ''}`;
  // Shrink to fit both the spine's thickness and the book's height.
  const spineFont = Math.min(spine * 0.62, 0.2, (H - 0.75) / (Math.max(spineText.length, 1) * 0.58));

  return (
    <div
      className="bm-page relative overflow-hidden"
      style={{ ...(forPrint ? { width: `${W}in`, height: `${H}in` } : { width: '100%', aspectRatio: `${W} / ${H}` }), background: colour }}
      data-testid={forPrint ? undefined : 'book-cover-art'}
    >
      <div className="absolute top-0 bottom-0 overflow-hidden" style={{ left: pct(frontStart), right: 0 }}>
        {img
          ? <img src={img} alt="" loading="eager" className="absolute inset-0 w-full h-full object-cover" />
          : <div className="absolute inset-0" style={{ background: colour }} />}
        <div className="absolute left-0 right-0 bottom-0" style={{ padding: `${u(1)} ${u(0.6)} ${u(0.75)}`, background: img ? 'linear-gradient(to top, rgba(0,0,0,0.75), transparent)' : 'none', color: img ? '#fff' : text }}>
          <h2 className="font-display font-bold leading-tight" style={{ fontSize: u(0.55) }}>{title}</h2>
          {author && <p style={{ fontSize: u(0.28), marginTop: u(0.12), opacity: 0.9 }}>{author}</p>}
        </div>
      </div>
      {blurb && (
        <div className="absolute top-0 bottom-0 flex items-center" style={{ left: pct(BLEED + 0.75), width: pct(size.w - 1.5), color: text }} data-testid={forPrint ? undefined : 'book-cover-blurb-art'}>
          <p className="whitespace-pre-wrap text-center w-full" style={{ fontSize: u(0.17), lineHeight: 1.6, fontFamily: 'Georgia, "Times New Roman", serif' }}>{blurb}</p>
        </div>
      )}
      {spine >= 0.08 && spineFont >= 0.05 && (
        <div className="absolute top-0 bottom-0 flex items-center justify-center overflow-hidden" style={{ left: pct(backEnd), width: pct(spine), color: text }} data-testid={forPrint ? undefined : 'book-cover-spine-text'}>
          <span className="font-display font-semibold whitespace-nowrap" style={{ writingMode: 'vertical-rl', fontSize: u(spineFont), letterSpacing: '0.04em' }}>
            {spineText}
          </span>
        </div>
      )}
      {marks && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute border border-dashed border-black/40" style={{ left: pct(BLEED), right: pct(BLEED), top: `${(BLEED / H) * 100}%`, bottom: `${(BLEED / H) * 100}%` }} />
          {[backEnd, frontStart].map((x) => (
            <div key={x} className="absolute top-0 bottom-0 border-l border-dashed border-black/40" style={{ left: pct(x) }} />
          ))}
        </div>
      )}
    </div>
  );
}

// Splits the cover across Letter landscape sheets with overlap strips to trim and tape.
export function coverTiles(dims) {
  const aw = SHEET.w - 2 * SHEET.margin, ah = SHEET.h - 2 * SHEET.margin, ov = SHEET.overlap;
  const cols = dims.W <= aw ? 1 : Math.ceil((dims.W - ov) / (aw - ov));
  const rows = dims.H <= ah ? 1 : Math.ceil((dims.H - ov) / (ah - ov));
  const tiles = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = c * (aw - ov), y = r * (ah - ov);
      tiles.push({ r, c, x, y, w: Math.min(aw, dims.W - x), h: Math.min(ah, dims.H - y), cols, rows });
    }
  }
  return tiles;
}

export const SHEET_SIZE = { w: SHEET.w, h: SHEET.h };

export function CoverTileSheet({ tile, index, total, children }) {
  const m = SHEET.margin, ov = SHEET.overlap;
  const right = tile.c < tile.cols - 1, below = tile.r < tile.rows - 1;
  return (
    <div className="bm-print-page relative bg-white" style={{ width: `${SHEET.w}in`, height: `${SHEET.h}in` }}>
      <div className="absolute overflow-hidden" style={{ left: `${m}in`, top: `${m}in`, width: `${tile.w}in`, height: `${tile.h}in` }}>
        <div style={{ position: 'absolute', left: `${-tile.x}in`, top: `${-tile.y}in` }}>{children}</div>
        {right && <div className="absolute top-0 bottom-0 border-l-2 border-dashed border-red-500/80" style={{ left: `${tile.w - ov}in` }} />}
        {below && <div className="absolute left-0 right-0 border-t-2 border-dashed border-red-500/80" style={{ top: `${tile.h - ov}in` }} />}
      </div>
      <p className="absolute left-0 right-0 text-center text-[9pt] text-neutral-500" style={{ bottom: '0.06in' }}>
        Cover sheet {index + 1} of {total} (row {tile.r + 1}, column {tile.c + 1})
        {right || below ? ' — cut on the red dashed line, then lay this sheet over the next one so the picture lines up, and tape' : ''}
      </p>
    </div>
  );
}
