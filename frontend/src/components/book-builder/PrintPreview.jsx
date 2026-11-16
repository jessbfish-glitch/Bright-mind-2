import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, Frame, AlertTriangle, Loader2, PencilLine, Move } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BookPrintPage, PRINT_SIZES } from '@/components/book-builder/BookPrintPage';
import { PageLayoutEditor } from '@/components/book-builder/PageLayoutEditor';
import { WrapCoverArt, CoverTileSheet, coverTiles, coverDims, spineWidth, COVER_COLOURS, SHEET_SIZE } from '@/components/book-builder/WrapCover';
import { CoverPanel } from '@/components/book-builder/CoverPanel';
import { ChecklistSheet, checklistSteps } from '@/components/book-builder/PrintChecklist';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';

// Print pages stay mounted (hidden) while the preview is open; Print is enabled once their images load.
function useImagesReady(rootRef, deps) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const pending = [...root.querySelectorAll('img')].filter((im) => !im.complete);
    if (!pending.length) { setReady(true); return undefined; }
    setReady(false);
    let left = pending.length;
    const one = () => { left -= 1; if (left <= 0) setReady(true); };
    pending.forEach((im) => { im.addEventListener('load', one); im.addEventListener('error', one); });
    const t = setTimeout(() => setReady(true), 15000);
    return () => { clearTimeout(t); pending.forEach((im) => { im.removeEventListener('load', one); im.removeEventListener('error', one); }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ready;
}

// Page size + print-only visibility stay applied for as long as the preview is open.
function usePrintSetup(open, w, h) {
  useEffect(() => {
    if (!open) return undefined;
    const style = document.createElement('style');
    style.textContent = `@page { size: ${w}in ${h}in; margin: 0; }`;
    document.head.appendChild(style);
    document.documentElement.classList.add('bm-printing');
    return () => { style.remove(); document.documentElement.classList.remove('bm-printing'); };
  }, [open, w, h]);
}

export function PrintPreview({ project, open, onClose, onEditPage, onSaveBlurb, onSaveLayout }) {
  const storeKey = `bm-book-size-${project.id}`;
  const [sizeKey, setSizeKey] = useState(() => localStorage.getItem(storeKey) || 'square');
  const [guides, setGuides] = useState(false);
  const [overflow, setOverflow] = useState({});
  const [fits, setFits] = useState({});
  const [editing, setEditing] = useState(null);
  const size = PRINT_SIZES[sizeKey] || PRINT_SIZES.square;
  const [view, setView] = useState('pages');
  const printRootRef = useRef(null);
  const coverKey = `bm-book-cover-${project.id}`;
  const [cover, setCover] = useState(() => {
    const base = { paper: 'single', adjust: 0, author: localStorage.getItem('bm-book-author') || '', colour: COVER_COLOURS[0], guideSheet: true };
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(coverKey) || '{}'); } catch { saved = {}; }
    return { ...base, ...saved, blurb: project.cover_blurb ?? saved.blurb ?? '' };
  });
  useEffect(() => { localStorage.setItem(coverKey, JSON.stringify(cover)); if (cover.author) localStorage.setItem('bm-book-author', cover.author); }, [cover, coverKey]);

  const pages = useMemo(() => {
    const list = [...(project.sections || [])];
    const ci = list.findIndex((s) => s.id === project.cover_section_id);
    if (ci > 0) list.unshift(list.splice(ci, 1)[0]);
    // No cover chosen: open with a simple title page.
    if (ci < 0) list.unshift({ id: '__title', title: '', text: '', layout: 'text-only' });
    return list;
  }, [project.sections, project.cover_section_id]);
  const hasCover = true;
  const dims = coverDims(size, spineWidth(pages.length, cover.paper, cover.adjust));
  const coverSection = (project.sections || []).find((x) => x.id === project.cover_section_id)
    || (project.sections || []).find((x) => resolveImageSrc(x));
  const artProps = { size, dims, title: project.title, author: cover.author, blurb: cover.blurb, colour: cover.colour, coverSection };
  const tiles = coverTiles(dims);
  const steps = checklistSteps({ size, sheets: tiles.length, paper: cover.paper });
  const sheet = view === 'cover' ? SHEET_SIZE : size;
  usePrintSetup(open, sheet.w, sheet.h);
  const ready = useImagesReady(printRootRef, [open, view, sizeKey, pages, cover.colour, cover.paper, cover.adjust, cover.guideSheet]);
  const doPrint = () => window.print();

  useEffect(() => { localStorage.setItem(storeKey, sizeKey); setOverflow({}); }, [sizeKey, storeKey]);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  if (!open) return null;
  const markOverflow = (id, v) => setOverflow((o) => (o[id] === v ? o : { ...o, [id]: v }));
  const markFit = (id, v) => setFits((o) => (o[id] === v ? o : { ...o, [id]: v }));
  const fixPage = (s) => (onSaveLayout ? setEditing(s.id) : onEditPage(s.id));
  const editingIdx = pages.findIndex((s) => s.id === editing);
  const overflowCount = Object.values(overflow).filter(Boolean).length;
  const pageProps = (s, i) => ({ section: s, size, pageNo: i + 1, coverTitle: hasCover && i === 0 ? project.title : null });

  return createPortal(
    <>
      <div className="fixed inset-0 z-[160] flex flex-col bg-[#1b1916] text-white" role="dialog" aria-modal="true" aria-label="Print preview" data-testid="book-print-preview">
        <div className="shrink-0 border-b border-white/10 px-3 sm:px-5 py-2.5 flex flex-wrap items-center gap-2 pt-[max(0.625rem,env(safe-area-inset-top))]">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">Print preview</p>
            <p className="font-display font-semibold truncate" data-testid="book-print-title">{project.title}</p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} className="h-10 w-10 text-white hover:bg-white/10 sm:order-last" aria-label="Close print preview" data-testid="book-print-close"><X className="h-5 w-5" /></Button>
          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
            <div className="flex rounded-full bg-white/10 p-0.5 shrink-0" role="tablist" aria-label="What to print">
              {[['pages', 'Pages'], ['cover', 'Wrap cover']].map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}
                  className={`rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${view === k ? 'bg-amber-400 text-black' : 'text-white/80 hover:text-white'}`}
                  data-testid={`book-print-view-${k}`}>{label}</button>
              ))}
            </div>
            <div className="flex rounded-full bg-white/10 p-0.5 shrink-0" role="radiogroup" aria-label="Page size">
              {Object.values(PRINT_SIZES).map((s) => (
                <button key={s.key} type="button" role="radio" aria-checked={sizeKey === s.key} onClick={() => setSizeKey(s.key)}
                  className={`rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${sizeKey === s.key ? 'bg-white text-black' : 'text-white/80 hover:text-white'}`}
                  data-testid={`book-print-size-${s.key}`}>
                  {s.label} <span className="opacity-60 hidden sm:inline">{s.dims}</span>
                </button>
              ))}
            </div>
            {view === 'pages' && <Button size="sm" variant="ghost" onClick={() => setGuides((v) => !v)} aria-pressed={guides} className={`shrink-0 gap-1.5 rounded-full text-white hover:bg-white/10 ${guides ? 'bg-white/15' : ''}`} data-testid="book-print-guides-toggle">
              <Frame className="h-3.5 w-3.5" /> Safe margins
            </Button>}
            <Button size="sm" onClick={doPrint} disabled={!ready || !pages.length} aria-busy={!ready} className="ml-auto sm:ml-0 shrink-0 gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 text-black" data-testid="book-print-btn">
              {ready ? <Printer className="h-3.5 w-3.5" /> : <Loader2 className="h-3.5 w-3.5 animate-spin" />} {!ready ? 'Preparing…' : view === 'cover' ? 'Print cover' : 'Print'}
            </Button>
          </div>
        </div>

        {view === 'cover' ? (
          <CoverPanel artProps={artProps} cover={cover} setCover={setCover} pageCount={pages.length} sheets={tiles.length} steps={steps} pageTexts={pages.map((p) => p.text).filter(Boolean)} onSaveBlurb={onSaveBlurb} />
        ) : (<>
        <div className="shrink-0 px-4 sm:px-6 py-2 text-xs text-white/70 flex flex-wrap gap-x-4 gap-y-1" data-testid="book-print-summary">
          <span>{pages.length} page{pages.length === 1 ? '' : 's'} · {size.dims} · prints edge to edge</span>
          {overflowCount > 0 && (
            <span className="flex items-center gap-1 text-amber-300" data-testid="book-print-overflow-count"><AlertTriangle className="h-3.5 w-3.5" /> {overflowCount} page{overflowCount === 1 ? ' has' : 's have'} text that won&apos;t fit</span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-8 pb-10 pt-2">
          <div className={`mx-auto grid grid-cols-1 sm:grid-cols-2 gap-y-10 ${sizeKey === 'landscape' ? 'max-w-6xl' : sizeKey === 'portrait' ? 'max-w-3xl' : 'max-w-4xl'}`} data-testid="book-print-pages">
            {pages.map((s, i) => (
              <figure key={s.id} className={`relative ${i === 0 ? 'sm:col-start-2' : ''}`}>
                <div className="shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)]">
                  <BookPrintPage {...pageProps(s, i)} showGuides={guides} onOverflow={markOverflow} onFit={markFit} />
                </div>
                <figcaption className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white/60 px-1">
                  <span>{i === 0 && hasCover ? 'Cover' : `Page ${i + 1}`}</span>
                  {overflow[s.id] ? (
                    <button type="button" onClick={() => fixPage(s)} className="flex items-center gap-1 text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline" data-testid={`book-print-overflow-${i + 1}`}>
                      <PencilLine className="h-3 w-3" /> Text runs off — {onSaveLayout ? 'adjust' : 'edit'} page
                    </button>
                  ) : onSaveLayout && !(i === 0 && s.id === project.cover_section_id) && s.id !== '__title' && (
                    <button type="button" onClick={() => setEditing(s.id)} className="flex items-center gap-1 text-white/75 hover:text-white underline-offset-2 hover:underline" data-testid={`book-print-adjust-${i + 1}`}>
                      <Move className="h-3 w-3" /> Adjust layout
                    </button>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        </>)}
      </div>
      {(
        <div id="bm-print-root" ref={printRootRef} data-kind={view} data-testid="book-print-root">
          {view === 'cover'
            ? tiles.map((t, i) => (
              <CoverTileSheet key={`${t.r}-${t.c}`} tile={t} index={i} total={tiles.length}>
                <WrapCoverArt {...artProps} forPrint marks />
              </CoverTileSheet>
            )).concat(cover.guideSheet ? [<ChecklistSheet key="guide" steps={steps} title={project.title} sheet={SHEET_SIZE} />] : [])
            : pages.map((s, i) => <BookPrintPage key={s.id} {...pageProps(s, i)} forPrint fitScale={fits[s.id]} />)}
        </div>
      )}
      {editingIdx >= 0 && (
        <PageLayoutEditor section={pages[editingIdx]} size={size} pageNo={editingIdx + 1} onClose={() => setEditing(null)}
          onSave={(patch) => { onSaveLayout(editing, patch); setEditing(null); }} />
      )}
    </>,
    document.body,
  );
}

export default PrintPreview;
