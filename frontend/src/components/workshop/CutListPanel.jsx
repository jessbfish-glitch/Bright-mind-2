import { ShoppingCart } from 'lucide-react';

// Which board each piece is cut from, plus anything still to buy.
export function CutListPanel({ plan, onSelectPart }) {
  if (!plan) return null;
  const owned = plan.boards.filter((b) => b.owned);
  return (
    <div className="rounded-xl border border-border p-3 space-y-2" data-testid="workshop-cutlist-panel">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Cut list {plan.has_inventory ? '· from My lumber' : ''}</p>
      {!plan.has_inventory && <p className="text-xs text-muted-foreground">Add boards to My lumber to see which of your boards each piece comes from.</p>}
      {owned.length > 0 && (
        <ul className="space-y-1.5 max-h-48 overflow-y-auto" data-testid="workshop-cutlist-boards">
          {owned.map((b) => (
            <li key={b.label} className="text-sm">
              <span className="font-medium">{b.label}</span>
              <span className="text-xs text-muted-foreground"> · {b.cuts.length ? `${b.offcut} in left over` : 'not used'}</span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {b.cuts.map((c) => (
                  <button key={c.part_id} type="button" onClick={() => onSelectPart(c.part_id)} className="text-[11px] rounded-full border border-border px-2 py-0.5 hover:bg-accent" data-testid={`workshop-cut-${c.part_id}`}>{c.name} · {c.length} in</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {plan.to_buy.length > 0 && (
        <div data-testid="workshop-to-buy">
          <p className="flex items-center gap-1 text-xs font-medium mt-1"><ShoppingCart className="h-3.5 w-3.5" /> Still to buy</p>
          <ul className="text-sm list-disc pl-5">
            {plan.to_buy.map((t) => <li key={t.item}>{t.qty} × {t.item}</li>)}
          </ul>
        </div>
      )}
      {plan.has_inventory && !plan.to_buy.length && <p className="text-xs text-emerald-600" data-testid="workshop-nothing-to-buy">Everything comes from boards you have.</p>}
    </div>
  );
}
