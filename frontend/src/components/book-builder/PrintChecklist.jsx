import { ListChecks } from 'lucide-react';

export function checklistSteps({ size, sheets, paper }) {
  return [
    `Print the pages from the Pages tab. In the print box pick "Actual size" (100%), turn off "Fit to page", and choose borderless if your printer offers it.${paper === 'double' ? ' Turn on two-sided printing.' : ''}`,
    `Trim each page to ${size.w} × ${size.h} in with a ruler and craft knife or paper trimmer.`,
    `Print the cover from the Wrap cover tab with the same settings — ${sheets} sheet${sheets === 1 ? '' : 's'}. Thicker card stock makes a sturdier cover.`,
    sheets > 1
      ? 'Cut each cover sheet on its red dashed line, lay it over the next sheet so the picture lines up, and tape the join on the back.'
      : 'No joining needed — the cover fits on one sheet.',
    'Trim the cover along the outer dashed line.',
    'Fold firmly along the two dashed spine lines so the cover wraps around your stack of pages.',
    'Stack the pages in order, tap the edges even, and hold them with binder clips.',
    'Bind the spine edge: brush on glue (PVA or a glue stick for thin books), or staple three times close to the edge.',
    'Glue the inside of the cover spine onto the bound edge, wrap the cover around, and press under heavy books overnight.',
  ];
}

export function PrintChecklist({ steps, includeSheet, onToggleSheet }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4" data-testid="book-print-checklist">
      <p className="flex items-center gap-2 text-sm font-semibold text-white mb-2"><ListChecks className="h-4 w-4 text-amber-300" /> Print &amp; bind at home</p>
      <ol className="list-decimal pl-5 space-y-1.5 text-xs text-white/80">
        {steps.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <label className="mt-3 flex items-center gap-2 text-xs text-white/80 cursor-pointer">
        <input type="checkbox" checked={includeSheet} onChange={(e) => onToggleSheet(e.target.checked)} className="h-4 w-4 accent-amber-400" data-testid="book-print-checklist-include" />
        Print these steps as an extra sheet with the cover
      </label>
    </div>
  );
}

export function ChecklistSheet({ steps, title, sheet }) {
  return (
    <div className="bm-print-page relative bg-white text-[#1d1a16]" style={{ width: `${sheet.w}in`, height: `${sheet.h}in`, padding: '0.6in 0.8in' }}>
      <p style={{ fontSize: '10pt', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#8a8178' }}>How to print &amp; bind</p>
      <h2 className="font-display font-bold" style={{ fontSize: '22pt', margin: '0.08in 0 0.2in' }}>{title}</h2>
      <ol style={{ fontSize: '11.5pt', lineHeight: 1.55, paddingLeft: '0.3in', listStyle: 'decimal' }}>
        {steps.map((s, i) => <li key={i} style={{ marginBottom: '0.08in' }}>☐ {s}</li>)}
      </ol>
    </div>
  );
}
