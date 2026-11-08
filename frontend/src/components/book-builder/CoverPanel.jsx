import { useState } from 'react';
import { toast } from 'sonner';
import { Minus, Plus, Scissors, Sparkles, Loader2 } from 'lucide-react';
import { WrapCoverArt, PAPERS, COVER_COLOURS } from '@/components/book-builder/WrapCover';
import { PrintChecklist } from '@/components/book-builder/PrintChecklist';
import { BookBuilderAPI } from '@/lib/api';
import { friendlyError } from '@/lib/friendlyError';

const fmt = (n) => `${n.toFixed(2)} in`;

export function CoverPanel({ artProps, cover, setCover, pageCount, sheets, steps, pageTexts, onSaveBlurb }) {
  const { dims } = artProps;
  const set = (patch) => setCover((c) => ({ ...c, ...patch }));
  const [drafting, setDrafting] = useState(false);
  const draft = async () => {
    setDrafting(true);
    try {
      const { data } = await BookBuilderAPI.draftBlurb(artProps.title, pageTexts);
      set({ blurb: data.blurb });
      onSaveBlurb?.(data.blurb);
    } catch (e) {
      toast.error(friendlyError(e, "I couldn't draft a blurb right now. Please try again."));
    } finally { setDrafting(false); }
  };
  const field = 'rounded-lg bg-white/10 border border-white/15 px-3 h-10 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-amber-400/70';

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-8 pb-10 pt-3" data-testid="book-cover-panel">
      <div className="mx-auto max-w-5xl grid gap-6 lg:grid-cols-[1fr_280px]">
        <div>
          <div className="shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)]">
            <WrapCoverArt {...artProps} marks />
          </div>
          <div className="mt-2 grid grid-cols-[1fr_auto_1fr] text-[11px] text-white/60 text-center px-1" aria-hidden="true">
            <span>Back</span><span className="px-2">Spine</span><span>Front</span>
          </div>
          <p className="mt-3 text-xs text-white/70" data-testid="book-cover-summary">
            Full cover {fmt(dims.W)} × {fmt(dims.H)} · spine {fmt(dims.spine)} for {pageCount} pages · prints on {sheets} Letter sheet{sheets === 1 ? '' : 's'} you trim and tape together.
          </p>
          <p className="mt-1 text-[11px] text-white/50 flex items-center gap-1"><Scissors className="h-3 w-3" /> Dashed lines show where to trim and where the spine folds.</p>
          <div className="mt-5">
            <PrintChecklist steps={steps} includeSheet={cover.guideSheet} onToggleSheet={(v) => set({ guideSheet: v })} />
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-white/70">Back cover blurb (optional)</span>
              <button type="button" onClick={draft} disabled={drafting || !pageTexts.length} className="flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 disabled:opacity-50" data-testid="book-cover-blurb-draft">
                {drafting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} {cover.blurb ? 'Redraft with AI' : 'Draft with AI'}
              </button>
            </div>
            <textarea
              value={cover.blurb}
              onChange={(e) => set({ blurb: e.target.value.slice(0, 600) })}
              onBlur={() => onSaveBlurb?.(cover.blurb)}
              rows={4}
              placeholder="A few lines that make someone want to open the book…"
              className={`w-full py-2 h-auto resize-none ${field}`}
              data-testid="book-cover-blurb"
            />
          </div>
          <label className="block text-xs text-white/70">
            Author name
            <input value={cover.author} onChange={(e) => set({ author: e.target.value.slice(0, 60) })} placeholder="Your name" className={`mt-1 w-full ${field}`} data-testid="book-cover-author" />
          </label>

          <div>
            <p className="text-xs text-white/70 mb-1.5">Back and spine colour</p>
            <div className="flex flex-wrap items-center gap-2">
              {COVER_COLOURS.map((c) => (
                <button key={c} type="button" onClick={() => set({ colour: c })} aria-label={`Colour ${c}`} aria-pressed={cover.colour === c}
                  className={`h-9 w-9 rounded-full border-2 transition-transform hover:scale-110 ${cover.colour === c ? 'border-amber-400 scale-110' : 'border-white/20'}`}
                  style={{ background: c }} data-testid={`book-cover-colour-${c.slice(1)}`} />
              ))}
              <input type="color" value={cover.colour} onChange={(e) => set({ colour: e.target.value })} aria-label="Pick any colour" className="h-9 w-9 rounded-full bg-transparent cursor-pointer" data-testid="book-cover-colour-custom" />
            </div>
          </div>

          <label className="block text-xs text-white/70">
            Paper the pages are printed on
            <select value={cover.paper} onChange={(e) => set({ paper: e.target.value })} className={`mt-1 w-full ${field}`} data-testid="book-cover-paper">
              {Object.entries(PAPERS).map(([k, p]) => <option key={k} value={k} className="text-black">{p.label}</option>)}
            </select>
          </label>

          <div>
            <p className="text-xs text-white/70 mb-1.5">Spine width</p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => set({ adjust: +(cover.adjust - 0.03).toFixed(2) })} className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center" aria-label="Make spine thinner" data-testid="book-cover-spine-minus"><Minus className="h-4 w-4" /></button>
              <span className="flex-1 text-center text-sm tabular-nums" data-testid="book-cover-spine-width">{fmt(dims.spine)}</span>
              <button type="button" onClick={() => set({ adjust: +(cover.adjust + 0.03).toFixed(2) })} className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center" aria-label="Make spine thicker" data-testid="book-cover-spine-plus"><Plus className="h-4 w-4" /></button>
            </div>
            {cover.adjust !== 0 && (
              <button type="button" onClick={() => set({ adjust: 0 })} className="mt-1 text-[11px] text-amber-300 hover:underline" data-testid="book-cover-spine-reset">Back to the worked-out width</button>
            )}
            <p className="mt-1 text-[11px] text-white/50">Worked out from your page count and paper. Nudge it if your stack is thicker or thinner.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CoverPanel;
