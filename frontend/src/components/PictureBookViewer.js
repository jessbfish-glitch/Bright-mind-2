/**
 * PictureBookViewer — a Shutterfly-style flip-through viewer for a story
 * that's been turned into an illustrated picture book. Pages stream in
 * progressively while the backend generates them (polls every ~2.5s while
 * status === 'generating'), and the whole book can be downloaded as a PDF
 * via the browser's native print-to-PDF (reusing the app's existing
 * "Print / Save as PDF" pattern — no server-side PDF library needed).
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Printer, Loader2, BookOpen } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PictureBookAPI, BACKEND_URL } from '@/lib/api';
import { PrintPreview } from '@/components/book-builder/PrintPreview';

const resolvePageImg = (p) => {
  if (!p) return '';
  if (p.image_url) return p.image_url.startsWith('http') ? p.image_url : `${BACKEND_URL}${p.image_url}`;
  return p.image_data_uri || '';
};

export default function PictureBookViewer({ bookId, open, onOpenChange }) {
  const [book, setBook] = useState(null);
  const [pageIdx, setPageIdx] = useState(0);
  const pollRef = useRef(null);

  const fetchBook = useCallback(async () => {
    if (!bookId) return null;
    try {
      const { data } = await PictureBookAPI.get(bookId);
      setBook(data);
      return data;
    } catch {
      return null;
    }
  }, [bookId]);

  useEffect(() => {
    if (!open || !bookId) return;
    setPageIdx(0);
    fetchBook();
    pollRef.current = setInterval(async () => {
      const data = await fetchBook();
      if (data && data.status !== 'generating') {
        clearInterval(pollRef.current);
      }
    }, 2500);
    return () => clearInterval(pollRef.current);
  }, [open, bookId, fetchBook]);

  const pages = book?.pages || [];
  const page = pages[pageIdx];
  const generating = book?.status === 'generating';
  const allReady = !generating && pages.length > 0;

  const [printOpen, setPrintOpen] = useState(false);
  const printBook = () => {
    onOpenChange(false);
    setPrintOpen(true);
  };

  return (
    <>
      {book && (
        <PrintPreview
          project={{ id: book.id, title: book.title || 'My Book', sections: pages, cover_section_id: null }}
          open={printOpen}
          onClose={() => { setPrintOpen(false); onOpenChange(true); }}
          onEditPage={() => setPrintOpen(false)}
        />
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl w-[94vw] p-0 overflow-hidden gap-0" data-testid="picture-book-viewer">
          <DialogHeader className="px-5 py-3.5 border-b border-border flex-row items-center justify-between space-y-0">
            <DialogTitle className="font-display text-base truncate pr-2" data-testid="picture-book-title">
              {book?.title || 'Picture Book'}
            </DialogTitle>
            <Button
              size="sm" variant="outline"
              onClick={printBook}
              disabled={!allReady}
              className="gap-1.5 h-8 text-xs shrink-0"
              data-testid="picture-book-download-pdf"
            >
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </Button>
          </DialogHeader>

          <div className="p-6 flex flex-col items-center gap-4 min-h-[440px] justify-center bg-secondary/30">
            {pages.length === 0 && generating && (
              <div className="flex flex-col items-center gap-3 text-muted-foreground" data-testid="picture-book-planning">
                <Loader2 className="h-6 w-6 animate-spin" />
                <p className="text-sm">Reading the story and planning your pages…</p>
              </div>
            )}
            <AnimatePresence mode="wait">
              {page && (
                <motion.div
                  key={page.id}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col items-center gap-4 w-full"
                >
                  {page.layout === 'full-bleed' ? (
                    <div className="relative w-full max-w-md aspect-[3/4] rounded-xl overflow-hidden border border-border bg-card shadow-sm">
                      {page.status === 'ready' && resolvePageImg(page) ? (
                        <img loading="lazy" decoding="async" src={resolvePageImg(page)} alt="" className="w-full h-full object-cover" data-testid="picture-book-page-image" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          {page.status === 'failed' ? <BookOpen className="h-6 w-6" /> : <Loader2 className="h-5 w-5 animate-spin" />}
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 p-4 pt-10" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.4) 60%, transparent 100%)' }}>
                        {page.title && <p className="text-white font-display font-semibold mb-0.5">{page.title}</p>}
                        <p className="text-white/90 text-xs sm:text-sm leading-relaxed line-clamp-4" data-testid="picture-book-page-text">{page.text}</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {page.layout !== 'text-only' && (
                        <div className="relative w-full max-w-md aspect-square rounded-xl overflow-hidden border border-border bg-card flex items-center justify-center shadow-sm">
                          {page.status === 'ready' && resolvePageImg(page) ? (
                            <img loading="lazy" decoding="async"
                              src={resolvePageImg(page)}
                              alt=""
                              className="w-full h-full object-cover"
                              data-testid="picture-book-page-image"
                            />
                          ) : page.status === 'failed' ? (
                            <div className="flex flex-col items-center gap-2 text-muted-foreground p-6 text-center text-sm">
                              <BookOpen className="h-6 w-6" />
                              Couldn&apos;t illustrate this page
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                              <Loader2 className="h-5 w-5 animate-spin" />
                              <span className="text-xs">Illustrating…</span>
                            </div>
                          )}
                        </div>
                      )}
                      {page.title && (
                        <p className="font-display font-semibold text-center -mb-1">{page.title}</p>
                      )}
                      <p
                        className="text-center text-sm sm:text-base leading-relaxed max-w-md font-serif"
                        data-testid="picture-book-page-text"
                      >
                        {page.text}
                      </p>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <Button
              size="icon" variant="ghost"
              onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              disabled={pageIdx === 0}
              aria-label="Previous page"
              data-testid="picture-book-prev"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-1.5 flex-wrap justify-center" data-testid="picture-book-progress">
              {pages.map((p, i) => (
                <span
                  key={p.id}
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${i === pageIdx ? 'bg-foreground' : 'bg-border'}`}
                />
              ))}
              {generating && (
                <span className="text-[11px] text-muted-foreground ml-1">generating…</span>
              )}
            </div>
            <Button
              size="icon" variant="ghost"
              onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}
              disabled={pageIdx >= pages.length - 1}
              aria-label="Next page"
              data-testid="picture-book-next"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Printable version — portaled to <body> (sibling of #root) so print
          CSS can hide the whole app and show only this, cleanly. Each page
          mirrors the layout chosen in the Book Builder editor (image-top /
          image-left / image-bottom / full-bleed / text-only) instead of a
          generic one-size-fits-all page. */}
      {createPortal(
        <div className="bm-picture-book-print-root">
          <div className="bm-book-print-page bm-book-print-cover">
            <div className="bm-book-print-cover-rule" />
            <div className="bm-book-print-title">{book?.title || 'My Book'}</div>
            <div className="bm-book-print-cover-sub">A BrightMind Book</div>
            <div className="bm-book-print-cover-rule" />
          </div>
          {pages.map((p) => {
            const layout = p.layout || 'image-top';
            const img = resolvePageImg(p);
            return (
              <div key={p.id} className="bm-book-print-page" data-layout={layout}>
                {layout === 'full-bleed' && img ? (
                  <>
                    <img loading="lazy" decoding="async" className="bm-book-print-bg" src={img} alt="" />
                    <div className="bm-book-print-caption">
                      {p.title && <h3>{p.title}</h3>}
                      <p>{p.text}</p>
                    </div>
                  </>
                ) : (
                  <>
                    {p.title && <h3 className="bm-book-print-page-title">{p.title}</h3>}
                    <div className="bm-book-print-body">
                      {layout !== 'text-only' && img && <img loading="lazy" decoding="async" className="bm-book-print-img" src={img} alt="" />}
                      <p className="bm-book-print-text">{p.text}</p>
                    </div>
                  </>
                )}
                <span className="bm-book-print-pagenum" />
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </>
  );
}
