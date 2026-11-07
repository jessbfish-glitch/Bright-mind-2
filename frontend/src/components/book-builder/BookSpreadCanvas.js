import { resolveImageSrc } from '@/lib/bookBuilderUtils';

/**
 * Purely presentational "open book spread" wrapper around the existing
 * single-page PageCanvas (data model unchanged) — a desk-like stage, the
 * real editable page on the left, a soft binding-gutter shadow, and a
 * decorative "ghost" preview of the next page on the right so the editor
 * reads as an open book rather than a lone card. See
 * design_guidelines.md -> layout_and_spacing.open_book_spread_canvas_spec.
 */
export function BookSpreadCanvas({ theme, facingSection, children }) {
  const ghostImg = resolveImageSrc(facingSection);
  const paperBg = theme.mode === 'dark' ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.015)';
  const ghostBg = theme.mode === 'dark' ? 'rgba(255,255,255,0.02)' : '#fff';

  return (
    <div
      className="flex-1 min-w-0 rounded-2xl border p-2.5 sm:p-4 lg:p-6"
      style={{ borderColor: theme.border, background: paperBg }}
      data-testid="book-spread-canvas"
    >
      <div className="grid grid-cols-1 sm:[grid-template-columns:1fr_14px_minmax(0,220px)] lg:[grid-template-columns:1fr_18px_260px] gap-0 items-stretch">
        <div className="min-w-0 flex">{children}</div>

        {/* Binding gutter shadow — desktop/tablet only */}
        <div
          className="hidden sm:block self-stretch"
          style={{ background: 'linear-gradient(to right, transparent, rgba(0,0,0,0.10), transparent)' }}
          aria-hidden="true"
        />

        {/* Ghost facing page — decorative, non-interactive preview of what's next */}
        <div
          className="hidden sm:flex flex-col rounded-2xl border overflow-hidden opacity-55 pointer-events-none select-none"
          style={{ borderColor: theme.border, background: ghostBg }}
          data-testid="book-spread-ghost-page"
          aria-hidden="true"
        >
          {ghostImg ? (
            <img loading="lazy" decoding="async" src={ghostImg} alt="" className="w-full h-28 lg:h-36 object-cover" />
          ) : (
            <div className="w-full h-28 lg:h-36" style={{ background: theme.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }} />
          )}
          <div className="p-3">
            <p className="text-[10px] uppercase tracking-wide mb-1" style={{ color: theme.muted }}>
              {facingSection ? 'Next page' : 'End of book'}
            </p>
            <p className="text-xs font-medium truncate" style={{ color: theme.text }}>
              {facingSection ? (facingSection.title || 'Untitled page') : ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookSpreadCanvas;
